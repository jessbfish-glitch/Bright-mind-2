"""Speech-to-text via OpenAI's hosted Whisper API (whisper-1), through the
emergentintegrations library. Runs off-pod (no local ML model), so it is
safe on Emergent's constrained deployment pods (250m CPU / 1Gi memory).

Uses EMERGENT_LLM_KEY by default (works transparently with OpenAI keys too —
the integration auto-detects 'sk-emergent-' keys vs raw OpenAI keys).
"""
import io
import logging
import os
from typing import Optional

from emergentintegrations.llm.openai import OpenAISpeechToText

logger = logging.getLogger('brightmind.stt')

API_KEY = os.environ.get('EMERGENT_LLM_KEY')


async def transcribe_audio(file_bytes: bytes, suffix: str = '.wav',
                            language: Optional[str] = None) -> dict:
    """Transcribe an audio file via OpenAI whisper-1.

    Pass language=None or 'auto' to auto-detect. Returns a dict shaped the
    same way the app has always expected:
        {text, language, language_probability, duration, segments}
    """
    if not API_KEY:
        raise RuntimeError('EMERGENT_LLM_KEY is not configured on the server')

    stt = OpenAISpeechToText(api_key=API_KEY)

    kwargs = {
        'model': 'whisper-1',
        'response_format': 'verbose_json',
        'timestamp_granularities': ['segment'],
    }
    if language and language != 'auto':
        kwargs['language'] = language

    # In-memory file-like object — no temp file needed. The SDK only needs
    # a readable object with a `.name` attribute for content-type sniffing.
    audio_file = io.BytesIO(file_bytes)
    audio_file.name = f'audio{suffix}'

    response = await stt.transcribe(file=audio_file, **kwargs)

    text = (getattr(response, 'text', None) or '').strip()
    seg_list = []
    for seg in (getattr(response, 'segments', None) or []):
        # segments may be dict-like or attribute objects depending on SDK version
        start = seg.get('start') if isinstance(seg, dict) else getattr(seg, 'start', None)
        end = seg.get('end') if isinstance(seg, dict) else getattr(seg, 'end', None)
        seg_text = seg.get('text') if isinstance(seg, dict) else getattr(seg, 'text', '')
        seg_list.append({
            'start': round(start, 2) if start is not None else None,
            'end': round(end, 2) if end is not None else None,
            'text': (seg_text or '').strip(),
        })

    duration = getattr(response, 'duration', None) or 0.0
    detected_language = getattr(response, 'language', None) or (language if language and language != 'auto' else '')

    return {
        'text': text,
        'language': detected_language,
        'language_probability': 1.0 if detected_language else 0.0,
        'duration': round(float(duration), 2) if duration else 0.0,
        'segments': seg_list,
    }
