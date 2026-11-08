"""Workshop 3D parts — turns a DIY project description into a structured,
axis-aligned 3D parts model (real sizes + assembled positions + build steps)
that the frontend renders as movable pieces on a workbench.

Builds are saved per user in ``workshop_builds`` so they can be reopened.
"""
import json
import logging
import re
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage

from llm_common import API_KEY, call_llm_with_retry, resolve_model

logger = logging.getLogger(__name__)

SHAPES = {'box', 'cylinder', 'bracket'}
MAX_PARTS = 40

SYSTEM = (
    "You are a precise woodworking / DIY designer. Output ONLY a JSON object, no prose, no markdown.\n"
    "Model the project as separate physical pieces with REAL dimensions, axis-aligned in their assembled pose.\n"
    "Coordinate system: Y is up, the floor is y=0, the project is centred on x=0,z=0. "
    "`position` is the CENTRE of each piece in the assembled build; `size` is [x, y, z] extents in the assembled pose.\n"
    "Pieces must touch/overlap correctly (e.g. a shelf resting on side panels). List every physical piece separately "
    "(two legs = two entries). Do NOT list screws/nails/glue as pieces; put them in `hardware`.\n"
    "Schema:\n"
    "{\"project\": str, \"units\": \"in\"|\"cm\", \"material\": str,\n"
    " \"parts\": [{\"id\": \"p1\", \"name\": str, \"shape\": \"box\"|\"cylinder\"|\"bracket\", \"material\": str,\n"
    "   \"size\": [x, y, z], \"position\": [x, y, z], \"step\": int}],\n"
    " \"hardware\": [{\"name\": str, \"qty\": int}],\n"
    " \"steps\": [{\"n\": int, \"title\": str, \"text\": str}]}\n"
    f"Rules: at most {MAX_PARTS} parts; 3-8 steps; every part.step refers to an existing step n; "
    "cylinders run along their longest size axis; use standard lumber thicknesses (e.g. 0.75 in boards)."
)


class PartsReq(BaseModel):
    description: str = Field(min_length=3, max_length=2000)
    dimensions: Optional[str] = Field(None, max_length=200)
    material: Optional[str] = Field(None, max_length=120)
    skill: Optional[str] = Field(None, max_length=40)
    tools: Optional[str] = Field(None, max_length=300)


class PartUpdateReq(BaseModel):
    size: Optional[list[float]] = Field(None, min_length=3, max_length=3)
    material: Optional[str] = Field(None, max_length=60)


def _num(v, lo, hi, default):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return default
    return max(lo, min(hi, f))


def _vec(v, lo, hi, default):
    if not isinstance(v, (list, tuple)) or len(v) != 3:
        return [default] * 3
    return [_num(x, lo, hi, default) for x in v]


def _sanitize(raw: dict, keep_ids: bool = False) -> dict:
    steps = []
    for i, s in enumerate((raw.get('steps') or [])[:12]):
        if not isinstance(s, dict):
            continue
        steps.append({
            'n': int(_num(s.get('n'), 1, 99, i + 1)),
            'title': str(s.get('title') or f'Step {i + 1}')[:120],
            'text': str(s.get('text') or '')[:800],
        })
    if not steps:
        steps = [{'n': 1, 'title': 'Assemble', 'text': 'Put the pieces together.'}]
    valid_steps = {s['n'] for s in steps}
    parts = []
    for i, p in enumerate((raw.get('parts') or [])[:MAX_PARTS]):
        if not isinstance(p, dict):
            continue
        shape = p.get('shape') if p.get('shape') in SHAPES else 'box'
        step = int(_num(p.get('step'), 1, 99, steps[0]['n']))
        pid = str(p.get('id') or '')
        parts.append({
            'id': pid if keep_ids and re.fullmatch(r'p\d{1,3}', pid) else f'p{i + 1}',
            'name': str(p.get('name') or f'Part {i + 1}')[:80],
            'shape': shape,
            'material': str(p.get('material') or raw.get('material') or 'wood')[:60],
            'size': _vec(p.get('size'), 0.05, 400, 1),
            'position': _vec(p.get('position'), -400, 400, 0),
            'step': step if step in valid_steps else steps[0]['n'],
        })
    if not parts:
        raise ValueError('no parts')
    hardware = [
        {'name': str(h.get('name'))[:80], 'qty': int(_num(h.get('qty'), 1, 999, 1))}
        for h in (raw.get('hardware') or [])[:20] if isinstance(h, dict) and h.get('name')
    ]
    return {
        'project': str(raw.get('project') or 'Your project')[:120],
        'units': 'cm' if raw.get('units') == 'cm' else 'in',
        'material': str(raw.get('material') or '')[:60],
        'parts': parts, 'hardware': hardware, 'steps': steps,
    }


def _extract_json(text: str) -> dict:
    m = re.search(r'\{[\s\S]*\}', text or '')
    if not m:
        raise ValueError('no json')
    return json.loads(m.group(0))


def build_router(get_current_user, db):
    router = APIRouter()

    @router.post('/api/workshop/parts')
    async def make_parts(body: PartsReq, user=Depends(get_current_user)):
        brief = [f'Project: {body.description.strip()}']
        if body.dimensions:
            brief.append(f'Target dimensions: {body.dimensions}')
        if body.material:
            brief.append(f'Material: {body.material}')
        if body.skill:
            brief.append(f'Skill level: {body.skill}')
        if body.tools:
            brief.append(f'Tools available: {body.tools}')
        provider, model = resolve_model(None, 'gpt-5.1')

        async def _call():
            chat = LlmChat(api_key=API_KEY, session_id=f'workshop-{uuid.uuid4()}', system_message=SYSTEM)
            return await chat.with_model(provider, model).send_message(UserMessage(text='\n'.join(brief)))

        build = None
        for _ in range(2):
            try:
                build = _sanitize(_extract_json(await call_llm_with_retry(_call)))
                break
            except (ValueError, json.JSONDecodeError):
                logger.warning('workshop: bad parts JSON, retrying')
        if not build:
            raise HTTPException(502, "I couldn't design the 3D parts this time. Please try again.")
        doc = {
            'id': str(uuid.uuid4()), 'user_id': user['id'],
            'description': body.description.strip(),
            'created_at': datetime.now(timezone.utc).isoformat(), **build,
        }
        await db.workshop_builds.insert_one(dict(doc))
        return doc

    @router.get('/api/workshop/builds')
    async def list_builds(user=Depends(get_current_user)):
        cur = db.workshop_builds.find(
            {'user_id': user['id']},
            {'_id': 0, 'id': 1, 'project': 1, 'description': 1, 'created_at': 1, 'updated_at': 1, 'parts.id': 1},
        ).sort('created_at', -1).limit(30)
        out = []
        async for d in cur:
            out.append({**{k: v for k, v in d.items() if k != 'parts'}, 'part_count': len(d.get('parts') or [])})
        return out

    @router.patch('/api/workshop/builds/{build_id}/parts/{part_id}')
    async def update_part(build_id: str, part_id: str, body: PartUpdateReq, user=Depends(get_current_user)):
        doc = await db.workshop_builds.find_one({'id': build_id, 'user_id': user['id']}, {'_id': 0})
        if not doc:
            raise HTTPException(404, 'Build not found')
        part = next((p for p in doc['parts'] if p['id'] == part_id), None)
        if not part:
            raise HTTPException(404, 'Piece not found')
        if body.material:
            part['material'] = body.material.strip()[:60]
        if body.size:
            new_size = [_num(v, 0.05, 400, 1) for v in body.size]
            build = {k: doc[k] for k in ('project', 'units', 'material', 'parts', 'hardware', 'steps')}
            brief = (
                f"Here is an existing build as JSON:\n{json.dumps(build)}\n\n"
                f"Change piece {part_id} ('{part['name']}') size to {new_size} ({doc['units']}). "
                "Refit the connected pieces so everything still fits and touches correctly (adjust their sizes "
                "and positions as needed). Keep every piece's id, name, order and step unless it truly must change. "
                "Return the FULL updated build JSON in the same schema."
            )

            async def _call():
                chat = LlmChat(api_key=API_KEY, session_id=f'workshop-refit-{uuid.uuid4()}', system_message=SYSTEM)
                provider, model = resolve_model(None, 'gpt-5.1')
                return await chat.with_model(provider, model).send_message(UserMessage(text=brief))

            refit = None
            for _ in range(2):
                try:
                    refit = _sanitize(_extract_json(await call_llm_with_retry(_call)), keep_ids=True)
                    break
                except (ValueError, json.JSONDecodeError):
                    logger.warning('workshop: bad refit JSON, retrying')
            if not refit:
                raise HTTPException(502, "I couldn't refit the build this time. Please try again.")
            target = next((p for p in refit['parts'] if p['id'] == part_id), None)
            if target:
                target['size'] = new_size
                if body.material:
                    target['material'] = part['material']
            doc.update(refit)
        doc['updated_at'] = datetime.now(timezone.utc).isoformat()
        await db.workshop_builds.update_one({'id': build_id, 'user_id': user['id']}, {'$set': {
            k: doc[k] for k in ('project', 'units', 'material', 'parts', 'hardware', 'steps', 'updated_at')
        }})
        return doc

    @router.post('/api/workshop/builds/{build_id}/share')
    async def share_build(build_id: str, user=Depends(get_current_user)):
        doc = await db.workshop_builds.find_one({'id': build_id, 'user_id': user['id']}, {'_id': 0, 'share_token': 1})
        if doc is None:
            raise HTTPException(404, 'Build not found')
        token = doc.get('share_token') or uuid.uuid4().hex
        await db.workshop_builds.update_one({'id': build_id}, {'$set': {'share_token': token}})
        return {'token': token}

    @router.delete('/api/workshop/builds/{build_id}/share')
    async def unshare_build(build_id: str, user=Depends(get_current_user)):
        res = await db.workshop_builds.update_one({'id': build_id, 'user_id': user['id']}, {'$unset': {'share_token': ''}})
        if not res.matched_count:
            raise HTTPException(404, 'Build not found')
        return {'ok': True}

    @router.get('/api/workshop/shared/{token}')
    async def get_shared_build(token: str):
        doc = await db.workshop_builds.find_one(
            {'share_token': token},
            {'_id': 0, 'user_id': 0, 'share_token': 0, 'id': 0, 'description': 0},
        )
        if not doc:
            raise HTTPException(404, 'This build link was turned off or does not exist.')
        return doc

    @router.get('/api/workshop/builds/{build_id}')
    async def get_build(build_id: str, user=Depends(get_current_user)):
        doc = await db.workshop_builds.find_one({'id': build_id, 'user_id': user['id']}, {'_id': 0})
        if not doc:
            raise HTTPException(404, 'Build not found')
        return doc

    return router
