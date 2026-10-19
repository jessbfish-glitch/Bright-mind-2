"""
Memory Service — a persistent, cross-studio "Memory Profile" per user.

Every conversation across EVERY studio (Chat, Analyze, Tarot, Self
Improvement, Songwriting, Journal, etc.) feeds this. After each assistant
reply, a background task extracts durable facts/preferences/context about
the user from that exchange and merges them into their Memory Profile. Any
new conversation (any studio) gets a compact digest of this profile injected
into its system prompt, so the AI already "knows" the user and never has to
re-ask things it's already been told — intentionally intimate and personal,
per explicit user request. Fully visible + editable from Settings -> Memory.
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


CATEGORIES = ['identity', 'relationships', 'preferences', 'work', 'health', 'goals', 'history', 'other']

CATEGORY_LABEL = {
    'identity': 'Identity & Basics',
    'relationships': 'People & Relationships',
    'preferences': 'Preferences & Style',
    'work': 'Work & Routine',
    'health': 'Health & Wellbeing',
    'goals': 'Goals & Growth',
    'history': 'Life History',
    'other': 'Other',
}

EXTRACTION_SYSTEM = (
    "You maintain a single user's long-term MEMORY PROFILE across every conversation they have in this "
    "app, across every feature/studio (chat, journal, tarot, self-improvement, songwriting, analyze, "
    "etc.). Your job: read the latest exchange (and the EXISTING memory already recorded), then output "
    "ONLY the changes needed — new facts to add, existing facts to update (e.g. a changed job, a new "
    "detail about someone they mentioned before), and facts to remove if the user explicitly said "
    "something is no longer true. This memory is meant to be deeply personal and specific — capture real "
    "names, relationships, feelings, routines, preferences, struggles, and context, not generic "
    "summaries. Skip small talk, one-off logistics, or anything not worth remembering long-term.\n\n"
    "Categories: identity (name, age, location, basics), relationships (named people in their life and "
    "who they are to the user), preferences (likes/dislikes/communication style), work (job, routine, "
    "goals at work), health (physical/mental wellbeing mentioned), goals (things they're working toward), "
    "history (past events/background), other.\n\n"
    "Return STRICT JSON only, no markdown fence, no commentary:\n"
    '{"add": [{"category": "...", "content": "one specific, durable fact, 1 sentence, plain language"}], '
    '"update": [{"id": "<existing fact id>", "content": "the corrected/expanded fact"}], '
    '"remove": ["<existing fact id>", "..."]}\n'
    'If nothing is worth remembering from this exchange, return {"add": [], "update": [], "remove": []}. '
    "Never invent facts not actually stated or clearly implied. Max 6 new facts per exchange."
)


async def get_memory_digest(db, user_id: str, max_chars: int = 6000) -> str:
    """Compact digest of everything remembered about this user, formatted
    for direct injection into any studio's system prompt."""
    try:
        facts = await db.memory_facts.find(
            {'user_id': user_id}, {'_id': 0, 'category': 1, 'content': 1},
        ).sort('updated_at', -1).to_list(length=300)
    except Exception:
        logger.exception('memory: digest fetch failed')
        return ''
    if not facts:
        return ''
    by_cat = {}
    for f in facts:
        by_cat.setdefault(f.get('category') or 'other', []).append(f.get('content') or '')
    lines = [
        "### WHAT YOU ALREADY KNOW ABOUT THIS PERSON (remembered from past conversations, across every "
        "part of the app)",
        "Use this naturally, like a close friend who remembers everything. Do NOT re-ask about anything "
        "below. Do NOT recite this list back to them verbatim — weave it in only when relevant to make "
        "your response more personal and specific to them.",
    ]
    for cat in CATEGORIES:
        items = by_cat.get(cat)
        if not items:
            continue
        lines.append(f"\n{CATEGORY_LABEL.get(cat, cat)}:")
        for it in items:
            lines.append(f"- {it}")
    digest = '\n'.join(lines)
    return digest[:max_chars]


async def update_memory_from_exchange(db, user_id: str, user_text: str, assistant_text: str,
                                       mode: Optional[str] = None):
    """Fire-and-forget: calls the LLM to extract new/updated facts from this
    one exchange and merges them into the user's memory_facts collection.
    Never raises — this is additive personalization layered on top of core
    chat, never allowed to break or slow down the actual conversation."""
    if not API_KEY or not (user_text or '').strip():
        return
    try:
        existing = await db.memory_facts.find(
            {'user_id': user_id}, {'_id': 0, 'id': 1, 'category': 1, 'content': 1},
        ).sort('updated_at', -1).to_list(length=250)
        existing_block = '\n'.join(
            f"[{f['id']}] ({f.get('category')}) {f.get('content')}" for f in existing
        ) or '(none yet)'

        provider, model = resolve_model(None, 'gpt-5.1')
        chat = LlmChat(
            api_key=API_KEY, session_id=f'memory-{user_id}-{_make_id()}',
            system_message=EXTRACTION_SYSTEM,
        ).with_model(provider, model)
        prompt = (
            f"Studio/mode: {mode or 'chat'}\n\n"
            f"EXISTING MEMORY:\n{existing_block}\n\n"
            f"LATEST EXCHANGE:\nUser: {user_text[:3000]}\nAssistant: {(assistant_text or '')[:3000]}\n\n"
            "Output the add/update/remove JSON now."
        )
        raw = await chat.send_message(UserMessage(text=prompt))
        cleaned = (raw or '').strip()
        if cleaned.startswith('```'):
            cleaned = cleaned.strip('`')
            if cleaned.lower().startswith('json'):
                cleaned = cleaned[4:]
        data = json.loads(cleaned)

        now = _now_iso()
        for item in (data.get('add') or [])[:6]:
            content = (item.get('content') or '').strip()
            if not content:
                continue
            category = item.get('category') if item.get('category') in CATEGORIES else 'other'
            await db.memory_facts.insert_one({
                'id': _make_id(), 'user_id': user_id, 'category': category, 'content': content[:500],
                'source_mode': mode, 'created_at': now, 'updated_at': now,
            })
        for item in (data.get('update') or [])[:6]:
            fid = item.get('id')
            content = (item.get('content') or '').strip()
            if not fid or not content:
                continue
            await db.memory_facts.update_one(
                {'id': fid, 'user_id': user_id},
                {'$set': {'content': content[:500], 'updated_at': now}},
            )
        remove_ids = [r for r in (data.get('remove') or []) if isinstance(r, str)][:6]
        if remove_ids:
            await db.memory_facts.delete_many({'id': {'$in': remove_ids}, 'user_id': user_id})
    except Exception:
        logger.exception('memory: extraction/merge failed')


def build_router(get_current_user, db):
    router = APIRouter()
    col = db.memory_facts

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
            {'$set': {'content': content[:500], 'updated_at': _now_iso()}},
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
            'content': content[:500], 'source_mode': 'manual',
            'created_at': now, 'updated_at': now,
        }
        await col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    return router
