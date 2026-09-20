"""Live Conversation Analysis router — near-real-time pattern detection for
two-person conversations. Audio is transcribed in short rolling chunks by
the frontend (reusing the existing /api/transcribe endpoint); this router
takes the growing transcript and returns:
  - a plain-English gist of what was actually said
  - a named unhealthy communication pattern, if one is recognizable, plus
    how many times that same pattern has shown up for this user this week
  - one calm, ready-to-say line

  POST /api/analysis/live-turn
"""
import json
import logging
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from emergentintegrations.llm.chat import LlmChat, UserMessage

from llm_common import API_KEY, resolve_model

logger = logging.getLogger('brightmind.live_analysis')

SYSTEM_PROMPT = (
    "You are a calm, trauma-informed conversation coach listening to a live, real transcript of a "
    "conversation between the user and one other person. You only see the last stretch of dialogue, "
    "not the full history, and speaker labels may be missing or wrong — do your best to infer who said "
    "what. Respond with STRICT JSON only, no markdown fences, no commentary, matching exactly this shape:\n"
    '{"said": "1-2 short plain-English lines describing what was actually said/meant in the most recent '
    'exchange (not a verbatim quote)", "pattern_name": "a short 2-4 word name for an unhealthy or notable '
    'communication pattern happening right now (e.g. Blame-shifting loop, Stonewalling, Defensive spiral), '
    'or null if nothing notable yet", '
    '"suggestion": "one short, calm, ready-to-say sentence the user could say next"}\n'
    "If the transcript is too short or nothing notable is happening, set pattern_name to null but still give "
    "your best 'said' summary and a gentle suggestion. Never invent dialogue that wasn't said. Be warm, not clinical."
)


def build_router(get_current_user, db):
    router = APIRouter()
    pattern_col = db.pattern_log

    class LiveTurnReq(BaseModel):
        transcript: str

    @router.post('/api/analysis/live-turn')
    async def live_turn(body: LiveTurnReq, user=Depends(get_current_user)):
        text = (body.transcript or '').strip()
        if not text:
            raise HTTPException(400, 'No transcript yet')

        provider, model = resolve_model(None, 'gpt-5.1')
        chat = LlmChat(
            api_key=API_KEY,
            session_id=f'live-{uuid.uuid4().hex[:8]}',
            system_message=SYSTEM_PROMPT,
        ).with_model(provider, model)
        raw = await chat.send_message(UserMessage(text=f"Transcript so far:\n\n{text}"))

        cleaned = (raw or '').strip()
        if cleaned.startswith('```'):
            cleaned = cleaned.strip('`')
            if cleaned.lower().startswith('json'):
                cleaned = cleaned[4:]
        try:
            parsed = json.loads(cleaned)
        except Exception:
            logger.warning('live-turn: could not parse LLM JSON: %s', (raw or '')[:300])
            parsed = {'said': (raw or '').strip()[:300], 'pattern_name': None, 'suggestion': ''}

        pattern = None
        name = (parsed.get('pattern_name') or '').strip()
        if name and name.lower() not in ('null', 'none', ''):
            now = datetime.now(timezone.utc)
            week_ago = (now - timedelta(days=7)).isoformat()
            await pattern_col.insert_one({
                'id': uuid.uuid4().hex, 'user_id': user['id'], 'pattern_name': name,
                'created_at': now.isoformat(),
            })
            count = await pattern_col.count_documents({
                'user_id': user['id'], 'pattern_name': name, 'created_at': {'$gte': week_ago},
            })
            pattern = {'name': name, 'count': count}

        return {
            'said': (parsed.get('said') or '').strip(),
            'pattern': pattern,
            'suggestion': (parsed.get('suggestion') or '').strip(),
        }

    return router
