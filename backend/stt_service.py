"""Local speech-to-text using faster-whisper (free, multilingual)."""
import asyncio
import logging
import os
import tempfile
from typing import Optional

from faster_whisper import WhisperModel

logger = logging.getLogger('brightmind.stt')

_model: Optional[WhisperModel] = None
_model_size: str = os.environ.get('WHISPER_MODEL', 'tiny')  # 'tiny' multilingual by default


def _get_model() -> WhisperModel:
    """Lazy-load the Whisper model on first transcribe call.

    `_model` is module-level (declared at top of file as Optional[WhisperModel] = None).
    The `global` keyword makes the assignment below mutate that module variable.
    """
    global _model
    if _model is None:
        logger.info(f'Loading Whisper model {_model_size!r} (cpu/int8)...')
        _model = WhisperModel(_model_size, device='cpu', compute_type='int8')
        logger.info('Whisper model loaded.')
    assert _model is not None  # narrow type for the static analyzer
    return _model


def _transcribe_sync(file_path: str, language: Optional[str]) -> dict:
    model = _get_model()
    kwargs = {
        'beam_size': 1,
        'vad_filter': True,
        'vad_parameters': {'min_silence_duration_ms': 500},
    }
    if language and language != 'auto':
        kwargs['language'] = language
    segments, info = model.transcribe(file_path, **kwargs)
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
        'language_probability': round(getattr(info, 'language_probability', 0.0) or 0.0, 3),
        'duration': round(info.duration, 2),
        'segments': seg_list,
    }


async def transcribe_audio(file_bytes: bytes, suffix: str = '.wav',
                            language: Optional[str] = None) -> dict:
    """Transcribe an audio file. Pass language=None or 'auto' to auto-detect."""
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    try:
        tmp.write(file_bytes)
        tmp.flush()
        tmp.close()
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, _transcribe_sync, tmp.name, language)
    finally:
        try:
            os.unlink(tmp.name)
        except Exception:
            pass
