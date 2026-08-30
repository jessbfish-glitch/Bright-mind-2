"""BrightMind payments router — Stripe subscriptions with a 3-day trial.

Exposes:
  POST /api/payments/checkout        — start a trial checkout for the current user
  GET  /api/payments/status/{sid}    — poll the session's payment status
  POST /api/stripe/webhook           — Stripe → us (subscription lifecycle)
  GET  /api/subscription/me          — return the current user's subscription status
  POST /api/subscription/portal      — create a Stripe billing portal session

Subscription status per user is persisted on the `users` collection under:
    subscription = {
        status: 'none' | 'trialing' | 'active' | 'past_due' | 'canceled' | 'incomplete',
        stripe_customer_id, stripe_subscription_id, current_period_end (iso),
        trial_end (iso | null), cancel_at_period_end (bool)
    }
The rest of the app reads this to gate access via `require_active_subscription`.
"""
import os
import logging
from datetime import datetime, timezone
from typing import Optional

import stripe
from fastapi import APIRouter, HTTPException, Request, Depends
from pydantic import BaseModel

logger = logging.getLogger(__name__)

stripe.api_key = os.environ.get('STRIPE_SECRET_KEY') or 'sk_test_emergent'
STRIPE_WEBHOOK_SECRET = os.environ.get('STRIPE_WEBHOOK_SECRET', '')

PRO_LOOKUP_KEY = 'bm_pro_monthly'
# If set, checkout uses this exact Stripe Price ID (takes priority over lookup key).
STRIPE_PRICE_ID = os.environ.get('STRIPE_PRICE_ID', '').strip()
TRIAL_DAYS = 3

# States that grant access to the paywalled app.
ACTIVE_STATES = {'trialing', 'active'}
# States where the user has a subscription record but is temporarily blocked.
BLOCKED_STATES = {'past_due', 'unpaid', 'incomplete', 'incomplete_expired', 'canceled'}


def _iso(ts):
    if not ts:
        return None
    try:
        return datetime.fromtimestamp(int(ts), tz=timezone.utc).isoformat()
    except Exception:
        return None


def _g(obj, key, default=None):
    """Safe field access — stripe-python v15 objects are NOT dicts and have no .get()."""
    if obj is None:
        return default
    try:
        val = obj[key]
        return default if val is None else val
    except (KeyError, TypeError, IndexError):
        return default


def build_router(get_current_user, db):
    """Factory that returns the payments router, wired to the app's auth dep
    and the shared Mongo `db` handle from server.py."""

    async def current_user_full(user=Depends(get_current_user)):
        """The auth dep only returns {id, email} from the JWT. Payment routes
        need the FULL user doc (subscription, is_admin, referral, ...) —
        without this, subscription state silently reads as empty."""
        doc = await db.users.find_one({'id': user['id']}, {'_id': 0, 'password_hash': 0})
        return doc or user

    async def _get_or_create_customer(user: dict) -> str:
        existing = (user.get('subscription') or {}).get('stripe_customer_id')
        if existing:
            return existing
        cust = stripe.Customer.create(
            email=user.get('email'),
            name=user.get('name') or user.get('email'),
            metadata={'user_id': user['id']},
        )
        await db.users.update_one(
            {'id': user['id']},
            {'$set': {'subscription.stripe_customer_id': cust.id}},
        )
        return cust.id

    async def _sync_subscription_from_stripe(sub_id: str, user_id: Optional[str] = None):
        if not sub_id:
            return
        try:
            sub = stripe.Subscription.retrieve(sub_id)
        except stripe.error.StripeError as e:
            logger.exception('sync_subscription retrieve failed: %s', e)
            return
        if not user_id:
            try:
                cust = stripe.Customer.retrieve(sub['customer'])
                user_id = _g(_g(cust, 'metadata') or {}, 'user_id')
            except stripe.error.StripeError:
                user_id = None
        if not user_id:
            logger.warning('sync_subscription: no user_id for sub %s', sub_id)
            return
        update = {
            'subscription.status': sub['status'],
            'subscription.stripe_subscription_id': sub['id'],
            'subscription.stripe_customer_id': sub['customer'],
            'subscription.current_period_end': _iso(_g(sub, 'current_period_end')),
            'subscription.trial_end': _iso(_g(sub, 'trial_end')),
            'subscription.cancel_at_period_end': bool(_g(sub, 'cancel_at_period_end')),
            'subscription.updated_at': datetime.now(timezone.utc).isoformat(),
        }
        await db.users.update_one({'id': user_id}, {'$set': update})

    router = APIRouter()

    class CheckoutRequest(BaseModel):
        origin_url: str
        lookup_key: str = PRO_LOOKUP_KEY

    @router.post('/api/payments/checkout')
    async def create_checkout(req: CheckoutRequest, user=Depends(current_user_full)):
        # Refuse to start another trial if the user is already active/trialing.
        sub_state = (user.get('subscription') or {}).get('status')
        if sub_state in ACTIVE_STATES:
            raise HTTPException(400, 'You already have an active subscription')

        price = None
        if STRIPE_PRICE_ID:
            try:
                price = stripe.Price.retrieve(STRIPE_PRICE_ID)
                if not price.active:
                    logger.warning('Configured STRIPE_PRICE_ID %s is inactive; falling back to lookup key', STRIPE_PRICE_ID)
                    price = None
            except stripe.error.StripeError:
                logger.warning('Configured STRIPE_PRICE_ID %s not found; falling back to lookup key', STRIPE_PRICE_ID)
                price = None
        if price is None:
            prices = stripe.Price.list(lookup_keys=[req.lookup_key], active=True, limit=1).data
            if not prices:
                raise HTTPException(500, f'Price not found: {req.lookup_key}')
            price = prices[0]

        customer_id = await _get_or_create_customer(user)

        session_kwargs = dict(
            customer=customer_id,
            mode='subscription',
            line_items=[{'price': price.id, 'quantity': 1}],
            subscription_data={
                'trial_period_days': TRIAL_DAYS,
                'metadata': {'user_id': user['id']},
                # Card required upfront → auto-convert to paid on day 4.
                'trial_settings': {'end_behavior': {'missing_payment_method': 'cancel'}},
            },
            # Force PM collection on trial signup (card upfront).
            payment_method_collection='always',
            success_url=f'{req.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}',
            cancel_url=f'{req.origin_url}/payment/cancel',
            allow_promotion_codes=True,
            metadata={'user_id': user['id'], 'lookup_key': req.lookup_key},
        )
        # Use Stripe-managed payments (full tax mode) — US SaaS.
        try:
            session = stripe.checkout.Session.create(
                **session_kwargs, managed_payments={'enabled': True},
            )
        except stripe.error.InvalidRequestError as e:
            msg = (e.user_message or '').lower()
            if 'managed payments' in msg or 'ineligible' in msg:
                session = stripe.checkout.Session.create(
                    **session_kwargs,
                    automatic_tax={'enabled': True},
                    billing_address_collection='required',
                )
            else:
                raise

        await db.payment_transactions.insert_one({
            'session_id': session.id,
            'user_id': user['id'],
            'lookup_key': req.lookup_key,
            'amount': (price.unit_amount or 0) * 1,
            'currency': price.currency,
            'status': 'initiated',
            'payment_status': 'pending',
            'created_at': datetime.now(timezone.utc),
            'updated_at': datetime.now(timezone.utc),
        })
        return {'checkout_url': session.url, 'session_id': session.id}

    @router.get('/api/payments/status/{session_id}')
    async def get_status(session_id: str):
        record = await db.payment_transactions.find_one({'session_id': session_id})
        if not record:
            raise HTTPException(404, 'Transaction not found')
        if record.get('payment_status') != 'paid':
            try:
                s = stripe.checkout.Session.retrieve(session_id)
                if s.payment_status == 'paid' or s.status == 'complete':
                    await db.payment_transactions.update_one(
                        {'session_id': session_id, 'payment_status': {'$ne': 'paid'}},
                        {'$set': {
                            'status': 'completed',
                            'payment_status': 'paid',
                            'stripe_subscription_id': s.subscription,
                            'stripe_payment_intent_id': s.payment_intent,
                            'updated_at': datetime.now(timezone.utc),
                        }},
                    )
                    # Also flip the user's subscription record immediately.
                    if s.subscription:
                        user_id = _g(_g(s, 'metadata') or {}, 'user_id')
                        await _sync_subscription_from_stripe(s.subscription, user_id)
                    record = await db.payment_transactions.find_one({'session_id': session_id})
            except stripe.error.StripeError:
                pass
        return {
            'session_id': record['session_id'],
            'status': record['status'],
            'payment_status': record['payment_status'],
        }

    @router.post('/api/stripe/webhook')
    async def stripe_webhook(request: Request):
        payload = await request.body()
        sig = request.headers.get('stripe-signature', '')
        try:
            event = stripe.Webhook.construct_event(payload, sig, STRIPE_WEBHOOK_SECRET)
        except stripe.error.SignatureVerificationError:
            raise HTTPException(400, 'Invalid signature')
        except Exception as e:
            raise HTTPException(400, f'Webhook error: {e}')

        obj = event['data']['object']
        t = event['type']

        if t == 'checkout.session.completed':
            await db.payment_transactions.update_one(
                {'session_id': obj['id'], 'payment_status': {'$ne': 'paid'}},
                {'$set': {
                    'status': 'completed',
                    'payment_status': _g(obj, 'payment_status', 'paid'),
                    'stripe_subscription_id': _g(obj, 'subscription'),
                    'stripe_payment_intent_id': _g(obj, 'payment_intent'),
                    'updated_at': datetime.now(timezone.utc),
                }},
            )
            if _g(obj, 'subscription'):
                user_id = _g(_g(obj, 'metadata') or {}, 'user_id')
                await _sync_subscription_from_stripe(obj['subscription'], user_id)

        elif t in (
            'customer.subscription.created',
            'customer.subscription.updated',
            'customer.subscription.deleted',
            'customer.subscription.trial_will_end',
        ):
            user_id = _g(_g(obj, 'metadata') or {}, 'user_id')
            await _sync_subscription_from_stripe(obj['id'], user_id)

        elif t == 'invoice.payment_failed':
            sub_id = _g(obj, 'subscription')
            if sub_id:
                await _sync_subscription_from_stripe(sub_id)

        elif t == 'invoice.payment_succeeded':
            sub_id = _g(obj, 'subscription')
            if sub_id:
                await _sync_subscription_from_stripe(sub_id)

        return {'status': 'ok'}

    # ── Referral rewards ─────────────────────────────────────────────
    # Each subscriber gets a personal promo code (friend gets 50% off their
    # first month). Redemption count = how many friends joined with it.
    REFERRAL_PERCENT = 50

    @router.get('/api/referral/me')
    async def referral_me(user=Depends(current_user_full)):
        sub = user.get('subscription') or {}
        eligible = bool(user.get('is_admin')) or (sub.get('status') in ACTIVE_STATES)
        if not eligible:
            raise HTTPException(403, 'Referral codes unlock once your subscription is active')

        ref = user.get('referral') or {}
        if ref.get('promo_id'):
            times, active = int(ref.get('times_redeemed') or 0), True
            try:
                pc = stripe.PromotionCode.retrieve(ref['promo_id'])
                times = int(_g(pc, 'times_redeemed') or 0)
                active = bool(_g(pc, 'active', True))
                await db.users.update_one({'id': user['id']}, {'$set': {'referral.times_redeemed': times}})
            except stripe.error.StripeError:
                pass
            return {'code': ref['code'], 'percent_off': REFERRAL_PERCENT,
                    'times_redeemed': times, 'active': active}

        # First call — mint the personal code.
        import re as _re
        from uuid import uuid4
        base = (user.get('name') or user.get('email') or 'FRIEND').split('@')[0]
        base = _re.sub(r'[^A-Za-z0-9]', '', base).upper()[:10] or 'FRIEND'
        code = f'{base}-{uuid4().hex[:4].upper()}'
        try:
            coupon = stripe.Coupon.create(
                percent_off=REFERRAL_PERCENT, duration='once',
                name=f'Friend referral — {REFERRAL_PERCENT}% off first month',
            )
            promo_kwargs = {
                'code': code,
                'metadata': {'referrer_user_id': user['id'], 'kind': 'referral'},
            }
            try:
                pc = stripe.PromotionCode.create(
                    promotion={'type': 'coupon', 'coupon': coupon.id}, **promo_kwargs)
            except stripe.error.InvalidRequestError as e:
                if getattr(e, 'param', '') == 'promotion':
                    pc = stripe.PromotionCode.create(coupon=coupon.id, **promo_kwargs)
                else:
                    raise
        except stripe.error.StripeError as e:
            raise HTTPException(502, f'Stripe error: {e.user_message or str(e)}')

        record = {
            'code': code,
            'promo_id': pc.id,
            'coupon_id': coupon.id,
            'times_redeemed': 0,
            'created_at': datetime.now(timezone.utc).isoformat(),
        }
        await db.users.update_one({'id': user['id']}, {'$set': {'referral': record}})
        return {'code': code, 'percent_off': REFERRAL_PERCENT, 'times_redeemed': 0, 'active': True}

    @router.get('/api/subscription/me')
    async def get_my_subscription(user=Depends(current_user_full)):
        sub = user.get('subscription') or {}
        return {
            'status': sub.get('status') or 'none',
            'trial_end': sub.get('trial_end'),
            'current_period_end': sub.get('current_period_end'),
            'cancel_at_period_end': bool(sub.get('cancel_at_period_end')),
            'has_customer': bool(sub.get('stripe_customer_id')),
            'is_active': (sub.get('status') in ACTIVE_STATES),
        }

    @router.post('/api/subscription/cancel')
    async def cancel_subscription(user=Depends(current_user_full)):
        """Schedule the subscription to cancel at the end of the current period."""
        sub = user.get('subscription') or {}
        sub_id = sub.get('stripe_subscription_id')
        if not sub_id or sub.get('status') not in ACTIVE_STATES:
            raise HTTPException(400, 'No active subscription to cancel')
        try:
            stripe.Subscription.modify(sub_id, cancel_at_period_end=True)
        except stripe.error.StripeError as e:
            raise HTTPException(502, f'Stripe error: {e.user_message or str(e)}')
        await _sync_subscription_from_stripe(sub_id, user['id'])
        return {'ok': True, 'cancel_at_period_end': True}

    @router.post('/api/subscription/resume')
    async def resume_subscription(user=Depends(current_user_full)):
        """Undo a scheduled cancellation (keep the subscription going)."""
        sub = user.get('subscription') or {}
        sub_id = sub.get('stripe_subscription_id')
        if not sub_id or sub.get('status') not in ACTIVE_STATES:
            raise HTTPException(400, 'No subscription to resume')
        try:
            stripe.Subscription.modify(sub_id, cancel_at_period_end=False)
        except stripe.error.StripeError as e:
            raise HTTPException(502, f'Stripe error: {e.user_message or str(e)}')
        await _sync_subscription_from_stripe(sub_id, user['id'])
        return {'ok': True, 'cancel_at_period_end': False}

    class PortalRequest(BaseModel):
        return_url: str

    @router.post('/api/subscription/portal')
    async def create_portal(req: PortalRequest, user=Depends(current_user_full)):
        cust_id = (user.get('subscription') or {}).get('stripe_customer_id')
        if not cust_id:
            raise HTTPException(400, 'No Stripe customer for this user yet — start a trial first.')
        session = stripe.billing_portal.Session.create(
            customer=cust_id,
            return_url=req.return_url,
        )
        return {'portal_url': session.url}

    return router


def require_active_subscription(get_current_user):
    """FastAPI dependency factory: only lets through users whose subscription
    is in an ACTIVE_STATE (trialing / active). Returns the user dict."""
    from fastapi import Depends

    async def _dep(user=Depends(get_current_user)):
        sub = user.get('subscription') or {}
        if sub.get('status') in ACTIVE_STATES:
            return user
        # Honored Guest: free until 5 logins have been used.
        if user.get('is_guest') and int(user.get('guest_login_count') or 0) <= 5:
            return user
        raise HTTPException(
            status_code=402,  # Payment Required
            detail={
                'error': 'subscription_required',
                'message': 'Start your free 3-day trial to unlock the app.',
                'status': sub.get('status') or 'none',
            },
        )

    return _dep
