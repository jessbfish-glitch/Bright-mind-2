"""Workshop 3D parts — turns a DIY project description into a structured,
axis-aligned 3D parts model (real sizes + assembled positions + build steps + hardware)
that the frontend renders as movable pieces on a workbench.

Every build is run through the plain-code geometry checker before it is saved; problems are
sent back to the AI as a small patch request (up to 2 rounds). Long AI work runs as a
background job the frontend polls.
"""
import asyncio
import json
import logging
import re
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage

from llm_common import API_KEY, call_llm_with_retry, resolve_model
from workshop_geometry import check_geometry, parse_target
from workshop_lumber import NOMINAL, cut_plan, edit_build, nominal_of
from workshop_safety import safety_checks

logger = logging.getLogger(__name__)

SHAPES = {'box', 'cylinder', 'bracket'}
KINDS = {'panel', 'board', 'leg', 'post', 'rail', 'guard', 'slat', 'deck', 'platform', 'joist', 'beam', 'ledger',
         'rim', 'cleat', 'rung', 'step', 'stretcher', 'apron', 'trim', 'other'}
FASTENERS = {'wood_screw', 'structural_screw', 'lag_screw', 'bolt', 'carriage_bolt', 'joist_hanger', 'bracket', 'nail'}
WALLS = ('back', 'left', 'right')
MAX_PARTS = 120
FIX_ROUNDS = 2
KEYS = ('project', 'units', 'material', 'parts', 'hardware', 'fasteners', 'steps', 'walls', 'envelope')

SYSTEM = (
    "You are a precise woodworking / DIY designer. Output ONLY a JSON object, no prose, no markdown.\n"
    "Model the project as separate physical pieces with REAL dimensions, axis-aligned in their assembled pose.\n"
    "Coordinates: Y is up, the floor is y=0, the project is centred on x=0,z=0. The back of the project is -z, "
    "left is -x, right is +x. `position` is the CENTRE of each piece; `size` is [x, y, z] extents in the assembled pose "
    "(e.g. a left/right side panel is [thickness, height, depth], a front/back panel [width, height, thickness], "
    "a shelf or seat [width, thickness, depth]). Check every piece's x/y/z span against its neighbours.\n"
    "Pieces must touch but NEVER overlap or duplicate each other. Every piece must rest on the floor, be fixed to a wall "
    "the project sits against, or touch another supported piece. Everything stays inside `envelope`.\n"
    "Framing lumber (joists, beams, ledgers, rims) runs level and stands ON EDGE (its wide face vertical). Joists cross "
    "(run perpendicular to) the beams/ledgers that carry them. Ledgers run along the wall they are fixed to.\n"
    "Hardware is NOT a piece: put every screw, lag, bolt, nail, joist hanger and bracket in `fasteners`, with the "
    "piece ids it joins (use \"wall\" for a wall), each install point in assembled coordinates in `at`, its size, "
    "pilot hole and spacing. Every load-bearing joint needs fasteners. Ledgers: lag or structural screws into the "
    "wall studs, 16 in apart or closer. Joists that butt into a beam or ledger get a joist hanger at that end. "
    "Beds and lofts: guard rails on every open side, top at least 5 in above a 6 in mattress, openings 15 in or less "
    "(ladder gap); ladder rungs 10-12 in apart.\n"
    "Schema:\n"
    "{\"project\": str, \"units\": \"in\"|\"cm\", \"material\": str, \"envelope\": [x, y, z],\n"
    " \"walls\": [\"back\"|\"left\"|\"right\" sides that sit against a wall],\n"
    " \"parts\": [{\"id\": \"p1\", \"name\": str, \"kind\": " + '|'.join(sorted(KINDS)) + ", \"nominal\": \"2x6\"|null,\n"
    "   \"shape\": \"box\"|\"cylinder\", \"material\": str, \"size\": [x, y, z], \"position\": [x, y, z], \"step\": int}],\n"
    " \"fasteners\": [{\"id\": \"h1\", \"type\": " + '|'.join(sorted(FASTENERS)) + ", \"name\": str,\n"
    "   \"size\": str, \"pilot\": str, \"spacing\": str, \"joins\": [\"p1\", \"p2\"|\"wall\"], \"at\": [[x, y, z], ...],\n"
    "   \"step\": int, \"how\": str}],\n"
    " \"steps\": [{\"n\": int, \"title\": str, \"text\": str}]}\n"
    f"Rules: at most {MAX_PARTS} parts (hardware doesn't count); at most 60 fastener entries with up to 24 points "
    "each; 3-10 steps; every part.step and fastener.step refers to an existing step n; `envelope` is the finished "
    "overall size and must equal the target dimensions when given (width x, height y, depth z); use real lumber "
    "sizes (2x6 = 1.5 x 5.5 in, 1x boards 0.75 in thick) and set `nominal` for dimensional lumber."
)

PATCH_RULES = (
    "Reply ONLY with a JSON patch, not the whole build:\n"
    "{\"update\": [full part objects to replace, same id], \"add\": [new part objects], \"remove\": [part ids],\n"
    " \"fasteners_update\": [full fastener objects], \"fasteners_add\": [...], \"fasteners_remove\": [fastener ids],\n"
    " \"walls\": optional new list, \"envelope\": optional new [x, y, z], \"steps\": optional full steps list}"
)


class PartsReq(BaseModel):
    description: str = Field(min_length=3, max_length=2000)
    dimensions: Optional[str] = Field(None, max_length=200)
    material: Optional[str] = Field(None, max_length=120)
    skill: Optional[str] = Field(None, max_length=40)
    tools: Optional[str] = Field(None, max_length=300)
    use_my_lumber: bool = False


class PartUpdateReq(BaseModel):
    size: Optional[list[float]] = Field(None, min_length=3, max_length=3)
    material: Optional[str] = Field(None, max_length=60)


class EditReq(BaseModel):
    action: str = Field(pattern='^(shorten|swap|remove)$')
    part_id: str = Field(max_length=10)
    length: Optional[float] = Field(None, gt=0, lt=2000)
    nominal: Optional[str] = Field(None, max_length=8)


class WallsReq(BaseModel):
    walls: list[str] = Field(max_length=3)


class LumberItem(BaseModel):
    nominal: str = Field(max_length=8)
    length: float = Field(gt=0, le=480)
    qty: int = Field(ge=1, le=200)


class LumberReq(BaseModel):
    items: list[LumberItem] = Field(max_length=60)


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


def _part(p, i, fallback_material, valid_steps, first_step, keep_id, units='in'):
    pid = str(p.get('id') or '')
    step = int(_num(p.get('step'), 1, 99, first_step))
    nominal = str(p.get('nominal') or '').lower().replace(' ', '')
    return {
        'id': pid if keep_id and re.fullmatch(r'p\d{1,3}', pid) else f'p{i + 1}',
        'name': str(p.get('name') or f'Part {i + 1}')[:80],
        'kind': p.get('kind') if p.get('kind') in KINDS else 'other',
        'nominal': nominal if nominal in NOMINAL else nominal_of({'size': _vec(p.get('size'), 0.05, 400, 1)}, units),
        'shape': p.get('shape') if p.get('shape') in SHAPES else 'box',
        'material': str(p.get('material') or fallback_material or 'wood')[:60],
        'size': _vec(p.get('size'), 0.05, 400, 1),
        'position': _vec(p.get('position'), -400, 400, 0),
        'step': step if step in valid_steps else first_step,
    }


def _fastener(f, i, part_ids, valid_steps, first_step):
    joins = [str(j) for j in (f.get('joins') or []) if str(j) in part_ids or str(j) == 'wall'][:8]
    if len(joins) < 2 or all(j == 'wall' for j in joins):
        return None
    at = [_vec(pt, -400, 400, 0) for pt in (f.get('at') or [])[:24] if isinstance(pt, (list, tuple))]
    step = int(_num(f.get('step'), 1, 99, first_step))
    fid = str(f.get('id') or '')
    return {
        'id': fid if re.fullmatch(r'h\d{1,3}', fid) else f'h{i + 1}',
        'type': f.get('type') if f.get('type') in FASTENERS else 'wood_screw',
        'name': str(f.get('name') or 'Screw')[:80], 'size': str(f.get('size') or '')[:60],
        'pilot': str(f.get('pilot') or '')[:60], 'spacing': str(f.get('spacing') or '')[:80],
        'how': str(f.get('how') or '')[:300], 'joins': joins, 'at': at,
        'qty': len(at) or int(_num(f.get('qty'), 1, 999, 1)),
        'step': step if step in valid_steps else first_step,
    }


def _sanitize(raw: dict, keep_ids: bool = False) -> dict:
    steps = []
    for i, s in enumerate((raw.get('steps') or [])[:12]):
        if isinstance(s, dict):
            steps.append({'n': int(_num(s.get('n'), 1, 99, i + 1)), 'title': str(s.get('title') or f'Step {i + 1}')[:120],
                          'text': str(s.get('text') or '')[:800]})
    if not steps:
        steps = [{'n': 1, 'title': 'Assemble', 'text': 'Put the pieces together.'}]
    valid, first = {s['n'] for s in steps}, steps[0]['n']
    parts, seen = [], set()
    for i, p in enumerate((raw.get('parts') or [])[:MAX_PARTS]):
        if isinstance(p, dict):
            part = _part(p, i, raw.get('material'), valid, first, keep_ids, 'cm' if raw.get('units') == 'cm' else 'in')
            if part['id'] in seen:
                part['id'] = f'p{len(seen) + 200}'
            seen.add(part['id'])
            parts.append(part)
    if not parts:
        raise ValueError('no parts')
    ids = {p['id'] for p in parts}
    fasteners = [x for x in (_fastener(f, i, ids, valid, first) for i, f in enumerate((raw.get('fasteners') or [])[:60])
                             if isinstance(f, dict)) if x]
    env = raw.get('envelope')
    return {
        'project': str(raw.get('project') or 'Your project')[:120],
        'units': 'cm' if raw.get('units') == 'cm' else 'in',
        'material': str(raw.get('material') or '')[:60],
        'envelope': _vec(env, 0.1, 2000, 1) if isinstance(env, list) and len(env) == 3 else None,
        'walls': [w for w in WALLS if w in (raw.get('walls') or [])],
        'parts': parts, 'fasteners': fasteners,
        'hardware': _hardware_summary(fasteners, raw.get('hardware')),
        'steps': steps,
    }


def _hardware_summary(fasteners, legacy=None):
    if not fasteners:
        return [{'name': str(h.get('name'))[:80], 'qty': int(_num(h.get('qty'), 1, 999, 1))}
                for h in (legacy or [])[:20] if isinstance(h, dict) and h.get('name')]
    tally = {}
    for f in fasteners:
        key = f"{f['name']} {f['size']}".strip()
        tally[key] = tally.get(key, 0) + f['qty']
    return [{'name': k, 'qty': v} for k, v in tally.items()]


def _apply_patch(build: dict, patch: dict) -> dict:
    parts = {p['id']: p for p in build['parts']}
    for pid in patch.get('remove') or []:
        parts.pop(str(pid), None)
    for p in (patch.get('update') or []) + (patch.get('add') or []):
        if isinstance(p, dict):
            pid = str(p.get('id') or '')
            if not re.fullmatch(r'p\d{1,3}', pid) or (pid in parts and p in (patch.get('add') or [])):
                pid = f'p{max([int(k[1:]) for k in parts] + [0]) + 1}'
            parts[pid] = {**parts.get(pid, {}), **p, 'id': pid}
    fas = {f['id']: f for f in build.get('fasteners') or []}
    for fid in patch.get('fasteners_remove') or []:
        fas.pop(str(fid), None)
    for f in (patch.get('fasteners_update') or []) + (patch.get('fasteners_add') or []):
        if isinstance(f, dict):
            fid = str(f.get('id') or '')
            if not re.fullmatch(r'h\d{1,3}', fid) or (fid in fas and f in (patch.get('fasteners_add') or [])):
                fid = f'h{max([int(k[1:]) for k in fas] + [0]) + 1}'
            fas[fid] = {**fas.get(fid, {}), **f, 'id': fid}
    raw = {k: build.get(k) for k in KEYS}
    raw.update(parts=list(parts.values()), fasteners=list(fas.values()))
    for k in ('walls', 'envelope', 'steps'):
        if patch.get(k):
            raw[k] = patch[k]
    return _sanitize(raw, keep_ids=True)


def _extract_json(text: str) -> dict:
    m = re.search(r'\{[\s\S]*\}', text or '')
    if not m:
        raise ValueError('no json')
    return json.loads(m.group(0))


async def _ask(prompt: str) -> dict:
    provider, model = resolve_model(None, 'gpt-5.1')

    async def _call():
        chat = LlmChat(api_key=API_KEY, session_id=f'workshop-{uuid.uuid4()}', system_message=SYSTEM)
        return await chat.with_model(provider, model).send_message(UserMessage(text=prompt))

    last = None
    for _ in range(2):
        try:
            # The LLM client blocks while it waits; run it on its own loop in a worker thread.
            text = await asyncio.to_thread(lambda: asyncio.run(call_llm_with_retry(_call)))
            return _extract_json(text)
        except (ValueError, json.JSONDecodeError) as e:
            last = e
            logger.warning('workshop: bad JSON from model, retrying')
    raise ValueError(f'bad json: {last}')


def _now():
    return datetime.now(timezone.utc).isoformat()


def _lean(doc):
    return {k: doc.get(k) for k in KEYS}


def evaluate(doc: dict, inventory: list) -> dict:
    """Run every plain-code check and attach results. Called before every save."""
    doc['cut_plan'] = cut_plan(doc, inventory)
    doc['checks'] = {'problems': check_geometry(doc, parse_target(doc.get('dimensions'))), 'checked_at': _now()}
    doc['safety'] = safety_checks(doc)
    return doc


def build_router(get_current_user, db):
    router = APIRouter()
    tasks = set()

    async def inventory_for(uid):
        d = await db.workshop_lumber.find_one({'user_id': uid}, {'_id': 0, 'items': 1})
        return (d or {}).get('items') or []

    async def set_job(jid, **kw):
        await db.workshop_jobs.update_one({'id': jid}, {'$set': {**kw, 'updated_at': _now()}})

    async def check_and_fix(jid, doc, inventory):
        evaluate(doc, inventory)
        used = 0
        for rnd in range(1, FIX_ROUNDS + 1):
            problems = doc['checks']['problems']
            if not problems:
                break
            used = rnd
            await set_job(jid, stage=f'Fixing {len(problems)} problem{"s" if len(problems) != 1 else ""} (round {rnd} of {FIX_ROUNDS})\u2026')
            prompt = (f"Build JSON:\n{json.dumps(_lean(doc))}\n\nA geometry checker found these problems:\n"
                      + '\n'.join(f"- {p['message']} (pieces: {', '.join(p['parts']) or 'overall'})" for p in problems)
                      + "\nWhere those pieces are now (x, y, z spans):\n" + _spans(doc, problems)
                      + (f"\nOnly use these boards: {_inventory_text(inventory)}" if doc.get('use_inventory') else '')
                      + "\nFix every problem with as few changes as possible. Keep ids.\n" + PATCH_RULES)
            try:
                patched = _apply_patch(doc, await _ask(prompt))
            except (ValueError, json.JSONDecodeError):
                logger.warning('workshop: fix round %s failed', rnd)
                continue
            doc.update(patched)
            evaluate(doc, inventory)
            await set_job(jid, stage='Re-checking geometry\u2026')
        doc['checks']['fix_rounds'] = used
        return doc

    def spawn(coro):
        t = asyncio.create_task(coro)
        tasks.add(t)
        t.add_done_callback(tasks.discard)

    async def new_job(uid, stage, work):
        jid = str(uuid.uuid4())
        await db.workshop_jobs.insert_one({'id': jid, 'user_id': uid, 'status': 'running', 'stage': stage,
                                           'created_at': _now(), 'updated_at': _now()})

        async def runner():
            try:
                doc = await work(jid)
                await set_job(jid, status='done', stage='Done', build_id=doc['id'])
            except HTTPException as e:
                await set_job(jid, status='error', error=e.detail)
            except Exception:
                logger.exception('workshop job failed')
                await set_job(jid, status='error', error="I couldn't finish that build this time. Please try again.")
        spawn(runner())
        return {'job_id': jid}

    async def save(doc):
        doc['updated_at'] = _now()
        await db.workshop_builds.update_one({'id': doc['id'], 'user_id': doc['user_id']}, {'$set': {
            k: doc.get(k) for k in (*KEYS, 'checks', 'safety', 'cut_plan', 'updated_at', 'use_inventory')}})
        return doc

    async def owned(build_id, uid):
        doc = await db.workshop_builds.find_one({'id': build_id, 'user_id': uid}, {'_id': 0})
        if not doc:
            raise HTTPException(404, 'Build not found')
        return doc

    @router.post('/api/workshop/parts')
    async def make_parts(body: PartsReq, user=Depends(get_current_user)):
        inventory = await inventory_for(user['id'])
        if body.use_my_lumber and not inventory:
            raise HTTPException(400, 'Add some boards to My lumber first.')
        brief = [f'Project: {body.description.strip()}']
        if body.dimensions:
            brief.append(f'Target dimensions: {body.dimensions}')
        for label, v in (('Material', body.material), ('Skill level', body.skill), ('Tools available', body.tools)):
            if v:
                brief.append(f'{label}: {v}')
        if body.use_my_lumber:
            brief.append(f'Use ONLY these boards I own (cut every piece from one of them): {_inventory_text(inventory)}')

        async def work(jid):
            raw = await _ask('\n'.join(brief))
            await set_job(jid, stage='Checking geometry\u2026')
            doc = {'id': str(uuid.uuid4()), 'user_id': user['id'], 'description': body.description.strip(),
                   'dimensions': body.dimensions, 'use_inventory': body.use_my_lumber,
                   'created_at': _now(), **_sanitize(raw)}
            await check_and_fix(jid, doc, inventory)
            await db.workshop_builds.insert_one(dict(doc))
            return doc
        try:
            return await new_job(user['id'], 'Designing your 3D pieces\u2026', work)
        except ValueError:
            raise HTTPException(502, "I couldn't design the 3D parts this time. Please try again.")

    @router.get('/api/workshop/jobs/{job_id}')
    async def get_job(job_id: str, user=Depends(get_current_user)):
        job = await db.workshop_jobs.find_one({'id': job_id, 'user_id': user['id']}, {'_id': 0})
        if not job:
            raise HTTPException(404, 'Job not found')
        if job['status'] == 'running' and datetime.fromisoformat(job['updated_at']) < datetime.now(timezone.utc) - timedelta(minutes=8):
            job.update(status='error', error='That took too long. Please try again.')
        if job['status'] == 'done':
            job['build'] = await owned(job['build_id'], user['id'])
        return job

    @router.get('/api/workshop/builds')
    async def list_builds(user=Depends(get_current_user)):
        cur = db.workshop_builds.find(
            {'user_id': user['id']},
            {'_id': 0, 'id': 1, 'project': 1, 'description': 1, 'created_at': 1, 'updated_at': 1, 'parts.id': 1, 'checks.problems.code': 1},
        ).sort('created_at', -1).limit(30)
        out = []
        async for d in cur:
            out.append({**{k: v for k, v in d.items() if k not in ('parts', 'checks')}, 'part_count': len(d.get('parts') or []),
                        'problem_count': len(((d.get('checks') or {}).get('problems')) or [])})
        return out

    @router.patch('/api/workshop/builds/{build_id}/parts/{part_id}')
    async def update_part(build_id: str, part_id: str, body: PartUpdateReq, user=Depends(get_current_user)):
        doc = await owned(build_id, user['id'])
        part = next((p for p in doc['parts'] if p['id'] == part_id), None)
        if not part:
            raise HTTPException(404, 'Piece not found')
        inventory = await inventory_for(user['id'])
        if body.material:
            part['material'] = body.material.strip()[:60]
        if not body.size:
            return await save(evaluate(doc, inventory))
        new_size = [_num(v, 0.05, 400, 1) for v in body.size]

        async def work(jid):
            prompt = (f"Build JSON:\n{json.dumps(_lean(doc))}\n\nChange piece {part_id} ('{part['name']}') size to {new_size} "
                      f"({doc['units']}). Refit the connected pieces and fasteners so everything still fits and touches "
                      "correctly. Keep ids, names and steps unless they truly must change.\n" + PATCH_RULES)
            doc.update(_apply_patch(doc, await _ask(prompt)))
            target = next((p for p in doc['parts'] if p['id'] == part_id), None)
            if target:
                target['size'] = new_size
            await set_job(jid, stage='Checking geometry\u2026')
            await check_and_fix(jid, doc, inventory)
            return await save(doc)
        return await new_job(user['id'], 'Refitting the connected pieces\u2026', work)

    @router.post('/api/workshop/builds/{build_id}/fix')
    async def fix_build(build_id: str, user=Depends(get_current_user)):
        doc = await owned(build_id, user['id'])
        inventory = await inventory_for(user['id'])

        async def work(jid):
            await check_and_fix(jid, doc, inventory)
            return await save(doc)
        return await new_job(user['id'], 'Checking geometry\u2026', work)

    async def edited(build_id, body, uid):
        doc = await owned(build_id, uid)
        if body.action == 'shorten' and not body.length:
            raise HTTPException(400, 'Enter the length you actually cut.')
        if body.action == 'swap' and body.nominal not in NOMINAL:
            raise HTTPException(400, 'Pick a board size.')
        try:
            new, changed, removed = edit_build(doc, body.action, body.part_id, body.length, body.nominal)
        except KeyError:
            raise HTTPException(404, 'Piece not found')
        except ValueError as e:
            raise HTTPException(400, str(e))
        new['hardware'] = _hardware_summary(new.get('fasteners'), new.get('hardware'))
        return evaluate(new, await inventory_for(uid)), changed, removed

    @router.post('/api/workshop/builds/{build_id}/preview')
    async def preview_edit(build_id: str, body: EditReq, user=Depends(get_current_user)):
        new, changed, removed = await edited(build_id, body, user['id'])
        return {'build': new, 'changed': changed, 'removed': removed}

    @router.post('/api/workshop/builds/{build_id}/apply')
    async def apply_edit(build_id: str, body: EditReq, user=Depends(get_current_user)):
        new, _, _ = await edited(build_id, body, user['id'])
        return await save(new)

    @router.put('/api/workshop/builds/{build_id}/walls')
    async def set_walls(build_id: str, body: WallsReq, user=Depends(get_current_user)):
        doc = await owned(build_id, user['id'])
        doc['walls'] = [w for w in WALLS if w in body.walls]
        return await save(evaluate(doc, await inventory_for(user['id'])))

    @router.get('/api/workshop/lumber')
    async def get_lumber(user=Depends(get_current_user)):
        return {'items': await inventory_for(user['id']), 'sizes': list(NOMINAL)}

    @router.put('/api/workshop/lumber')
    async def put_lumber(body: LumberReq, user=Depends(get_current_user)):
        bad = sorted({i.nominal for i in body.items if i.nominal not in NOMINAL})
        if bad:
            raise HTTPException(400, f"Unknown board size: {', '.join(bad)}")
        items = [i.model_dump() for i in body.items]
        await db.workshop_lumber.update_one({'user_id': user['id']}, {'$set': {'items': items, 'updated_at': _now()}}, upsert=True)
        return {'items': items, 'sizes': list(NOMINAL)}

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
            {'_id': 0, 'user_id': 0, 'share_token': 0, 'id': 0, 'description': 0, 'cut_plan': 0},
        )
        if not doc:
            raise HTTPException(404, 'This build link was turned off or does not exist.')
        return doc

    @router.get('/api/workshop/builds/{build_id}')
    async def get_build(build_id: str, user=Depends(get_current_user)):
        doc = await owned(build_id, user['id'])
        return await save(evaluate(doc, await inventory_for(user['id'])))

    return router


def _inventory_text(items):
    return '; '.join(f"{i['qty']} x {i['nominal']} ({NOMINAL[i['nominal']][0]} x {NOMINAL[i['nominal']][1]} in actual) "
                     f"{i['length']:g} in long" for i in items)


def _spans(doc, problems):
    ids = {i for p in problems for i in p['parts']}
    out = []
    for p in doc['parts']:
        if p['id'] in ids:
            s = ', '.join(f"{a} {p['position'][k] - p['size'][k] / 2:g}..{p['position'][k] + p['size'][k] / 2:g}" for k, a in enumerate('xyz'))
            out.append(f"- {p['id']} {p['name']}: {s}")
    return '\n'.join(out) or '- (overall size)'
