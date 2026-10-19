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


# ─── Personal context (natal chart + spirit profile) ────────────────────────

def _coerce(d):
    return d if isinstance(d, dict) else {}


def format_personal_context(
    natal_chart: Optional[dict] = None,
    spirit_profile: Optional[dict] = None,
    memory_digest: Optional[str] = None,
) -> str:
    """Render a short personal-context block (sun/moon/rising + archetype +
    animal guide + MBTI + cross-studio Memory Profile) suitable for
    prepending to a system prompt.

    Returns the empty string when ALL inputs are missing/empty so callers
    can safely concatenate.
    """
    chart = _coerce(natal_chart)
    spirit = _coerce(spirit_profile)
    if not chart and not spirit and not memory_digest:
        return ''

    lines: list[str] = []
    lines.append('')
    lines.append('### PERSONAL CONTEXT')
    lines.append(
        'The user has shared the following personal data. Weave it in sparingly '
        'and ONLY when genuinely relevant to what they are exploring. Frame '
        'astrology and archetypes as reflective symbols, never as deterministic '
        'predictions. Do not lead with "as a [type]…". Do not list this data '
        'back at the user — internalize it as backdrop.'
    )

    if chart:
        sun     = chart.get('sun_sign') or '?'
        moon    = chart.get('moon_sign') or '?'
        rising  = chart.get('rising_sign') or '?'
        lines.append('')
        lines.append('Natal chart:')
        lines.append(f'  - Sun in {sun}, Moon in {moon}, Rising in {rising}')
        # Add a handful of notable planet placements (Mercury/Venus/Mars + any retrogrades)
        notable = []
        for p in (chart.get('planets') or []):
            name = p.get('name')
            if name in {'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'}:
                rx = ' Rx' if p.get('retrograde') else ''
                notable.append(f"{name} in {p.get('sign', '?')}{rx}")
            if len(notable) >= 5:
                break
        if notable:
            lines.append('  - Notable placements: ' + ', '.join(notable))
        birth_place = (chart.get('birth') or {}).get('place')
        if birth_place:
            lines.append(f'  - Birth place: {birth_place}')

    if spirit:
        lines.append('')
        lines.append('Spirit profile:')
        pa = _coerce(spirit.get('primary_archetype'))
        if pa.get('name'):
            meaning = (pa.get('meaning') or '').strip()
            short = meaning if len(meaning) < 120 else meaning[:117].rstrip() + '...'
            lines.append(f"  - Primary archetype: {pa.get('name')}" + (f' — {short}' if short else ''))
        ag = _coerce(spirit.get('animal_guide'))
        if ag.get('name'):
            meaning = (ag.get('meaning') or '').strip()
            short = meaning if len(meaning) < 120 else meaning[:117].rstrip() + '...'
            lines.append(f"  - Animal guide: {ag.get('name')}" + (f' — {short}' if short else ''))
        mbti = spirit.get('mbti')
        mbti_meta = _coerce(spirit.get('mbti_meta'))
        if mbti:
            label = mbti_meta.get('name') or ''
            lines.append(f"  - MBTI: {mbti}" + (f' ({label})' if label else ''))
        # Supporting archetypes (just names) — light touch
        supp = spirit.get('supporting_archetypes') or []
        supp_names = [a.get('name') for a in supp if isinstance(a, dict) and a.get('name')]
        if supp_names:
            lines.append('  - Supporting archetypes: ' + ', '.join(supp_names[:3]))

    if memory_digest:
        lines.append('')
        lines.append(memory_digest)

    return '\n'.join(lines)
