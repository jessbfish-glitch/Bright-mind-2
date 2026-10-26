"""Phase 17 — Studio Canvas Refinement.

Lets the user have a back-and-forth chat about any "studio output" (star chart
interpretation, spirit quiz rundown, song lyrics draft, etc.) and lets the AI
return a revised canvas in a ```canvas ... ``` block.

This module is intentionally thin — all heavy LLM plumbing lives in
`llm_service` (api key, model resolution, LlmChat instance).
"""
from __future__ import annotations

import re
from typing import Dict, List, Optional, Tuple

from emergentintegrations.llm.chat import LlmChat, UserMessage

# Pull API key + model resolution from the cycle-free common module, NOT from
# llm_service (which itself imports from us at the end of its file).
from llm_common import API_KEY, call_llm_with_retry, resolve_model as _resolve_model


STUDIO_REFINE_KIND_LABELS: Dict[str, Tuple[str, str]] = {
    'star_chart':     ('your natal chart interpretation', 'reflective astrology'),
    'spirit_quiz':    ('your Spirit Quiz / MBTI / archetype rundown', 'reflective archetypal psychology'),
    'tarot_pull':     ('your tarot reading', 'tarot symbolism (Rider–Waite–Smith primary)'),
    'tarot_interpret':('your manually-entered tarot interpretation', 'tarot symbolism (Rider–Waite–Smith primary)'),
    'song_poetry':    ('your poem draft', 'poetic form, voice, and craft'),
    'song_lyrics':    ('your song lyrics draft', 'songwriting craft (era, genre, mood, structure, prosody)'),
    'journal':        ('your journal entry', 'reflective journaling'),
    'story':          ('your story passage', 'fiction craft'),
    'analyze':        ('your conversation analysis', 'trauma-informed communication analysis'),
    'ad':             ('your ad concept', 'advertising craft'),
    'music_video':    ('your music-video treatment', 'directorial treatment craft'),
    'chat':           ("the assistant's prior reply", 'general assistance'),
    'book_section':   ('one section of your book manuscript', 'book editing \u2014 pacing, clarity, and voice consistency'),
}

# Astrology / archetypal / tarot domains get an extra "framing" line that
# reminds the model not to overstate certainty.
_SYMBOLIC_KINDS = {'star_chart', 'spirit_quiz', 'tarot_pull', 'tarot_interpret'}

# Pre-compiled canvas-extraction regex.
_CANVAS_BLOCK_RE = re.compile(r"```canvas\s*\n(.*?)```", re.IGNORECASE | re.DOTALL)


def _build_studio_refine_system(kind: str, personal_context: str = '') -> str:
    label, domain = STUDIO_REFINE_KIND_LABELS.get(
        kind, ("the user's working draft", 'general assistance')
    )
    framing = ''
    if kind in _SYMBOLIC_KINDS:
        framing = (
            'Frame all astrological / archetypal / tarot content as reflective and symbolic, '
            'never as scientific fact or guaranteed prediction. Stay deeply faithful to the '
            'systems being used (Hellenistic/Renaissance/modern astrology, MBTI cognitive '
            'functions, Jungian archetypes, Rider–Waite–Smith symbolism).\n'
        )
    return (
        f"You are BrightMind, the user's writing partner inside a Studio. The user is "
        f"actively editing {label}. Your job is to help them refine it through dialogue.\n\n"
        f"Domain: {domain}.\n"
        f"{framing}\n"
        "RULES:\n"
        "1. Treat the CANVAS as the source of truth — the user's current working draft.\n"
        "2. When the user asks a question, answer directly without rewriting the canvas.\n"
        "3. When the user asks for a change/edit/rewrite/expansion of the canvas, "
        "produce the FULL revised canvas inside a fenced block tagged ```canvas. "
        "Optionally include a short explanation OUTSIDE the canvas block.\n"
        "4. Never invent the user's intent. If unsure, ask one focused clarifying question.\n"
        "5. Keep the user's voice and stylistic choices unless they ask you to change them.\n"
        "6. Be honest, specific, and concrete. Avoid vague flattery.\n"
        "7. Use markdown formatting for clarity (headings, lists), but only when it helps.\n"
        "8. Keep replies focused — no unnecessary preamble or sign-offs.\n\n"
        "FORMAT WHEN PROPOSING A REVISION:\n"
        "  Short note (1–3 sentences) describing what you changed.\n"
        "  ```canvas\n"
        "  <FULL revised canvas markdown here>\n"
        "  ```\n"
        "  (If you only want to suggest edits, you can describe them in prose without the "
        "```canvas block; the user will apply them manually.)\n"
        f"{personal_context}"
    )


def _parse_studio_refine_reply(reply: str) -> Tuple[str, Optional[str]]:
    """Extract optional ```canvas ... ``` block from an assistant reply.

    Returns:
        (assistant_message_for_chat, updated_canvas_or_None)
    """
    if not reply:
        return ('', None)
    m = _CANVAS_BLOCK_RE.search(reply)
    if not m:
        return (reply.strip(), None)
    canvas = m.group(1).rstrip()
    # Replace the canvas block in the chat-thread version with a short tag so
    # the thread doesn't repeat the full canvas content.
    chat_only = _CANVAS_BLOCK_RE.sub(
        '\n\n*(Revised version proposed — use "Apply to canvas" to accept.)*\n',
        reply,
    ).strip()
    return (chat_only, canvas)


def _build_primer(canvas_text: str, history: List[Dict], user_message: str) -> str:
    """Compose the single primer message we send to the LLM.

    We pack the canvas + prior thread + new user message into one message so
    the LLM has full context even if the LlmChat lib doesn't persist multi-turn
    state across calls.
    """
    lines = [
        "CURRENT CANVAS:\n```canvas\n" + (canvas_text or '(empty)') + "\n```\n"
    ]
    if history:
        lines.append("\nPRIOR CHAT (most recent last):")
        for m in history[-20:]:
            role = (m.get('role') or 'user').upper()
            text = (m.get('text') or m.get('content') or '').strip()
            if text:
                lines.append(f"[{role}]: {text}")
    lines.append("\nNEW USER MESSAGE:\n" + (user_message or '').strip())
    return "\n".join(lines)


async def chat_studio_refine(
    session_id: str,
    kind: str,
    canvas_text: str,
    history: List[Dict],
    user_message: str,
    model_key: Optional[str] = None,
    personal_context: str = '',
) -> Tuple[str, Optional[str]]:
    """Refine a studio canvas through a back-and-forth chat.

    Args:
        session_id: stable per-canvas session id
        kind: studio kind (see STUDIO_REFINE_KIND_LABELS)
        canvas_text: current canvas markdown
        history: prior refine-thread turns [{role, text}]
        user_message: new user instruction/question
        model_key: optional model override (defaults to gpt-5.1)
        personal_context: pre-formatted growth-persona + Memory Profile block
            (see llm_common.format_personal_context) — keeps this refine chat
            consistent with the same non-sycophantic, personalized voice used
            everywhere else in the app, not a separate "editor mode" persona.

    Returns:
        (assistant_message, updated_canvas_or_None)
    """
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    system = _build_studio_refine_system(kind, personal_context)
    chat = (
        LlmChat(api_key=API_KEY, session_id=session_id, system_message=system)
        .with_model(provider, model)
    )
    primer = _build_primer(canvas_text, history, user_message)
    msg = UserMessage(text=primer)
    reply = await call_llm_with_retry(lambda: chat.send_message(msg))
    return _parse_studio_refine_reply(reply)
