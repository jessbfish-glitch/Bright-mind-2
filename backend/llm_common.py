"""Shared LLM building blocks.

Used by both `llm_service.py` (chat/journal/story/analyze/tarot/songwriting/etc.)
and `llm_studio.py` (Phase 17 canvas refinement). Lives in its own module to
prevent circular imports between those two.

Nothing in this file should import from llm_service / llm_studio.
"""
from __future__ import annotations

import os
from typing import Optional, Tuple


# ─── API key ───────────────────────────────────────────────────────────────

API_KEY: Optional[str] = os.environ.get('EMERGENT_LLM_KEY')


# ─── Model registry ────────────────────────────────────────────────────────

# Maps a short user-facing key → (provider, vendor_model_id) used by
# emergentintegrations.llm.chat.LlmChat.with_model(provider, model).
MODEL_MAP: dict[str, Tuple[str, str]] = {
    'gpt-5.1':          ('openai',    'gpt-5.1'),
    'gpt-5.2':          ('openai',    'gpt-5.2'),
    'claude-sonnet-4-5':('anthropic', 'claude-sonnet-4-5-20250929'),
    'gemini-2.5-pro':   ('gemini',    'gemini-2.5-pro'),
    'gemini-2.5-flash': ('gemini',    'gemini-2.5-flash'),
}

VISION_DEFAULT = 'gpt-5.1'      # OpenAI supports image content well
PDF_DEFAULT    = 'gemini-2.5-pro'  # File content currently routes through gemini


def resolve_model(model_key: Optional[str], default: str) -> Tuple[str, str]:
    """Resolve a short key into (provider, model_id). Falls back to `default`.

    Args:
        model_key: caller-supplied short key (may be None or unknown).
        default:   short key to use when `model_key` is missing/unknown.

    Returns:
        Tuple of (provider, vendor_model_id).
    """
    key = model_key or default
    if key not in MODEL_MAP:
        key = default
    return MODEL_MAP[key]


# ─── Default system prompt ──────────────────────────────────────────────────

DEFAULT_SYSTEM = (
    "You are BrightMind, a helpful, accurate AI assistant. "
    "Be concise yet thorough. Use markdown for formatting. "
    "For code, always specify the language in fenced code blocks. "
    "Be friendly, encouraging, and clear (helpful for ADHD users)."
)
