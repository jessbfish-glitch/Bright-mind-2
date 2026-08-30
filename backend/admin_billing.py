"""Admin billing router — earnings overview + Stripe promo code management.

Exposes (all admin-cookie protected):
  GET  /api/admin/billing/earnings                 — subscriber counts, MRR, revenue, recent payments
  GET  /api/admin/billing/promo-codes              — list promotion codes
  POST /api/admin/billing/promo-codes              — create coupon + promotion code
  POST /api/admin/billing/promo-codes/{id}/toggle  — activate / deactivate a promotion code
"""
import logging
from datetime import datetime, timezone
from typing import Optional, Literal

import stripe
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from admin import require_admin

logger = logging.getLogger(__name__)


def _mode() -> str:
    key = stripe.api_key or ''
    return 'live' if key.startswith('sk_live_') else 'test'


def _sub_monthly_cents(sub) -> int:
    """Approximate monthly value of a subscription in cents."""
    total = 0
    try:
        for item in _g(_g(sub, 'items') or {}, 'data') or []:
            price = _g(item, 'price') or {}
            amount = int(_g(price, 'unit_amount') or 0) * int(_g(item, 'quantity') or 1)
            rec = _g(price, 'recurring') or {}
            interval = _g(rec, 'interval') or 'month'
            count = int(_g(rec, 'interval_count') or 1)
            if interval == 'year':
                amount = amount // (12 * count)
            elif interval == 'week':
                amount = amount * 4 // count
            elif interval == 'day':
                amount = amount * 30 // count
            elif count > 1:
                amount = amount // count
            total += amount
    except Exception:
        pass
    return total


def _g(obj, key, default=None):
    """Safe field access for Stripe typed objects and dicts alike."""
    if obj is None:
        return default
    try:
        val = obj[key]
        return default if val is None else val
    except (KeyError, TypeError, IndexError):
        return default


def _serialize_promo(pc) -> dict:
    coupon = _g(pc, 'coupon') or _g(_g(pc, 'promotion') or {}, 'coupon') or {}
    if isinstance(coupon, str):
        try:
            coupon = stripe.Coupon.retrieve(coupon)
        except stripe.error.StripeError:
            coupon = {}
    return {
        'id': _g(pc, 'id'),
        'code': _g(pc, 'code'),
        'active': bool(_g(pc, 'active')),
        'times_redeemed': int(_g(pc, 'times_redeemed') or 0),
        'max_redemptions': _g(pc, 'max_redemptions'),
        'expires_at': _g(pc, 'expires_at'),
        'coupon': {
            'percent_off': _g(coupon, 'percent_off'),
            'amount_off': _g(coupon, 'amount_off'),
            'currency': _g(coupon, 'currency'),
            'duration': _g(coupon, 'duration'),
            'duration_in_months': _g(coupon, 'duration_in_months'),
        },
    }


def build_router(db):
    router = APIRouter()

    @router.get('/api/admin/billing/earnings')
    async def earnings(admin=Depends(require_admin)):
        try:
            counts = {'trialing': 0, 'active': 0, 'past_due': 0, 'canceled': 0, 'other': 0}
            active_mrr = 0
            trial_mrr = 0
            subs = stripe.Subscription.list(status='all', limit=100)
            for s in subs.data:
                st = _g(s, 'status')
                if st in counts:
                    counts[st] += 1
                else:
                    counts['other'] += 1
                if st == 'active':
                    active_mrr += _sub_monthly_cents(s)
                elif st == 'trialing':
                    trial_mrr += _sub_monthly_cents(s)

            invoices = stripe.Invoice.list(status='paid', limit=100)
            total_revenue = sum(int(_g(i, 'amount_paid') or 0) for i in invoices.data)
            currency = (_g(invoices.data[0], 'currency') if invoices.data else 'usd') or 'usd'
            recent = [{
                'amount': int(_g(i, 'amount_paid') or 0),
                'currency': _g(i, 'currency') or 'usd',
                'email': _g(i, 'customer_email') or '—',
                'number': _g(i, 'number'),
                'created': _g(i, 'created'),
            } for i in invoices.data[:10]]

            # Month-by-month revenue for the last 12 months (from paid invoices).
            now = datetime.now(timezone.utc)
            months = []  # oldest → newest
            for i in range(11, -1, -1):
                y, m = now.year, now.month - i
                while m <= 0:
                    m += 12
                    y -= 1
                months.append(f'{y:04d}-{m:02d}')
            buckets = {k: 0 for k in months}
            for inv in invoices.data:
                ts = _g(inv, 'created')
                if not ts:
                    continue
                d = datetime.fromtimestamp(int(ts), tz=timezone.utc)
                key = f'{d.year:04d}-{d.month:02d}'
                if key in buckets:
                    buckets[key] += int(_g(inv, 'amount_paid') or 0)
            monthly = [{'month': k, 'amount': buckets[k]} for k in months]

            total_users = await db.users.count_documents({})

            return {
                'mode': _mode(),
                'subscribers': counts,
                'active_mrr': active_mrr,
                'trial_mrr': trial_mrr,
                'total_revenue': total_revenue,
                'currency': currency,
                'recent_payments': recent,
                'monthly': monthly,
                'total_users': total_users,
            }
        except stripe.error.StripeError as e:
            logger.exception('earnings fetch failed')
            raise HTTPException(502, f'Stripe error: {e.user_message or str(e)}')

    @router.get('/api/admin/billing/promo-codes')
    async def list_promo_codes(admin=Depends(require_admin)):
        try:
            codes = stripe.PromotionCode.list(limit=50)
            return {'promo_codes': [_serialize_promo(pc) for pc in codes.data]}
        except stripe.error.StripeError as e:
            raise HTTPException(502, f'Stripe error: {e.user_message or str(e)}')

    class PromoCreate(BaseModel):
        code: Optional[str] = Field(None, max_length=40, description='Custom code; blank = auto-generate')
        discount_type: Literal['percent', 'amount']
        value: float = Field(..., gt=0)
        duration: Literal['once', 'repeating', 'forever'] = 'once'
        duration_in_months: Optional[int] = Field(None, ge=1, le=36)
        max_redemptions: Optional[int] = Field(None, ge=1)

    @router.post('/api/admin/billing/promo-codes')
    async def create_promo_code(req: PromoCreate, admin=Depends(require_admin)):
        if req.discount_type == 'percent' and not (0 < req.value <= 100):
            raise HTTPException(400, 'Percentage must be between 1 and 100')
        if req.duration == 'repeating' and not req.duration_in_months:
            raise HTTPException(400, 'Months required for a repeating discount')
        try:
            coupon_kwargs = {'duration': req.duration}
            if req.duration == 'repeating':
                coupon_kwargs['duration_in_months'] = req.duration_in_months
            if req.discount_type == 'percent':
                coupon_kwargs['percent_off'] = round(req.value, 2)
                coupon_kwargs['name'] = f'{round(req.value)}% off'
            else:
                coupon_kwargs['amount_off'] = int(round(req.value * 100))
                coupon_kwargs['currency'] = 'usd'
                coupon_kwargs['name'] = f'${req.value:.2f} off'
            coupon = stripe.Coupon.create(**coupon_kwargs)

            # Stripe API 2025-09-30+ requires the coupon nested under `promotion`.
            promo_kwargs = {'promotion': {'type': 'coupon', 'coupon': coupon.id}}
            if req.code:
                promo_kwargs['code'] = req.code.strip().upper().replace(' ', '')
            if req.max_redemptions:
                promo_kwargs['max_redemptions'] = req.max_redemptions
            try:
                pc = stripe.PromotionCode.create(**promo_kwargs)
            except stripe.error.InvalidRequestError as e:
                if getattr(e, 'param', '') == 'promotion':
                    # Older API version fallback: flat `coupon` param.
                    promo_kwargs.pop('promotion', None)
                    promo_kwargs['coupon'] = coupon.id
                    pc = stripe.PromotionCode.create(**promo_kwargs)
                else:
                    raise
            pc = stripe.PromotionCode.retrieve(pc.id)
            return _serialize_promo(pc)
        except stripe.error.InvalidRequestError as e:
            raise HTTPException(400, e.user_message or str(e))
        except stripe.error.StripeError as e:
            raise HTTPException(502, f'Stripe error: {e.user_message or str(e)}')

    class PromoToggle(BaseModel):
        active: bool

    @router.post('/api/admin/billing/promo-codes/{promo_id}/toggle')
    async def toggle_promo_code(promo_id: str, req: PromoToggle, admin=Depends(require_admin)):
        try:
            pc = stripe.PromotionCode.modify(promo_id, active=req.active)
            pc = stripe.PromotionCode.retrieve(pc.id)
            return _serialize_promo(pc)
        except stripe.error.StripeError as e:
            raise HTTPException(502, f'Stripe error: {e.user_message or str(e)}')

    return router
