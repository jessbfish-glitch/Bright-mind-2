"""Idempotent Stripe catalog setup for BrightMind.

Run once (locally or as part of deploy) to ensure the `bm_pro` product and
its `bm_pro_monthly` price ($10/month, USD) exist in the Stripe sandbox
account described by the `STRIPE_*` env vars. Safe to re-run — it
matches products by the `emergent_product_id` metadata tag and only
creates missing resources.

Usage:  python setup_stripe.py
"""
import os
import sys
from dotenv import load_dotenv

load_dotenv('/app/backend/.env')
import stripe  # noqa: E402

stripe.api_key = os.environ.get('STRIPE_SECRET_KEY') or 'sk_test_emergent'

CATALOG = [
    {
        'emergent_product_id': 'bm_pro',
        'name': 'BrightMind Pro',
        'tax_code': 'txcd_10103001',  # SaaS
        'prices': [
            {'lookup_key': 'bm_pro_monthly', 'amount': 1000, 'currency': 'usd', 'interval': 'month'},
        ],
    },
]


def ensure_tax_settings():
    """One-time tax registration for the sandbox account."""
    s = stripe.tax.Settings.retrieve()
    if s.head_office and getattr(s.head_office, 'address', None):
        return
    stripe.tax.Settings.modify(
        head_office={'address': {
            'country': 'US', 'line1': '123 Broadway',
            'city': 'New York', 'state': 'NY', 'postal_code': '10001',
        }},
        defaults={'tax_behavior': 'exclusive'},
    )


def get_or_create_product(entry):
    for p in stripe.Product.list(active=True).auto_paging_iter():
        meta = p.to_dict().get('metadata', {})
        if meta.get('emergent_product_id') == entry['emergent_product_id']:
            return p
    return stripe.Product.create(
        name=entry['name'],
        tax_code=entry.get('tax_code'),
        metadata={'managed_by': 'emergent', 'emergent_product_id': entry['emergent_product_id']},
    )


def ensure_price(product, p):
    existing = stripe.Price.list(lookup_keys=[p['lookup_key']], active=True, limit=1).data
    if existing and (existing[0].unit_amount != p['amount'] or existing[0].currency != p['currency']):
        stripe.Price.modify(existing[0].id, active=False)
        existing = []
    if existing:
        return existing[0]
    kwargs = dict(
        product=product.id, unit_amount=p['amount'], currency=p['currency'],
        lookup_key=p['lookup_key'], transfer_lookup_key=True,
    )
    if p.get('interval'):
        kwargs['recurring'] = {'interval': p['interval']}
    return stripe.Price.create(**kwargs)


def main():
    try:
        ensure_tax_settings()
    except Exception as e:
        print(f'tax_settings warn: {e}', file=sys.stderr)
    for entry in CATALOG:
        product = get_or_create_product(entry)
        print(f'product ok: {product.id} ({entry["emergent_product_id"]})')
        for p in entry['prices']:
            price = ensure_price(product, p)
            print(f'  price ok: {price.id} ({p["lookup_key"]}) — {p["amount"]/100:.2f} {p["currency"]}/{p.get("interval","one-time")}')


if __name__ == '__main__':
    main()
