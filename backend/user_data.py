"""User-scoped extras: vaccination reminders, skin profile, saved tarot spreads.

All three are embedded on the user document to keep infra costs at zero:
    users.pets[].vaccinations[]     (already exists) → reminder helper computes on the fly
    users.skin_profile              → single object (form snapshot)
    users.saved_spreads             → array of custom tarot spread templates
"""
import uuid
from datetime import datetime, timezone, date
from typing import List, Optional, Any, Dict

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field


def _now():
    return datetime.now(timezone.utc).isoformat()


def _parse_date(s: str) -> Optional[date]:
    if not s or not isinstance(s, str):
        return None
    try:
        return date.fromisoformat(s[:10])
    except ValueError:
        return None


class SkinProfile(BaseModel):
    type: Optional[str] = None
    concerns: Optional[List[str]] = None
    sensitivities: Optional[List[str]] = None
    budget: Optional[str] = None
    age: Optional[str] = None
    routine: Optional[str] = None


class SkinProduct(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: Optional[str] = None  # cleanser / toner / serum / moisturizer / spf / treatment / mask / other
    notes: Optional[str] = ''


class SkinRoutine(BaseModel):
    am: List[str] = Field(default_factory=list)
    pm: List[str] = Field(default_factory=list)


class SpreadPosition(BaseModel):
    name: str = Field(..., min_length=1)
    meaning: Optional[str] = ''
    card_id: Optional[str] = ''
    reversed: Optional[bool] = None
    # Freeform board coordinates (0-100, percentage of board width/height).
    # Optional — only set by the Custom Spread Board; plain text-form
    # templates from the Pull tab simply omit these.
    x: Optional[float] = None
    y: Optional[float] = None


class SavedSpread(BaseModel):
    id: Optional[str] = None
    name: str = Field(..., min_length=1, max_length=80)
    count: int = Field(..., ge=1, le=21)
    positions: List[SpreadPosition]
    layout: Optional[str] = 'row'
    shadow: Optional[bool] = False


def build_router(get_current_user, db):
    router = APIRouter()

    # ---------- Vaccination reminders ----------
    @router.get('/api/pets/reminders')
    async def vaccination_reminders(days: int = 30, user=Depends(get_current_user)):
        """Return vaccinations that are already overdue or due within `days`."""
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'pets': 1}) or {}
        today = date.today()
        out: List[Dict[str, Any]] = []
        for p in (u.get('pets') or []):
            for v in (p.get('vaccinations') or []):
                nd = _parse_date(v.get('next_due'))
                if not nd:
                    continue
                delta = (nd - today).days
                if delta > days:
                    continue
                out.append({
                    'pet_id': p.get('id'),
                    'pet_name': p.get('name'),
                    'species': p.get('species'),
                    'vaccine_id': v.get('id'),
                    'vaccine_name': v.get('name'),
                    'date': v.get('date'),
                    'next_due': v.get('next_due'),
                    'days_until_due': delta,        # negative = already overdue
                    'overdue': delta < 0,
                })
        # Sort: overdue first (most overdue → most soon), then soonest upcoming
        out.sort(key=lambda r: r['days_until_due'])
        return {'reminders': out, 'today': today.isoformat(), 'window_days': days}

    # ---------- Skin profile ----------
    @router.get('/api/skin/profile')
    async def get_skin(user=Depends(get_current_user)):
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'skin_profile': 1}) or {}
        return {'profile': u.get('skin_profile') or None}

    @router.put('/api/skin/profile')
    async def put_skin(body: SkinProfile, user=Depends(get_current_user)):
        profile = body.model_dump(exclude_none=True)
        profile['updated_at'] = _now()
        await db.users.update_one({'id': user['id']}, {'$set': {'skin_profile': profile}})
        return {'profile': profile}

    @router.delete('/api/skin/profile')
    async def del_skin(user=Depends(get_current_user)):
        await db.users.update_one({'id': user['id']}, {'$unset': {'skin_profile': ''}})
        return {'ok': True}

    # ---------- My Products (Skin Studio) ----------
    @router.get('/api/skin/products')
    async def list_skin_products(user=Depends(get_current_user)):
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'skin_products': 1}) or {}
        items = u.get('skin_products') or []
        items.sort(key=lambda p: p.get('created_at') or '', reverse=True)
        return {'products': items}

    @router.post('/api/skin/products')
    async def add_skin_product(body: SkinProduct, user=Depends(get_current_user)):
        item = body.model_dump()
        item['id'] = f'sp-{uuid.uuid4().hex[:12]}'
        item['created_at'] = _now()
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'skin_products': 1}) or {}
        existing = u.get('skin_products') or []
        next_list = ([item] + existing)[:60]  # cap to keep the user doc small
        await db.users.update_one({'id': user['id']}, {'$set': {'skin_products': next_list}})
        return item

    @router.delete('/api/skin/products/{product_id}')
    async def delete_skin_product(product_id: str, user=Depends(get_current_user)):
        await db.users.update_one(
            {'id': user['id']},
            {'$pull': {'skin_products': {'id': product_id}}},
        )
        return {'ok': True}

    # ---------- My Routine (AM/PM step list, Skin Studio) ----------
    @router.get('/api/skin/routine')
    async def get_skin_routine(user=Depends(get_current_user)):
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'skin_routine': 1}) or {}
        routine = u.get('skin_routine') or {'am': [], 'pm': []}
        return {'routine': routine}

    @router.put('/api/skin/routine')
    async def put_skin_routine(body: SkinRoutine, user=Depends(get_current_user)):
        routine = {'am': body.am[:20], 'pm': body.pm[:20], 'updated_at': _now()}
        await db.users.update_one({'id': user['id']}, {'$set': {'skin_routine': routine}})
        return {'routine': routine}

    # ---------- Saved custom tarot spreads ----------
    @router.get('/api/tarot/spreads')
    async def list_spreads(user=Depends(get_current_user)):
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'saved_spreads': 1}) or {}
        return {'spreads': u.get('saved_spreads') or []}

    @router.post('/api/tarot/spreads')
    async def create_spread(body: SavedSpread, user=Depends(get_current_user)):
        tpl = body.model_dump(exclude_none=True)
        tpl['id'] = tpl.get('id') or f'sp-{uuid.uuid4().hex[:12]}'
        tpl['created_at'] = _now()
        # Cap at 50 saved templates to keep the doc small.
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'saved_spreads': 1}) or {}
        existing = u.get('saved_spreads') or []
        next_list = [tpl] + [s for s in existing if s.get('id') != tpl['id']]
        next_list = next_list[:50]
        await db.users.update_one({'id': user['id']}, {'$set': {'saved_spreads': next_list}})
        return tpl

    @router.delete('/api/tarot/spreads/{spread_id}')
    async def delete_spread(spread_id: str, user=Depends(get_current_user)):
        await db.users.update_one(
            {'id': user['id']},
            {'$pull': {'saved_spreads': {'id': spread_id}}},
        )
        return {'ok': True}

    return router
