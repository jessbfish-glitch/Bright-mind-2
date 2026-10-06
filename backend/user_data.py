"""User-scoped extras: vaccination reminders, skin profile, saved tarot spreads.

All three are embedded on the user document to keep infra costs at zero:
    users.pets[].vaccinations[]     (already exists) → reminder helper computes on the fly
    users.skin_profile              → single object (form snapshot)
    users.saved_spreads             → array of custom tarot spread templates
"""
import json
import logging
import uuid
from datetime import datetime, timezone, date
from typing import List, Optional, Any, Dict

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage
from llm_common import API_KEY, resolve_model

logger = logging.getLogger(__name__)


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


class SkinDayPlanReq(BaseModel):
    force: bool = False


DAY_PLAN_SYSTEM = (
    "You are BrightMind's Skin Studio routine coach — warm, practical, and realistic. "
    "You are given the user's skin profile (type, concerns, sensitivities, budget, age, current routine "
    "level) and, if available, relevant findings from their Face Analysis Deep Report (skin + color "
    "palette zones). Turn this into a gentle, realistic 7-DAY STARTER PLAN that builds habits gradually — "
    "never overwhelm someone with 8 new products on Day 1. Entertainment/self-improvement framing, never "
    "medical advice; never diagnose a skin condition.\n\n"
    "RULES:\n"
    "1. Days build progressively: start simple (cleanse + moisturize + SPF), add roughly one new step "
    "every 1-2 days, so Day 7 reflects a sustainable full routine matched to their concerns.\n"
    "2. Keep each step short and concrete, naming a PRODUCT TYPE not a brand (e.g. 'gentle cream cleanser', "
    "never a specific brand name).\n"
    "3. Respect stated sensitivities/budget — don't suggest expensive or irritating steps if they flagged "
    "sensitivity or a tight budget.\n"
    "4. STRICT JSON ONLY, no markdown fences, no commentary, matching exactly this shape:\n"
    "{\n"
    '  "title": "short plan title",\n'
    '  "overview": "2-3 sentences on the overall approach",\n'
    '  "days": [\n'
    '    {"day": 1, "focus": "short focus label", "am": ["step1", "step2"], "pm": ["step1"], '
    '"note": "one short encouraging tip"}\n'
    "    ... exactly 7 entries total, day 1 through day 7 ...\n"
    "  ]\n"
    "}"
)


def _clean_plan_json(raw: str) -> str:
    cleaned = (raw or '').strip()
    if cleaned.startswith('```'):
        cleaned = cleaned.strip('`')
        if cleaned.lower().startswith('json'):
            cleaned = cleaned[4:]
    start = cleaned.find('{')
    end = cleaned.rfind('}')
    if start != -1 and end != -1 and end > start:
        cleaned = cleaned[start:end + 1]
    return cleaned.strip()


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

    # ---------- 7-Day Starter Plan (Step-by-Step Routine, Skin Studio) ----------
    @router.get('/api/skin/day-plan')
    async def get_skin_day_plan(user=Depends(get_current_user)):
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'skin_day_plan': 1}) or {}
        return {'plan': u.get('skin_day_plan') or None}

    @router.post('/api/skin/day-plan')
    async def build_skin_day_plan(body: SkinDayPlanReq, user=Depends(get_current_user)):
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'skin_profile': 1, 'skin_day_plan': 1}) or {}
        if not body.force and u.get('skin_day_plan'):
            return {'plan': u['skin_day_plan']}

        profile = u.get('skin_profile') or {}
        if not profile:
            raise HTTPException(400, 'Complete your Skin Plan quiz first so there is something to build from.')

        # Optional grounding: pull skin/color-palette findings from the user's
        # Face Analysis Deep Report, if they've run one.
        face_notes = ''
        try:
            face_doc = await db.face_analysis.find_one(
                {'user_id': user['id']}, {'_id': 0, 'zones': 1, 'highlights': 1},
            )
        except Exception:
            face_doc = None
        if face_doc:
            lines = []
            for zone in (face_doc.get('zones') or []):
                if zone.get('key') not in ('skin', 'color_palette'):
                    continue
                for t in (zone.get('tests') or [])[:6]:
                    if t.get('finding'):
                        lines.append(f"- {t.get('name')}: {t['finding']}")
            growth = (face_doc.get('highlights') or {}).get('growth_areas') or []
            if lines:
                face_notes += 'Relevant Face Analysis findings:\n' + '\n'.join(lines) + '\n\n'
            if growth:
                face_notes += 'Growth areas noted: ' + '; '.join(growth) + '\n\n'

        prompt = f'Skin profile: {json.dumps(profile)}\n\n'
        if face_notes:
            prompt += face_notes

        provider, model = resolve_model(None, 'gpt-5.1')
        chat = LlmChat(
            api_key=API_KEY,
            session_id=f"{user['id']}:skin_day_plan",
            system_message=DAY_PLAN_SYSTEM,
        ).with_model(provider, model)
        try:
            raw = await chat.send_message(UserMessage(text=prompt))
        except Exception as e:
            logger.exception('skin day-plan: LLM call failed')
            raise HTTPException(500, f'Could not build your plan this time: {e}')

        cleaned = _clean_plan_json(raw)
        try:
            parsed = json.loads(cleaned)
        except Exception:
            logger.warning('skin day-plan: JSON parse failed (%d chars)', len(raw or ''))
            raise HTTPException(500, 'Your plan did not come back formatted correctly — try again.')

        days = parsed.get('days')
        if not isinstance(days, list) or len(days) == 0:
            raise HTTPException(500, 'Your plan came back incomplete — try again.')

        plan = {
            'title': parsed.get('title') or '7-Day Starter Plan',
            'overview': parsed.get('overview') or '',
            'days': days[:7],
            'updated_at': _now(),
        }
        await db.users.update_one({'id': user['id']}, {'$set': {'skin_day_plan': plan}})
        return {'plan': plan}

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
