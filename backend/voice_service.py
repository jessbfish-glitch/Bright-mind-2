"""Voice Service — text-to-speech for the full-screen hands-free Voice Mode
("Presence Layer") that drives the 3D Liquid Chrome Companion's voice-out.

Uses OpenAI's TTS (`tts-1`) through the emergentintegrations library, via
the Emergent-managed universal key (EMERGENT_LLM_KEY) — no separate
provider account needed. Pairs with the existing `/api/transcribe`
endpoint (Whisper STT, see stt_service.py) for voice-in, so Voice Mode is
real mic-in + real AI voice-out end to end.

  POST /api/voice/speak — { text, voice? } -> audio/mpeg bytes
"""
import logging
import os
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel

from emergentintegrations.llm.openai import OpenAITextToSpeech

logger = logging.getLogger('brightmind.voice')

API_KEY = os.environ.get('EMERGENT_LLM_KEY')

# "sage" — wise, measured — fits the truth-first "light in the dark" growth
# persona better than a default assistant-bright voice.
DEFAULT_VOICE = 'sage'
ALLOWED_VOICES = {'alloy', 'ash', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer'}

# OpenAI TTS hard limit per request — truncate rather than error, so a long
# reply still speaks (just not every last word) instead of failing Voice Mode.
MAX_CHARS = 4096


class SpeakReq(BaseModel):
    text: str
    voice: Optional[str] = None
    speed: Optional[float] = 1.0


def build_router(get_current_user):
    router = APIRouter()

    @router.post('/api/voice/speak')
    async def speak(body: SpeakReq, user=Depends(get_current_user)):
        text = (body.text or '').strip()
        if not text:
            raise HTTPException(400, 'Empty text')
        if not API_KEY:
            raise HTTPException(500, 'Voice is not configured on the server')
        voice = body.voice if body.voice in ALLOWED_VOICES else DEFAULT_VOICE
        speed = body.speed if body.speed and 0.25 <= body.speed <= 4.0 else 1.0
        text = text[:MAX_CHARS]
        try:
            tts = OpenAITextToSpeech(api_key=API_KEY)
            audio_bytes = await tts.generate_speech(
                text=text, model='tts-1', voice=voice, speed=speed,
                response_format='mp3',
            )
        except Exception as e:
            logger.exception('voice speak failed')
            raise HTTPException(500, f'Voice generation error: {e}')
        return Response(content=audio_bytes, media_type='audio/mpeg')

    return router
