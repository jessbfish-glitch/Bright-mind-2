"""Local speech-to-text using faster-whisper (free, no API key required).

We lazy-load a small English model on first request and cache it.
For longer recordings we use the small.en model for better accuracy when
available; otherwise fall back to tiny.en for speed.
"""
import asyncio
import logging
import os
import tempfile
from typing import Optional

from faster_whisper import WhisperModel

logger = logging.getLogger('brightmind.stt')

_model: Optional[WhisperModel] = None
_model_size: str = os.environ.get('WHISPER_MODEL', 'tiny.en')


def _get_model() -> WhisperModel:
    global _model
    if _model is None:
        logger.info(f'Loading Whisper model {_model_size!r} (cpu/int8)...')
        _model = WhisperModel(_model_size, device='cpu', compute_type='int8')
        logger.info('Whisper model loaded.')
    return _model


def _transcribe_sync(file_path: str) -> dict:
    model = _get_model()
    segments, info = model.transcribe(
        file_path,
        language='en',
        beam_size=1,
        vad_filter=True,
        vad_parameters={'min_silence_duration_ms': 500},
    )
    text_parts = []
    seg_list = []
    for seg in segments:
        text_parts.append(seg.text)
        seg_list.append({
            'start': round(seg.start, 2),
            'end': round(seg.end, 2),
            'text': seg.text.strip(),
        })
    text = ''.join(text_parts).strip()
    return {
        'text': text,
        'language': info.language,
        'duration': round(info.duration, 2),
        'segments': seg_list,
    }


async def transcribe_audio(file_bytes: bytes, suffix: str = '.wav') -> dict:
    """Transcribe an audio file (any format ffmpeg/av can read).

    Returns: {text, language, duration, segments}
    """
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    try:
        tmp.write(file_bytes)
        tmp.flush()
        tmp.close()
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, _transcribe_sync, tmp.name)
    finally:
        try:
            os.unlink(tmp.name)
        except Exception:
            pass
