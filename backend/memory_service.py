"""
Memory Service — a persistent, cross-studio "Memory Profile" per user, a
lightweight "Check-ins" (follow-ups) list, and "Patterns" — recurring
thought/emotional/decision/relational patterns the AI notices over time.

Every conversation across EVERY studio (Chat, Analyze, Tarot, Self
Improvement, Songwriting, Journal, etc.) feeds this. After each assistant
reply, ONE background LLM call extracts all three:
  1) durable facts/preferences/context about the user (Memory Profile),
  2) things worth proactively following up on later (Check-ins), and
  3) recurring patterns in how they think/react/decide (Patterns) —
into a single JSON payload, keeping cost to one extraction call per
exchange. Any new conversation (any studio) gets a compact digest of all
three injected into its system prompt, so the AI already "knows" the user
and can speak to them directly and personally — see llm_common.py's
GROWTH_PERSONA_DIRECTIVE for the non-negotiable tone this is paired with
(never sycophantic; names patterns plainly; growth over comfort).

Fully visible + editable from Settings -> Your Memory / Check-ins / Patterns.

IMPORTANT (user-reported gap, fixed): memory must hold onto EXACT
specifics — schedules, dollar amounts, dates, recurring commitments — not
vague summaries. See EXTRACTION_SYSTEM below.

CONNECTED MEMORY: facts and patterns can optionally carry a
`related_person` (a name matching one of the user's saved Contacts) so the
AI can reason across a person + a situation + how the user reacted to it,
instead of treating every memory as an isolated, unlinked fact.
"""
import os
import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from emergentintegrations.llm.chat import LlmChat, UserMessage
from llm_common import resolve_model

logger = logging.getLogger('brightmind.memory')

API_KEY = os.environ.get('EMERGENT_LLM_KEY', '')


def _now_iso():
    return datetime.now(timezone.utc).isoformat()


def _make_id():
    return str(uuid.uuid4())


CATEGORIES = [
    'identity', 'relationships', 'preferences', 'work', 'health', 'goals',
    'commitments', 'history', 'other',
]

CATEGORY_LABEL = {
    'identity': 'Identity & Basics',
    'relationships': 'People & Relationships',
    'preferences': 'Preferences & Style',
    'work': 'Work & Routine',
    'health': 'Health & Wellbeing',
    'goals': 'Goals & Growth',
    'commitments': 'Schedules, Numbers & Commitments',
    'history': 'Life History',
    'other': 'Other',
}

PATTERN_CATEGORIES = ['thought_pattern', 'emotional_pattern', 'decision_pattern', 'relational_pattern']

PATTERN_CATEGORY_LABEL = {
    'thought_pattern': 'Thinking patterns',
    'emotional_pattern': 'Emotional patterns',
    'decision_pattern': 'Decision patterns',
    'relational_pattern': 'Relationship patterns',
}

# active = still happening / worth naming when relevant
# improving = the user has shown real, noticed change — name that too
# archived = user dismissed it (stop tracking / stop surfacing)
PATTERN_STATUSES = ('active', 'improving', 'archived')

EXTRACTION_SYSTEM = (
    "You maintain a single user's long-term MEMORY PROFILE, a short list of open CHECK-INS "
    "(follow-ups), and a short list of behavioral/thought PATTERNS, across every conversation they "
    "have in this app and every feature/studio (chat, journal, tarot, self-improvement, songwriting, "
    "analyze, etc.). This feeds an assistant whose core job is to help this person become more "
    "self-aware and make better decisions — never a yes-man, never sycophantic, but always "
    "fundamentally on their side.\n\n"

    "PART 1 — MEMORY. Read the latest exchange (plus the recent conversation context and the existing "
    "memory already recorded below) and output ONLY the changes needed: new durable facts to add, "
    "existing facts to update (e.g. a changed job, a new detail about someone, a refined number), and "
    "facts to remove if the user explicitly said something is no longer true.\n\n"
    "CRITICAL — PRESERVE SPECIFICS, DO NOT GENERALIZE: this memory must hold onto the EXACT details the "
    "user relies on or repeats — custody/visitation schedules (which days, how often), dollar amounts, "
    "dates, appointment/deadline times, legal or financial figures, recurring routines. NEVER water "
    "these down into a vague summary like 'discussed custody arrangements' — capture the actual days, "
    "amounts, and frequencies stated, as close to verbatim as possible, so a LATER question like 'how "
    "does this add up?' or 'what's my schedule again?' can be answered correctly from memory alone, "
    "even in a brand-new conversation. If the user adds to, corrects, or extends a number/schedule "
    "already in memory, UPDATE that fact to the fullest, most precise combined version — never shrink "
    "it back down to something vaguer. Only skip genuine one-off small talk/logistics (e.g. 'running to "
    "the store today') — recurring commitments, schedules, and figures are NEVER just 'small talk'.\n\n"
    "CONNECTED MEMORY: if a fact is clearly ABOUT or TIED TO one of the named people listed under "
    "'KNOWN PEOPLE' below (e.g. a situation with them, how the user reacted, how the user feels about "
    "them), set \"related_person\" to that person's name exactly as listed so it can be linked back to "
    "their profile. Leave it null when a fact isn't tied to a specific person.\n\n"
    "Categories: identity (name, age, location, basics), relationships (named people in their life and "
    "who they are to the user), preferences (likes/dislikes/communication style), work (job, routine, "
    "goals at work), health (physical/mental wellbeing mentioned), goals (things they're working "
    "toward), commitments (schedules, recurring obligations, dollar amounts, dates, legal/financial "
    "specifics — e.g. custody schedules, payment plans, deadlines, bills), history (past events/"
    "background), other.\n\n"

    "PART 2 — CHECK-INS. Separately, notice anything worth proactively following up on later: an "
    "upcoming event, a pending outcome, a goal they're mid-progress on, something stressful left "
    "unresolved. Add a new check-in ONLY if it is not already covered by one of the EXISTING OPEN "
    "CHECK-INS listed below (never create near-duplicates). If this exchange resolves or clearly "
    "answers an existing open check-in, mark it resolved by its id.\n\n"

    "PART 3 — PATTERNS. This is the most important part for actually helping this person grow. Look "
    "across the latest exchange AND the recent conversation context for a RECURRING pattern in how "
    "they think, react, decide, or relate to others — especially ones working against them (e.g. "
    "avoiding a hard conversation by changing the subject, assuming the worst about themselves after "
    "one setback, over-committing then resenting it, picking the same type of unavailable partner, "
    "blaming others when stressed, procrastinating until panic forces action). Be SPECIFIC and DIRECT "
    "in how you describe it — not clinical, not vague, not softened. Write it the way a wise, honest "
    "friend would put it to their face.\n"
    "- Only ADD a new pattern if you're seeing real signal (the exchange itself shows it clearly, or it "
    "clearly echoes something already reflected in existing memory) — don't invent patterns from a "
    "single ambiguous data point.\n"
    "- If this exchange is ANOTHER instance of a pattern already listed below, REINFORCE that pattern's "
    "id instead of adding a near-duplicate.\n"
    "- If the user is explicitly reporting they handled this differently THIS time — caught themselves, "
    "chose otherwise, broke the cycle — do NOT just reinforce it as if nothing changed. Mark it in "
    "\"improving\" so the assistant can genuinely acknowledge the growth next time it comes up.\n"
    "- Tie a pattern to \"related_person\" (from KNOWN PEOPLE below) when it's specifically about how "
    "they relate to that person.\n\n"

    "Return STRICT JSON only, no markdown fence, no commentary, in exactly this shape:\n"
    '{"memory": {"add": [{"category": "...", "content": "one specific, durable fact — exact numbers/'
    'dates/schedules preserved, up to 2 short sentences", "related_person": "Name or null"}], '
    '"update": [{"id": "<existing fact id>", "content": "the corrected/expanded fact, full precision '
    'kept"}], "remove": ["<existing fact id>"]}, '
    '"checkins": {"add": [{"content": "short, specific thing to check on later"}], "resolve": '
    '["<existing checkin id>"]}, '
    '"patterns": {"add": [{"category": "thought_pattern|emotional_pattern|decision_pattern|'
    'relational_pattern", "content": "specific, direct description of the pattern", "related_person": '
    '"Name or null"}], "reinforce": ["<existing pattern id>"], "improving": ["<existing pattern id>"]}}\n'
    'If nothing qualifies in a section, return an empty array for it. Never invent facts/patterns not '
    "actually stated or clearly implied. Max 8 new memory facts, 3 new check-ins, and 2 new patterns "
    "per exchange."
)


async def _open_checkins(db, user_id: str, limit: int = 60) -> list:
    try:
        return await db.checkins.find(
            {'user_id': user_id, 'status': 'open'}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=limit)
    except Exception:
        logger.exception('memory: open checkins fetch failed')
        return []


async def _active_patterns(db, user_id: str, limit: int = 60) -> list:
    try:
        return await db.patterns.find(
            {'user_id': user_id, 'status': {'$in': ['active', 'improving']}}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=limit)
    except Exception:
        logger.exception('memory: active patterns fetch failed')
        return []


async def _known_people(db, user_id: str, limit: int = 100) -> list:
    """Short list of the user's saved Contact names — passed into the
    extraction prompt so memory facts/patterns can be tied to a specific
    person (`related_person`), and injected into the digest so the AI can
    reason across a person + situation + reaction together."""
    try:
        contacts = await db.contacts.find(
            {'user_id': user_id}, {'_id': 0, 'name': 1},
        ).to_list(length=limit)
        return [c['name'] for c in contacts if c.get('name')]
    except Exception:
        logger.exception('memory: known people fetch failed')
        return []


async def get_memory_digest(db, user_id: str, max_chars: int = 8000) -> str:
    """Compact digest of everything remembered about this user — facts,
    open check-ins, and active patterns — formatted for direct injection
    into any studio's system prompt. This is the single injection point
    used across every studio, so check-ins/patterns surface contextually
    without any per-studio wiring."""
    try:
        facts = await db.memory_facts.find(
            {'user_id': user_id}, {'_id': 0, 'category': 1, 'content': 1, 'related_person': 1},
        ).sort('updated_at', -1).to_list(length=300)
    except Exception:
        logger.exception('memory: digest fetch failed')
        facts = []

    open_checkins = await _open_checkins(db, user_id, limit=8)
    patterns = await _active_patterns(db, user_id, limit=12)

    if not facts and not open_checkins and not patterns:
        return ''

    lines = [
        "### WHAT YOU ALREADY KNOW ABOUT THIS PERSON (remembered from past conversations, across every "
        "part of the app)",
        "Use this naturally, like someone who has actually been paying attention. Do NOT re-ask about "
        "anything below, and do NOT round off or simplify numbers/schedules/dates listed here — repeat "
        "them back exactly if asked. Do NOT recite this list verbatim; weave it in only when relevant.",
    ]
    by_cat = {}
    for f in facts:
        by_cat.setdefault(f.get('category') or 'other', []).append(f)
    for cat in CATEGORIES:
        items = by_cat.get(cat)
        if not items:
            continue
        lines.append(f"\n{CATEGORY_LABEL.get(cat, cat)}:")
        for it in items:
            rp = it.get('related_person')
            suffix = f" (re: {rp})" if rp else ''
            lines.append(f"- {it.get('content') or ''}{suffix}")

    if patterns:
        active_p = [p for p in patterns if p.get('status') == 'active']
        improving_p = [p for p in patterns if p.get('status') == 'improving']
        if active_p:
            lines.append(
                "\n### PATTERNS WORTH NAMING DIRECTLY WHEN RELEVANT (don't avoid these to be nice — "
                "naming them plainly, kindly, and specifically is how you actually help)"
            )
            for p in active_p:
                rp = p.get('related_person')
                suffix = f" (re: {rp})" if rp else ''
                seen = p.get('evidence_count') or 1
                times = f", seen {seen}x" if seen > 1 else ''
                lines.append(f"- [{PATTERN_CATEGORY_LABEL.get(p.get('category'), p.get('category'))}] {p.get('content') or ''}{suffix}{times}")
        if improving_p:
            lines.append(
                "\n### GROWTH SO FAR (they're actively working on these — acknowledge it plainly when it comes up, don't ignore the progress)"
            )
            for p in improving_p:
                rp = p.get('related_person')
                suffix = f" (re: {rp})" if rp else ''
                lines.append(f"- {p.get('content') or ''}{suffix}")

    if open_checkins:
        lines.append(
            "\n### THINGS TO FOLLOW UP ON (ask naturally ONLY if it genuinely fits the conversation — "
            "never force it, never interrogate, never list them all at once)"
        )
        for c in open_checkins:
            content = c.get('content') or ''
            if content:
                lines.append(f"- {content}")

    digest = '\n'.join(lines)
    return digest[:max_chars]


async def update_memory_from_exchange(db, user_id: str, user_text: str, assistant_text: str,
                                       mode: Optional[str] = None,
                                       recent_transcript: Optional[str] = None):
    """Fire-and-forget: ONE LLM call that extracts (1) new/updated memory
    facts, (2) check-in add/resolve ops, and (3) pattern add/reinforce/
    improving ops from this exchange, using the surrounding recent
    conversation for context so multi-turn specifics (e.g. a schedule
    pieced together across several messages, or a pattern only visible
    across a few exchanges) aren't lost. Never raises — additive
    personalization layered on top of core chat, never allowed to break or
    slow down the actual conversation."""
    if not API_KEY or not (user_text or '').strip():
        return
    try:
        existing = await db.memory_facts.find(
            {'user_id': user_id}, {'_id': 0, 'id': 1, 'category': 1, 'content': 1},
        ).sort('updated_at', -1).to_list(length=250)
        existing_block = '\n'.join(
            f"[{f['id']}] ({f.get('category')}) {f.get('content')}" for f in existing
        ) or '(none yet)'

        open_checkins = await _open_checkins(db, user_id, limit=40)
        checkins_block = '\n'.join(
            f"[{c['id']}] {c.get('content')}" for c in open_checkins
        ) or '(none yet)'

        existing_patterns = await _active_patterns(db, user_id, limit=40)
        patterns_block = '\n'.join(
            f"[{p['id']}] ({p.get('status')}) {p.get('content')}" for p in existing_patterns
        ) or '(none yet)'

        people = await _known_people(db, user_id, limit=100)
        people_block = ', '.join(people) if people else '(none saved yet)'

        provider, model = resolve_model(None, 'gpt-5.1')
        chat = LlmChat(
            api_key=API_KEY, session_id=f'memory-{user_id}-{_make_id()}',
            system_message=EXTRACTION_SYSTEM,
        ).with_model(provider, model)

        transcript_block = (
            f"\nRECENT CONVERSATION BEFORE THIS EXCHANGE (oldest first, for continuity context — a topic "
            f"like a schedule, amount, or pattern may have been built up across these turns):\n{recent_transcript}\n"
            if recent_transcript else ''
        )
        prompt = (
            f"Studio/mode: {mode or 'chat'}\n\n"
            f"KNOWN PEOPLE (for related_person — use exactly as listed, or null): {people_block}\n\n"
            f"EXISTING MEMORY:\n{existing_block}\n\n"
            f"EXISTING OPEN CHECK-INS:\n{checkins_block}\n\n"
            f"EXISTING ACTIVE PATTERNS:\n{patterns_block}\n"
            f"{transcript_block}\n"
            f"LATEST EXCHANGE (most important — extract primarily from this):\n"
            f"User: {user_text[:3000]}\nAssistant: {(assistant_text or '')[:3000]}\n\n"
            "Output the JSON now."
        )
        raw = await chat.send_message(UserMessage(text=prompt))
        cleaned = (raw or '').strip()
        if cleaned.startswith('```'):
            cleaned = cleaned.strip('`')
            if cleaned.lower().startswith('json'):
                cleaned = cleaned[4:]
        data = json.loads(cleaned)

        now = _now_iso()

        # --- memory ---
        mem = data.get('memory') or {}
        for item in (mem.get('add') or [])[:8]:
            content = (item.get('content') or '').strip()
            if not content:
                continue
            category = item.get('category') if item.get('category') in CATEGORIES else 'other'
            related_person = (item.get('related_person') or '').strip() or None
            if related_person and related_person not in people:
                related_person = None
            await db.memory_facts.insert_one({
                'id': _make_id(), 'user_id': user_id, 'category': category, 'content': content[:600],
                'related_person': related_person,
                'source_mode': mode, 'created_at': now, 'updated_at': now,
            })
        for item in (mem.get('update') or [])[:8]:
            fid = item.get('id')
            content = (item.get('content') or '').strip()
            if not fid or not content:
                continue
            await db.memory_facts.update_one(
                {'id': fid, 'user_id': user_id},
                {'$set': {'content': content[:600], 'updated_at': now}},
            )
        remove_ids = [r for r in (mem.get('remove') or []) if isinstance(r, str)][:8]
        if remove_ids:
            await db.memory_facts.delete_many({'id': {'$in': remove_ids}, 'user_id': user_id})

        # --- checkins ---
        chk = data.get('checkins') or {}
        for item in (chk.get('add') or [])[:3]:
            content = (item.get('content') or '').strip()
            if not content:
                continue
            await db.checkins.insert_one({
                'id': _make_id(), 'user_id': user_id, 'content': content[:400], 'status': 'open',
                'source_mode': mode, 'created_at': now, 'updated_at': now,
            })
        resolve_ids = [r for r in (chk.get('resolve') or []) if isinstance(r, str)][:6]
        if resolve_ids:
            await db.checkins.update_many(
                {'id': {'$in': resolve_ids}, 'user_id': user_id},
                {'$set': {'status': 'done', 'updated_at': now}},
            )

        # --- patterns ---
        pat = data.get('patterns') or {}
        for item in (pat.get('add') or [])[:2]:
            content = (item.get('content') or '').strip()
            if not content:
                continue
            category = item.get('category') if item.get('category') in PATTERN_CATEGORIES else 'thought_pattern'
            related_person = (item.get('related_person') or '').strip() or None
            if related_person and related_person not in people:
                related_person = None
            await db.patterns.insert_one({
                'id': _make_id(), 'user_id': user_id, 'category': category, 'content': content[:500],
                'related_person': related_person, 'status': 'active', 'evidence_count': 1,
                'source_mode': mode, 'first_observed': now, 'last_observed': now,
                'created_at': now, 'updated_at': now,
            })
        reinforce_ids = [r for r in (pat.get('reinforce') or []) if isinstance(r, str)][:6]
        if reinforce_ids:
            await db.patterns.update_many(
                {'id': {'$in': reinforce_ids}, 'user_id': user_id},
                {'$set': {'last_observed': now, 'updated_at': now}, '$inc': {'evidence_count': 1}},
            )
        improving_ids = [r for r in (pat.get('improving') or []) if isinstance(r, str)][:6]
        if improving_ids:
            await db.patterns.update_many(
                {'id': {'$in': improving_ids}, 'user_id': user_id},
                {'$set': {'status': 'improving', 'last_observed': now, 'updated_at': now}},
            )
    except Exception:
        logger.exception('memory: extraction/merge failed')


def build_router(get_current_user, db):
    router = APIRouter()
    col = db.memory_facts
    checkins_col = db.checkins
    patterns_col = db.patterns

    @router.get('/api/memory')
    async def list_memory(user=Depends(get_current_user)):
        facts = await col.find({'user_id': user['id']}, {'_id': 0}).sort('updated_at', -1).to_list(length=500)
        return {'facts': facts, 'count': len(facts)}

    class UpdateFactReq(BaseModel):
        content: str

    @router.patch('/api/memory/{fact_id}')
    async def update_fact(fact_id: str, body: UpdateFactReq, user=Depends(get_current_user)):
        content = (body.content or '').strip()
        if not content:
            raise HTTPException(400, 'Content cannot be empty')
        res = await col.update_one(
            {'id': fact_id, 'user_id': user['id']},
            {'$set': {'content': content[:600], 'updated_at': _now_iso()}},
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Memory not found')
        return {'ok': True}

    @router.delete('/api/memory/{fact_id}')
    async def delete_fact(fact_id: str, user=Depends(get_current_user)):
        await col.delete_one({'id': fact_id, 'user_id': user['id']})
        return {'ok': True}

    @router.delete('/api/memory')
    async def clear_memory(user=Depends(get_current_user)):
        await col.delete_many({'user_id': user['id']})
        return {'ok': True}

    class AddFactReq(BaseModel):
        category: Optional[str] = 'other'
        content: str

    @router.post('/api/memory')
    async def add_fact(body: AddFactReq, user=Depends(get_current_user)):
        content = (body.content or '').strip()
        if not content:
            raise HTTPException(400, 'Content cannot be empty')
        now = _now_iso()
        doc = {
            'id': _make_id(), 'user_id': user['id'],
            'category': body.category if body.category in CATEGORIES else 'other',
            'content': content[:600], 'related_person': None, 'source_mode': 'manual',
            'created_at': now, 'updated_at': now,
        }
        await col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    # -------- Check-ins (follow-ups) --------
    @router.get('/api/checkins')
    async def list_checkins(user=Depends(get_current_user)):
        items = await checkins_col.find(
            {'user_id': user['id']}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=300)
        return {'checkins': items, 'open_count': len([c for c in items if c.get('status') == 'open'])}

    class CheckinStatusReq(BaseModel):
        status: str  # 'open' | 'done' | 'dismissed'

    @router.patch('/api/checkins/{checkin_id}')
    async def update_checkin(checkin_id: str, body: CheckinStatusReq, user=Depends(get_current_user)):
        if body.status not in ('open', 'done', 'dismissed'):
            raise HTTPException(400, 'Invalid status')
        res = await checkins_col.update_one(
            {'id': checkin_id, 'user_id': user['id']},
            {'$set': {'status': body.status, 'updated_at': _now_iso()}},
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Check-in not found')
        return {'ok': True}

    @router.delete('/api/checkins/{checkin_id}')
    async def delete_checkin(checkin_id: str, user=Depends(get_current_user)):
        await checkins_col.delete_one({'id': checkin_id, 'user_id': user['id']})
        return {'ok': True}

    class AddCheckinReq(BaseModel):
        content: str

    @router.post('/api/checkins')
    async def add_checkin(body: AddCheckinReq, user=Depends(get_current_user)):
        content = (body.content or '').strip()
        if not content:
            raise HTTPException(400, 'Content cannot be empty')
        now = _now_iso()
        doc = {
            'id': _make_id(), 'user_id': user['id'], 'content': content[:400], 'status': 'open',
            'source_mode': 'manual', 'created_at': now, 'updated_at': now,
        }
        await checkins_col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    # -------- Patterns (recurring thought/emotional/decision/relational) --------
    @router.get('/api/patterns')
    async def list_patterns(user=Depends(get_current_user)):
        items = await patterns_col.find(
            {'user_id': user['id']}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=300)
        return {
            'patterns': items,
            'active_count': len([p for p in items if p.get('status') == 'active']),
            'improving_count': len([p for p in items if p.get('status') == 'improving']),
        }

    class PatternStatusReq(BaseModel):
        status: str  # 'active' | 'improving' | 'archived'

    @router.patch('/api/patterns/{pattern_id}')
    async def update_pattern(pattern_id: str, body: PatternStatusReq, user=Depends(get_current_user)):
        if body.status not in PATTERN_STATUSES:
            raise HTTPException(400, 'Invalid status')
        res = await patterns_col.update_one(
            {'id': pattern_id, 'user_id': user['id']},
            {'$set': {'status': body.status, 'updated_at': _now_iso()}},
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Pattern not found')
        return {'ok': True}

    @router.delete('/api/patterns/{pattern_id}')
    async def delete_pattern(pattern_id: str, user=Depends(get_current_user)):
        await patterns_col.delete_one({'id': pattern_id, 'user_id': user['id']})
        return {'ok': True}

    return router
