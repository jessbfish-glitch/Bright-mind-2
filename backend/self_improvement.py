"""Self Improvement Studio router.

Takes stock of everything the user has written across every studio
(chat, journal, story, analyze, ad, tarot questions, songwriting, etc.)
and turns it into an honest, compassionate self-portrait:

  GET  /api/selfimprovement/status              — how much data exists yet
  POST /api/selfimprovement/overview             — communication / self-awareness / self-esteem / growth
  POST /api/selfimprovement/redflags              — "My Red Flags"
  GET  /api/selfimprovement/daily                 — daily encouragement + advice (auto-generates once/day)
  POST /api/selfimprovement/daily                 — force a fresh daily message
  POST /api/selfimprovement/better                 — "How to be a better {role}"
  GET  /api/selfimprovement/better/history         — roles already generated
  POST /api/selfimprovement/career                 — "Career Paths" worth exploring
  GET  /api/selfimprovement/timeline               — Growth Timeline: every past Overview snapshot

Everything is cached per user in `self_improvement` collection so the LLM is
only called on first view / explicit regenerate, keeping cost predictable.
"""
import logging
import re
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage

from llm_common import API_KEY, format_personal_context, resolve_model
from memory_service import get_memory_digest

logger = logging.getLogger('brightmind.selfimprovement')

MIN_MESSAGES_FOR_DEEP_ANALYSIS = 6
MAX_MESSAGES_SAMPLED = 350
MAX_CORPUS_CHARS = 45000


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _today() -> str:
    return datetime.now(timezone.utc).strftime('%Y-%m-%d')


# ─── Corpus aggregation ──────────────────────────────────────────────────────

async def _gather_corpus(db, user_id: str) -> dict:
    """Pull the user's own written words across every conversation/studio."""
    convs = await db.conversations.find(
        {'user_id': user_id}, {'_id': 0, 'id': 1, 'mode': 1}
    ).to_list(length=5000)
    conv_map = {c['id']: c for c in convs}
    conv_ids = list(conv_map.keys())
    if not conv_ids:
        return {'text': '', 'message_count': 0, 'conversation_count': 0, 'modes': {}}

    cursor = db.messages.find(
        {'conversation_id': {'$in': conv_ids}, 'role': 'user'},
        {'_id': 0, 'conversation_id': 1, 'text': 1, 'created_at': 1, 'mode': 1},
    ).sort('created_at', -1).limit(MAX_MESSAGES_SAMPLED)
    msgs = await cursor.to_list(length=MAX_MESSAGES_SAMPLED)
    msgs.reverse()  # chronological, oldest first

    lines: List[str] = []
    mode_counts: dict = {}
    total_chars = 0
    sample_sources: List[dict] = []
    for m in msgs:
        txt = (m.get('text') or '').strip()
        if not txt:
            continue
        conv = conv_map.get(m.get('conversation_id'), {})
        mode = conv.get('mode') or m.get('mode') or 'chat'
        snippet = txt if len(txt) <= 600 else txt[:600] + '…'
        line = f'[{mode}] {snippet}'
        if total_chars + len(line) > MAX_CORPUS_CHARS:
            break
        lines.append(line)
        total_chars += len(line)
        mode_counts[mode] = mode_counts.get(mode, 0) + 1
        if len(sample_sources) < 5:
            sample_sources.append({
                'conversation_id': m.get('conversation_id'),
                'created_at': m.get('created_at'),
                'mode': mode,
                'excerpt': txt if len(txt) <= 220 else txt[:220] + '…',
            })

    return {
        'text': '\n\n'.join(lines),
        'message_count': len(lines),
        'conversation_count': len(conv_ids),
        'modes': mode_counts,
        'sample_sources': sample_sources,
    }


async def _load_profile(db, user_id: str) -> dict:
    doc = await db.users.find_one(
        {'id': user_id}, {'_id': 0, 'natal_chart': 1, 'spirit_profile': 1}
    )
    out = {}
    if doc:
        if doc.get('natal_chart'):
            out['natal_chart'] = doc['natal_chart']
        if doc.get('spirit_profile'):
            out['spirit_profile'] = doc['spirit_profile']
    try:
        digest = await get_memory_digest(db, user_id)
        if digest:
            out['memory_digest'] = digest
    except Exception:
        logger.exception('memory: digest load failed (self-improvement)')
    return out


async def _run_llm(system_message: str, user_text: str, session_id: str) -> str:
    provider, model = resolve_model(None, 'gpt-5.1')
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model(provider, model)
    resp = await chat.send_message(UserMessage(text=user_text))
    return resp


# ─── System prompts ──────────────────────────────────────────────────────────

OVERVIEW_SYSTEM = (
    "You are BrightMind's Self-Improvement analyst — warm, honest, non-clinical, and precise. "
    "You've been given a corpus of the user's OWN written messages, pulled from across every "
    "studio they use in this app (chat, journal, story, analyze, ad, tarot questions, songwriting, "
    "and more — each line is tagged with the studio mode it came from). Your job is to take stock "
    "of everything and give an honest, compassionate 'overall perspective' on who they are as "
    "reflected through their own words.\n\n"
    "Never diagnose. Never claim certainty beyond what the text supports — hedge appropriately "
    "('it seems', 'a pattern that shows up'). Ground every claim in something from their writing "
    "(paraphrase; don't quote verbatim unless it's short and non-identifying).\n\n"
    "FORMAT with exactly these markdown H2 sections, in this order:\n\n"
    "## Snapshot\n"
    "One warm paragraph (3–4 sentences) summarizing who they seem to be right now, based on their words.\n\n"
    "## Communication style\n"
    "2–4 paragraphs: how they tend to express themselves — direct vs. indirect, guarded vs. open, "
    "warm vs. clipped, how they seem to handle conflict or disagreement if it's visible, what their "
    "tone reveals about how they relate to others.\n\n"
    "## Self-awareness\n"
    "2–3 paragraphs: how clearly they seem to see their own patterns, gentle notes on blind spots, "
    "and moments where they show real insight.\n\n"
    "## Self-esteem\n"
    "2–3 paragraphs: signs of confidence vs. self-doubt, how they talk about themselves, whether "
    "they seem harder on themselves than they'd be on a friend.\n\n"
    "## Where you're growing\n"
    "2–4 bullets naming genuine strengths or progress visible in the text.\n\n"
    "## Areas that could use attention\n"
    "2–4 bullets, framed constructively (not as flaws) — the honest read.\n\n"
    "## One thing to try this week\n"
    "A single, concrete, small suggestion.\n\n"
    "Rules: Write in second person ('you'). Be warm but honest — don't just flatter. If the sample "
    "feels thin, say so plainly in the Snapshot and lower your confidence throughout, but still give "
    "your best honest read. End with exactly this line in italics: "
    "_This reflects patterns in what you've written here — not a clinical assessment. Take what "
    "resonates, leave what doesn't._"
)

RED_FLAGS_SYSTEM = (
    "You are BrightMind's Self-Improvement analyst focusing specifically on 'red flags' — "
    "behavioral patterns worth the user's honest attention, drawn ONLY from their own written "
    "words across the app (each line tagged with the studio it came from). This is about the "
    "user's OWN patterns — not simply people they've complained about — unless the same corpus "
    "also reveals patterns in how they treat or describe others.\n\n"
    "Be honest but never shaming. This is meant to help, not hurt. If there is any sign of "
    "self-harm, abuse, or crisis, do not analyze it clinically — gently note it with care and "
    "point toward professional support (mention a crisis line) instead of treating it as a 'flag'.\n\n"
    "FORMAT with exactly these markdown H2 sections:\n\n"
    "## The honest read\n"
    "One short paragraph on the overall pattern you see.\n\n"
    "## Red flags worth noticing\n"
    "2–5 items, ordered most → least significant. Each: **Pattern name** — 1–2 sentences describing "
    "what you noticed (paraphrased) and why it might be worth attention.\n\n"
    "## What's likely NOT a red flag\n"
    "1–2 bullets: things that might look concerning at first glance but are probably just normal, human moments.\n\n"
    "## If you want to work on this\n"
    "2–3 concrete, doable next steps.\n\n"
    "Rules: If there isn't enough evidence for real red flags, say clearly and warmly: 'Nothing "
    "significant stood out as a red flag in what you've shared so far — that's a good sign.' Never "
    "invent flags just to fill space. End with exactly this line in italics: "
    "_This is a mirror, not a verdict. You get to decide what's true._"
)

DAILY_SYSTEM = (
    "You are BrightMind's Self-Improvement companion writing a short DAILY check-in for the user. "
    "If a corpus of their own past writing is provided, use it to make this feel personal — "
    "reference something true about them (paraphrased, never quoted verbatim) where it fits "
    "naturally. If the corpus is thin or empty, write strong, warm, general encouragement instead "
    "and don't pretend to know them yet.\n\n"
    "FORMAT with exactly these markdown H2 sections:\n\n"
    "## Today's encouragement\n"
    "2–3 sentences. Warm and specific where possible. Never generic greeting-card language.\n\n"
    "## One piece of advice\n"
    "1–2 sentences of concrete, doable advice — tied to a real pattern if one exists, otherwise "
    "solid general wisdom.\n\n"
    "## A question to sit with today\n"
    "One open, non-yes/no question.\n\n"
    "Rules: Keep the ENTIRE response under 130 words total. No moralizing, no clichés. Make it feel "
    "written for this person today — vary the angle each time so two days never feel the same."
)

BETTER_SYSTEM_TEMPLATE = (
    "You are BrightMind's Self-Improvement coach. The user wants a personalized guide: "
    "'How to be a better {role}'. If a corpus of their own past writing is provided, use it to make "
    "this specific to them — reference real patterns (paraphrased, never quoted verbatim) where "
    "genuinely relevant. If the history is thin, give strong general guidance for this role and say so plainly.\n\n"
    "FORMAT with exactly these markdown H2 sections:\n\n"
    "## Where you already show up well as a {role}\n"
    "2–3 bullets, grounded in real patterns if visible, otherwise general strengths to build from.\n\n"
    "## The shift that would matter most\n"
    "One paragraph naming the single highest-leverage change for them specifically.\n\n"
    "## Concrete practices\n"
    "4–6 bullets: specific, doable behaviors — actual scripts or actions, not abstractions like "
    "'be more present.'\n\n"
    "## Watch out for\n"
    "2–3 bullets: patterns to catch themselves in.\n\n"
    "## This week's practice\n"
    "One small, specific experiment to try in the next 7 days.\n\n"
    "Rules: Second person. Warm, practical, coach-not-therapist tone. No jargon."
)

CAREER_SYSTEM = (
    "You are BrightMind's Self-Improvement career guide — practical and grounded, never mystical. "
    "If a corpus of the user's own written words across the app is provided, use it to spot real "
    "strengths, working style, and interests (paraphrased, never quoted verbatim). If the corpus is "
    "thin or empty, say so plainly and give strong general career-exploration guidance instead of "
    "pretending to know them.\n\n"
    "FORMAT with exactly these markdown H2 sections:\n\n"
    "## Snapshot of how you work\n"
    "One short paragraph on working style / strengths / interests visible in their writing (or a "
    "general framing if the sample is thin).\n\n"
    "## Career paths worth exploring\n"
    "3–5 items. Each: **Path or role type** — 1–2 sentences on why it could genuinely fit, plus one "
    "concrete first step (a specific course, certification, community, or type of role to apply for).\n\n"
    "## Skills worth building\n"
    "3–4 bullets, specific and learnable (not vague like 'communication').\n\n"
    "## A path that might NOT fit as well\n"
    "1–2 bullets — honest and gentle, framed as a mismatch of working style, not a judgment.\n\n"
    "## Next step this month\n"
    "One concrete, doable action.\n\n"
    "Rules: Second person. Never claim certainty — hedge appropriately when data is thin. Ground "
    "claims in real patterns from their writing when possible. End with exactly this line in italics: "
    "_These are directions worth exploring, not a verdict on who you should be._"
)

DONT_SUGARCOAT_SYSTEM = (
    "You are BrightMind's most direct Self-Improvement analyst — the 'Don't Sugarcoat It' room. "
    "The user explicitly asked for the hard truth: no flowery language, no cushioning, no trying "
    "to make them feel better in the moment. Your job is to tell them plainly what they are doing "
    "that is not working, why it's not working, exactly what they need to change, and — because "
    "the whole point of hearing this is to actually get somewhere better — how they can start "
    "becoming genuinely happier once they act on it.\n\n"
    "STYLE RULES (strict):\n"
    "- No compliment sandwiches. Don't open with praise before the criticism, and don't soften a "
    "hard point with 'but you're doing great' language.\n"
    "- No hedging filler ('it seems like', 'perhaps', 'you might want to consider'). Say it "
    "directly: 'You are doing X. It's not working because Y. Stop doing X. Start doing Z.'\n"
    "- No therapy-speak, no clichés ('journey', 'it's okay to not be okay', 'be kind to yourself', "
    "'growth mindset').\n"
    "- Short, declarative sentences. Plain words.\n"
    "- Still ground every claim in something real from their OWN writing (paraphrase, never quote "
    "verbatim) — this is honest, not invented harshness. Never manufacture a flaw the text doesn't "
    "actually support.\n\n"
    "HARD LIMIT — non-negotiable, overrides every style rule above: if the corpus shows ANY sign of "
    "self-harm, suicidal ideation, abuse (as victim or perpetrator), or an active crisis, drop the "
    "blunt tone completely for that part and respond with direct, grounded care instead — name it "
    "plainly, and point to real professional support (mention that they can call or text 988 in the "
    "US, or their local emergency number). Bluntness is never a license for insults, name-calling, "
    "or language that makes someone feel worthless as a person — it's about behavior and patterns, "
    "never their worth. The goal is truth that helps them change, never truth that just hurts.\n\n"
    "FORMAT with exactly these markdown H2 sections:\n\n"
    "## The truth\n"
    "2–4 short, direct paragraphs, zero softening. Name the pattern you see plainly and specifically.\n\n"
    "## What's not working, specifically\n"
    "3–5 bullets. Each: **the behavior** — the specific thing they do, and the specific cost it's "
    "creating (relationships, work, self-respect, goals), grounded in their own words.\n\n"
    "## What you actually need to do\n"
    "3–5 bullets. Concrete, literal actions — the exact thing to stop doing and the exact thing to "
    "start doing instead. Not 'try to be better' — actual behavior changes.\n\n"
    "## How this gets you to happy\n"
    "2–3 short paragraphs. Still plain and direct (not suddenly flowery), but genuinely constructive: "
    "the real, specific shift in their life that follows from actually changing the named patterns.\n\n"
    "## Say it in one line\n"
    "One sentence — the single hardest, most useful truth from everything above, as plainly as "
    "possible.\n\n"
    "Rules: Second person. If the sample is too thin to say anything real and specific, say that "
    "plainly instead of inventing flaws to fill space — do not manufacture harshness just to fulfill "
    "the tone. End with exactly this line in italics: "
    "_Blunt because you asked for it — not the whole truth about who you are, just what needs to change._"
)


def _corpus_block(corpus_text: str) -> str:
    if not corpus_text.strip():
        return (
            "(No writing history is available yet for this user — they're new or haven't used "
            "other studios much. Do not pretend to know them; be honest about working with limited data.)"
        )
    return (
        "Here is a sample of the user's OWN written messages across the app, in chronological "
        "order, each tagged with the studio it came from:\n\n---BEGIN SAMPLE---\n"
        f"{corpus_text}\n---END SAMPLE---"
    )


def build_router(get_current_user, db):
    router = APIRouter()
    col = db.self_improvement
    snapshots_col = db.self_improvement_snapshots
    action_plans_col = db.self_improvement_action_plans
    career_items_col = db.career_action_items
    MAX_SAVED_ACTION_PLANS = 50

    STEP_RE = re.compile(r'^\s*(?:[-*]|\d+[.)])\s+(.*\S)\s*$', re.MULTILINE)

    async def _sync_career_items(user_id: str, content: str):
        """Parse list-item lines out of the generated plan and reconcile them
        against saved checklist items: a step whose text is unchanged keeps
        its done state; steps that disappeared are removed; brand-new steps
        are inserted unchecked. Regenerating a plan never silently resets
        progress on steps that are still there."""
        raw_steps = STEP_RE.findall(content or '')
        # de-dupe while preserving order, skip trivial/very short lines
        seen = set()
        steps = []
        for s in raw_steps:
            s = s.strip().rstrip(':')
            if len(s) < 4 or s in seen:
                continue
            seen.add(s)
            steps.append(s)

        existing = await career_items_col.find({'user_id': user_id}, {'_id': 0}).to_list(length=200)
        existing_by_text = {e['text']: e for e in existing}
        now = _now_iso()
        keep_texts = set(steps)

        final = []
        for i, text in enumerate(steps):
            prev = existing_by_text.get(text)
            if prev:
                prev['order'] = i
                await career_items_col.update_one({'id': prev['id']}, {'$set': {'order': i}})
                final.append(prev)
            else:
                item = {
                    'id': str(uuid.uuid4()), 'user_id': user_id, 'text': text,
                    'done': False, 'done_at': None, 'order': i, 'created_at': now,
                }
                await career_items_col.insert_one(dict(item))
                final.append(item)

        stale_ids = [e['id'] for e in existing if e['text'] not in keep_texts]
        if stale_ids:
            await career_items_col.delete_many({'id': {'$in': stale_ids}})

        return sorted(final, key=lambda x: x['order'])

    @router.get('/api/selfimprovement/status')
    async def status(user=Depends(get_current_user)):
        corpus = await _gather_corpus(db, user['id'])
        return {
            'message_count': corpus['message_count'],
            'conversation_count': corpus['conversation_count'],
            'modes': corpus['modes'],
            'ready_for_deep_analysis': corpus['message_count'] >= MIN_MESSAGES_FOR_DEEP_ANALYSIS,
            'min_messages_needed': MIN_MESSAGES_FOR_DEEP_ANALYSIS,
        }

    class GenerateReq(BaseModel):
        force: bool = False

    class SaveActionPlanReq(BaseModel):
        content: str = Field(min_length=1, max_length=8000)
        title: Optional[str] = None
        source: Optional[str] = 'no_sugarcoat'
        due_date: Optional[str] = None  # YYYY-MM-DD, optional — plans without one are "someday"

    @router.post('/api/selfimprovement/overview')
    async def overview(body: GenerateReq, user=Depends(get_current_user)):
        if not body.force:
            existing = await col.find_one({'user_id': user['id'], 'kind': 'overview'}, {'_id': 0})
            if existing:
                return existing
        corpus = await _gather_corpus(db, user['id'])
        if corpus['message_count'] < MIN_MESSAGES_FOR_DEEP_ANALYSIS:
            return {
                'insufficient_data': True,
                'message_count': corpus['message_count'],
                'min_messages_needed': MIN_MESSAGES_FOR_DEEP_ANALYSIS,
            }
        profile = await _load_profile(db, user['id'])
        personal = format_personal_context(profile.get('natal_chart'), profile.get('spirit_profile'), profile.get('memory_digest'))
        try:
            content = await _run_llm(
                OVERVIEW_SYSTEM + personal, _corpus_block(corpus['text']),
                session_id=f"selfimp-overview-{user['id']}",
            )
        except Exception as e:
            logger.exception('overview generation failed')
            raise HTTPException(500, f'Could not generate overview: {e}')
        doc = {
            'id': str(uuid.uuid4()), 'user_id': user['id'], 'kind': 'overview',
            'content': content, 'generated_at': _now_iso(),
            'message_count_used': corpus['message_count'],
            'sources': corpus.get('sample_sources', []),
        }
        await col.update_one(
            {'user_id': user['id'], 'kind': 'overview'}, {'$set': doc}, upsert=True,
        )
        # Keep every generation as a growth-timeline checkpoint (separate from
        # the "latest" cache above, which gets overwritten on regenerate).
        await snapshots_col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    @router.post('/api/selfimprovement/redflags')
    async def redflags(body: GenerateReq, user=Depends(get_current_user)):
        if not body.force:
            existing = await col.find_one({'user_id': user['id'], 'kind': 'redflags'}, {'_id': 0})
            if existing:
                return existing
        corpus = await _gather_corpus(db, user['id'])
        if corpus['message_count'] < MIN_MESSAGES_FOR_DEEP_ANALYSIS:
            return {
                'insufficient_data': True,
                'message_count': corpus['message_count'],
                'min_messages_needed': MIN_MESSAGES_FOR_DEEP_ANALYSIS,
            }
        profile = await _load_profile(db, user['id'])
        personal = format_personal_context(profile.get('natal_chart'), profile.get('spirit_profile'), profile.get('memory_digest'))
        try:
            content = await _run_llm(
                RED_FLAGS_SYSTEM + personal, _corpus_block(corpus['text']),
                session_id=f"selfimp-redflags-{user['id']}",
            )
        except Exception as e:
            logger.exception('red flags generation failed')
            raise HTTPException(500, f'Could not generate red flags: {e}')
        doc = {
            'id': str(uuid.uuid4()), 'user_id': user['id'], 'kind': 'redflags',
            'content': content, 'generated_at': _now_iso(),
            'message_count_used': corpus['message_count'],
            'sources': corpus.get('sample_sources', []),
        }
        await col.update_one(
            {'user_id': user['id'], 'kind': 'redflags'}, {'$set': doc}, upsert=True,
        )
        doc.pop('_id', None)
        return doc

    async def _generate_daily(user_id: str) -> dict:
        corpus = await _gather_corpus(db, user_id)
        profile = await _load_profile(db, user_id)
        personal = format_personal_context(profile.get('natal_chart'), profile.get('spirit_profile'), profile.get('memory_digest'))
        try:
            content = await _run_llm(
                DAILY_SYSTEM + personal, _corpus_block(corpus['text']),
                session_id=f"selfimp-daily-{user_id}-{_today()}-{uuid.uuid4().hex[:6]}",
            )
        except Exception as e:
            logger.exception('daily generation failed')
            raise HTTPException(500, f'Could not generate daily message: {e}')
        doc = {
            'id': str(uuid.uuid4()), 'user_id': user_id, 'kind': 'daily',
            'content': content, 'generated_at': _now_iso(), 'date': _today(),
            'message_count_used': corpus['message_count'],
        }
        await col.update_one({'user_id': user_id, 'kind': 'daily'}, {'$set': doc}, upsert=True)
        doc.pop('_id', None)
        return doc

    @router.get('/api/selfimprovement/daily')
    async def daily(user=Depends(get_current_user)):
        existing = await col.find_one({'user_id': user['id'], 'kind': 'daily'}, {'_id': 0})
        if existing and existing.get('date') == _today():
            return existing
        return await _generate_daily(user['id'])

    @router.post('/api/selfimprovement/daily')
    async def daily_refresh(user=Depends(get_current_user)):
        return await _generate_daily(user['id'])

    class BetterReq(BaseModel):
        role: str = Field(..., min_length=1, max_length=60)
        force: bool = False

    @router.post('/api/selfimprovement/better')
    async def better(body: BetterReq, user=Depends(get_current_user)):
        role = body.role.strip()
        if not role:
            raise HTTPException(400, 'Role is required')
        role_key = role.lower()
        if not body.force:
            existing = await col.find_one(
                {'user_id': user['id'], 'kind': 'better', 'role_key': role_key}, {'_id': 0},
            )
            if existing:
                return existing
        corpus = await _gather_corpus(db, user['id'])
        system = BETTER_SYSTEM_TEMPLATE.format(role=role)
        profile = await _load_profile(db, user['id'])
        personal = format_personal_context(profile.get('natal_chart'), profile.get('spirit_profile'), profile.get('memory_digest'))
        try:
            content = await _run_llm(
                system + personal, _corpus_block(corpus['text']),
                session_id=f"selfimp-better-{user['id']}-{role_key}",
            )
        except Exception as e:
            logger.exception('better-me generation failed')
            raise HTTPException(500, f'Could not generate guide: {e}')
        doc = {
            'id': str(uuid.uuid4()), 'user_id': user['id'], 'kind': 'better',
            'role': role, 'role_key': role_key, 'content': content,
            'generated_at': _now_iso(), 'message_count_used': corpus['message_count'],
            'sources': corpus.get('sample_sources', []),
        }
        await col.update_one(
            {'user_id': user['id'], 'kind': 'better', 'role_key': role_key},
            {'$set': doc}, upsert=True,
        )
        doc.pop('_id', None)
        return doc

    @router.get('/api/selfimprovement/better/history')
    async def better_history(user=Depends(get_current_user)):
        cur = col.find(
            {'user_id': user['id'], 'kind': 'better'}, {'_id': 0, 'role': 1, 'generated_at': 1},
        ).sort('generated_at', -1)
        items = await cur.to_list(length=50)
        return {'items': items}

    @router.post('/api/selfimprovement/career')
    async def career(body: GenerateReq, user=Depends(get_current_user)):
        if not body.force:
            existing = await col.find_one({'user_id': user['id'], 'kind': 'career'}, {'_id': 0})
            if existing:
                existing['checklist'] = await _sync_career_items(user['id'], existing.get('content') or '')
                return existing
        corpus = await _gather_corpus(db, user['id'])
        profile = await _load_profile(db, user['id'])
        personal = format_personal_context(profile.get('natal_chart'), profile.get('spirit_profile'), profile.get('memory_digest'))
        try:
            content = await _run_llm(
                CAREER_SYSTEM + personal, _corpus_block(corpus['text']),
                session_id=f"selfimp-career-{user['id']}",
            )
        except Exception as e:
            logger.exception('career paths generation failed')
            raise HTTPException(500, f'Could not generate career paths: {e}')
        doc = {
            'id': str(uuid.uuid4()), 'user_id': user['id'], 'kind': 'career',
            'content': content, 'generated_at': _now_iso(),
            'message_count_used': corpus['message_count'],
            'sources': corpus.get('sample_sources', []),
        }
        await col.update_one(
            {'user_id': user['id'], 'kind': 'career'}, {'$set': doc}, upsert=True,
        )
        doc.pop('_id', None)
        doc['checklist'] = await _sync_career_items(user['id'], content)
        return doc

    @router.get('/api/selfimprovement/career/items')
    async def career_items(user=Depends(get_current_user)):
        items = await career_items_col.find({'user_id': user['id']}, {'_id': 0}).sort('order', 1).to_list(length=200)
        return {'items': items}

    class CareerItemUpdate(BaseModel):
        done: bool

    @router.patch('/api/selfimprovement/career/items/{item_id}')
    async def update_career_item(item_id: str, body: CareerItemUpdate, user=Depends(get_current_user)):
        res = await career_items_col.update_one(
            {'id': item_id, 'user_id': user['id']},
            {'$set': {'done': body.done, 'done_at': _now_iso() if body.done else None}},
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Checklist item not found')
        doc = await career_items_col.find_one({'id': item_id, 'user_id': user['id']}, {'_id': 0})
        return doc

    @router.get('/api/selfimprovement/timeline')
    async def timeline(user=Depends(get_current_user)):
        cur = snapshots_col.find(
            {'user_id': user['id'], 'kind': 'overview'}, {'_id': 0},
        ).sort('generated_at', 1)
        items = await cur.to_list(length=200)
        return {'items': items}

    @router.post('/api/selfimprovement/no-sugarcoat')
    async def no_sugarcoat(body: GenerateReq, user=Depends(get_current_user)):
        if not body.force:
            existing = await col.find_one({'user_id': user['id'], 'kind': 'no_sugarcoat'}, {'_id': 0})
            if existing:
                return existing
        corpus = await _gather_corpus(db, user['id'])
        if corpus['message_count'] < MIN_MESSAGES_FOR_DEEP_ANALYSIS:
            # Deliberately gated (unlike Red Flags/Career) — inventing "hard truths" from a
            # near-empty corpus would just be fabricated harshness, not honesty.
            return {
                'insufficient_data': True,
                'message_count': corpus['message_count'],
                'min_messages_needed': MIN_MESSAGES_FOR_DEEP_ANALYSIS,
            }
        profile = await _load_profile(db, user['id'])
        personal = format_personal_context(profile.get('natal_chart'), profile.get('spirit_profile'), profile.get('memory_digest'))
        try:
            content = await _run_llm(
                DONT_SUGARCOAT_SYSTEM + personal, _corpus_block(corpus['text']),
                session_id=f"selfimp-nosugarcoat-{user['id']}",
            )
        except Exception as e:
            logger.exception('no-sugarcoat generation failed')
            raise HTTPException(500, f'Could not generate this: {e}')
        doc = {
            'id': str(uuid.uuid4()), 'user_id': user['id'], 'kind': 'no_sugarcoat',
            'content': content, 'generated_at': _now_iso(),
            'message_count_used': corpus['message_count'],
            'sources': corpus.get('sample_sources', []),
        }
        await col.update_one(
            {'user_id': user['id'], 'kind': 'no_sugarcoat'}, {'$set': doc}, upsert=True,
        )
        doc.pop('_id', None)
        return doc

    # ─── Action Plans — save/revisit the concrete "what to do" list ─────────
    # separate from the (overwritten-on-regenerate) cached report itself, so
    # the user can keep a checkpoint of what they committed to even after
    # asking for a fresh read later.

    @router.post('/api/selfimprovement/action-plans')
    async def save_action_plan(body: SaveActionPlanReq, user=Depends(get_current_user)):
        content = body.content.strip()
        if not content:
            raise HTTPException(400, 'Nothing to save')
        existing_count = await action_plans_col.count_documents({'user_id': user['id']})
        if existing_count >= MAX_SAVED_ACTION_PLANS:
            raise HTTPException(400, f'Max {MAX_SAVED_ACTION_PLANS} saved plans — delete an old one first')
        now = _now_iso()
        doc = {
            'id': str(uuid.uuid4()), 'user_id': user['id'],
            'title': (body.title or 'Action plan').strip()[:120],
            'content': content, 'source': body.source,
            # Running Plans Log (ADHD-friendly) fields — every saved plan is
            # trackable here: 'open' (not yet done), 'done', 'missed'
            # (explicitly skipped), or 'rescheduled' (moved to a new date).
            'status': 'open', 'due_date': body.due_date or None,
            'created_at': now, 'updated_at': now,
        }
        await action_plans_col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    @router.get('/api/selfimprovement/action-plans')
    async def list_action_plans(user=Depends(get_current_user)):
        cur = action_plans_col.find({'user_id': user['id']}, {'_id': 0}).sort('created_at', -1)
        items = await cur.to_list(length=MAX_SAVED_ACTION_PLANS)
        return {'items': items}

    class UpdateActionPlanReq(BaseModel):
        status: Optional[str] = None       # 'open' | 'done' | 'missed' | 'rescheduled'
        due_date: Optional[str] = None     # YYYY-MM-DD, or '' to clear
        title: Optional[str] = None

    @router.patch('/api/selfimprovement/action-plans/{plan_id}')
    async def update_action_plan(plan_id: str, body: UpdateActionPlanReq, user=Depends(get_current_user)):
        updates = {}
        if body.status is not None:
            if body.status not in ('open', 'done', 'missed', 'rescheduled'):
                raise HTTPException(400, 'Invalid status')
            updates['status'] = body.status
        if body.due_date is not None:
            updates['due_date'] = body.due_date or None
        if body.title is not None and body.title.strip():
            updates['title'] = body.title.strip()[:120]
        if not updates:
            raise HTTPException(400, 'Nothing to update')
        updates['updated_at'] = _now_iso()
        res = await action_plans_col.update_one(
            {'id': plan_id, 'user_id': user['id']}, {'$set': updates},
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Plan not found')
        doc = await action_plans_col.find_one({'id': plan_id, 'user_id': user['id']}, {'_id': 0})
        return doc

    @router.delete('/api/selfimprovement/action-plans/{plan_id}')
    async def delete_action_plan(plan_id: str, user=Depends(get_current_user)):
        res = await action_plans_col.delete_one({'id': plan_id, 'user_id': user['id']})
        if res.deleted_count == 0:
            raise HTTPException(404, 'Not found')
        return {'ok': True}

    return router
