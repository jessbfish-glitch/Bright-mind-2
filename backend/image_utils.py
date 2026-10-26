"""Image compression helper — cost fix #3.

Every photo a user uploads (chat/vision, journal, story, analyze
screenshots, documents room, Getting-to-Know-You entries, etc.) used to be
sent to the vision model completely untouched: phone photos are routinely
3000-4000px and several MB, but vision models process images at a fixed
internal resolution ceiling anyway — anything larger than that just costs
more tokens for zero analysis benefit.

This module resizes (if needed) and re-encodes every upload to a sane
ceiling before it ever reaches an LLM or gets stored as a chat attachment.
Analysis quality is unaffected (the model sees the same content, just not
redundant pixels); vision token cost drops significantly.
"""
import io
import logging

from PIL import Image, ImageOps

logger = logging.getLogger('brightmind.image_utils')

# OpenAI/Gemini vision pipelines don't gain analysis quality past ~1568px on
# the long edge — they internally tile/downscale well before that. This is
# the "sweet spot" that keeps full detail while stripping pointless pixels.
MAX_DIMENSION = 1568
JPEG_QUALITY = 82


def compress_image_bytes(raw: bytes, content_type: str = 'image/png',
                          max_dim: int = MAX_DIMENSION, quality: int = JPEG_QUALITY) -> tuple:
    """Resize (if over max_dim) and re-encode as JPEG.

    Returns (bytes_to_use, mime_type_to_use). Never raises — if Pillow can't
    decode the upload for any reason, the original bytes/mime are returned
    unchanged so an upload never hard-fails because of this optimization.
    """
    if not raw:
        return raw, content_type
    try:
        img = Image.open(io.BytesIO(raw))
        img = ImageOps.exif_transpose(img)  # respect phone camera orientation
        if img.mode not in ('RGB', 'L'):
            img = img.convert('RGB')
        w, h = img.size
        longest = max(w, h)
        if longest > max_dim:
            scale = max_dim / float(longest)
            img = img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
        out = io.BytesIO()
        img.save(out, format='JPEG', quality=quality, optimize=True)
        compressed = out.getvalue()
        if len(compressed) < len(raw):
            return compressed, 'image/jpeg'
        return raw, content_type
    except Exception:
        logger.warning('image compression skipped (could not decode upload), using original bytes', exc_info=True)
        return raw, content_type
