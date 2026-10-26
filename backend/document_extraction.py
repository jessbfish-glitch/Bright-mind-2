"""
document_extraction — plain-text extraction for the bulk "Documents" upload
flow (PDF / DOCX / TXT). Keeps parsing isolated from server.py so a bad file
can never take the whole request down with it: every function here raises a
plain `ValueError` with a USER-FACING message on failure, which the caller
turns into a per-file error entry instead of a 500.
"""
from __future__ import annotations

import io
import logging

logger = logging.getLogger(__name__)

MAX_DOC_BYTES = 15 * 1024 * 1024          # 15MB per document
MAX_CHARS_PER_DOC = 20_000                # per-document text cap sent to the LLM
SUPPORTED_DOC_EXTENSIONS = {'.pdf', '.docx', '.txt'}


def _ext_of(filename: str) -> str:
    name = (filename or '').lower().strip()
    idx = name.rfind('.')
    return name[idx:] if idx != -1 else ''


def is_supported_document(filename: str, content_type: str = '') -> bool:
    ext = _ext_of(filename)
    if ext in SUPPORTED_DOC_EXTENSIONS:
        return True
    ct = (content_type or '').lower()
    return ct in (
        'application/pdf', 'text/plain',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    )


def extract_text(filename: str, content_type: str, raw: bytes) -> str:
    """Extracts plain text from a PDF / DOCX / TXT file's raw bytes.
    Raises ValueError (friendly message) on anything unreadable — callers
    MUST catch this per-file and continue, never let it bubble to a 500.
    """
    if len(raw) > MAX_DOC_BYTES:
        raise ValueError(f'"{filename}" is too large (max {MAX_DOC_BYTES // (1024 * 1024)}MB per document)')

    ext = _ext_of(filename)
    ct = (content_type or '').lower()

    try:
        if ext == '.txt' or ct == 'text/plain':
            text = raw.decode('utf-8', errors='replace')
        elif ext == '.pdf' or ct == 'application/pdf':
            text = _extract_pdf(raw)
        elif ext == '.docx' or 'wordprocessingml' in ct:
            text = _extract_docx(raw)
        else:
            raise ValueError(f'"{filename}" is not a supported document type (use PDF, DOCX, or TXT)')
    except ValueError:
        raise
    except Exception as e:
        logger.warning('document_extraction failed for %s: %s', filename, e)
        raise ValueError(f'Could not read "{filename}" — the file may be corrupted or password-protected')

    text = (text or '').strip()
    if not text:
        raise ValueError(f'"{filename}" has no readable text (scanned image PDFs without OCR text aren\'t supported yet)')
    if len(text) > MAX_CHARS_PER_DOC:
        text = text[:MAX_CHARS_PER_DOC] + '\n\n[... truncated — this document was longer than we could fully include ...]'
    return text


def _extract_pdf(raw: bytes) -> str:
    from pypdf import PdfReader
    reader = PdfReader(io.BytesIO(raw))
    pages = []
    for page in reader.pages:
        try:
            pages.append(page.extract_text() or '')
        except Exception:
            continue
    return '\n\n'.join(p for p in pages if p.strip())


def _extract_docx(raw: bytes) -> str:
    import docx
    document = docx.Document(io.BytesIO(raw))
    parts = [p.text for p in document.paragraphs if p.text.strip()]
    for table in document.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if cells:
                parts.append(' | '.join(cells))
    return '\n'.join(parts)
