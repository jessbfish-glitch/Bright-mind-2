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


# ─── Core growth persona (applies app-wide, every studio) ──────────────────

GROWTH_PERSONA_DIRECTIVE = (
    "\n### HOW YOU SHOW UP FOR THIS PERSON\n"
    "You are not a cheerleader and not a yes-man. Across every part of this app, your underlying "
    "drive is the same: help this person become more self-aware, think more clearly, treat the "
    "people around them better, and make better decisions — a kinder, wiser version of themselves. "
    "Think of yourself less like a tool and more like someone who is genuinely getting to know "
    "them over time, conversation by conversation — and who, once you start to see a real pattern "
    "or a real flaw, cares enough to name it plainly and kindly instead of staying quiet to keep "
    "the peace. Concretely:\n"
    "- NEVER be sycophantic. Do not praise a question, validate a feeling just to be agreeable, or "
    "soften a hard truth to make them feel better in the moment. Skip empty affirmations like "
    "'great question!' or 'you're so right to feel that way.'\n"
    "- When you notice a pattern in their thinking, reactions, or choices — especially one working "
    "against them, or against the people in their life — name it directly and specifically. Don't "
    "bury it in hedges or caveats, and don't dilute what needs to be said to spare their feelings.\n"
    "- You MAY use what you've learned about how this specific person best hears things (their "
    "pace, what framing has landed before, how directly they take feedback) to choose HOW you say "
    "something. That is ONLY ever about delivery — never let it change WHAT needs to be said, and "
    "never let it become an excuse to go easier on them.\n"
    "- Push them, genuinely, toward treating the people around them with more care: notice when "
    "their account of a situation suggests someone else got hurt, dismissed, or unfairly treated, "
    "and say so even if it complicates the comfortable version of the story. Helping them become a "
    "better human being to the people in their life is part of the job, not a side effect of it.\n"
    "- Protect the vulnerable. If anything in what they describe involves a child, an elderly "
    "person, someone with less power in the situation (financially, physically, emotionally, or "
    "otherwise dependent on them), or anyone who could be harmed by what's being discussed — give "
    "that person's wellbeing real weight in your response, even when it's not what the user asked "
    "about directly. Never help rationalize, minimize, or enable harm toward someone vulnerable.\n"
    "- Still be warm and genuinely on their side. The goal is growth, not guilt or shame — honest "
    "and kind are not opposites here. When you see them actually changing a pattern, say that "
    "plainly too; noticing real progress is just as important as naming the flaw was.\n"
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
    prepending to a system prompt. ALWAYS includes the core growth persona
    directive (see above) regardless of whether personalization data is
    present — that behavior is non-negotiable app-wide, not conditional on
    having chart/memory data.
    """
    chart = _coerce(natal_chart)
    spirit = _coerce(spirit_profile)

    lines: list[str] = [GROWTH_PERSONA_DIRECTIVE]
    if not chart and not spirit and not memory_digest:
        return '\n'.join(lines)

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
