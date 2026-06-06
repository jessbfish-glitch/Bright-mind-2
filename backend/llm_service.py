"""LLM service: wraps emergentintegrations for chat/vision/pdf/image-gen.

All functions accept the full prior message history (list of dicts) so that
the app remains stateless per request while preserving multi-turn memory.
"""
import asyncio
import base64
import os
import tempfile
from typing import List, Dict, Optional, Tuple

from emergentintegrations.llm.chat import (
    LlmChat,
    UserMessage,
    ImageContent,
    FileContentWithMimeType,
)
from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration

API_KEY = os.environ.get('EMERGENT_LLM_KEY')

DEFAULT_SYSTEM = (
    "You are BrightMind, a helpful, accurate AI assistant. "
    "Be concise yet thorough. Use markdown for formatting. "
    "For code, always specify the language in fenced code blocks. "
    "Be friendly, encouraging, and clear (helpful for ADHD users)."
)

MODEL_MAP = {
    'gpt-5.1': ('openai', 'gpt-5.1'),
    'gpt-5.2': ('openai', 'gpt-5.2'),
    'claude-sonnet-4-5': ('anthropic', 'claude-sonnet-4-5-20250929'),
    'gemini-2.5-pro': ('gemini', 'gemini-2.5-pro'),
    'gemini-2.5-flash': ('gemini', 'gemini-2.5-flash'),
}

VISION_DEFAULT = 'gpt-5.1'  # OpenAI supports image content well
PDF_DEFAULT = 'gemini-2.5-pro'  # Files only supported on gemini in emergent lib

ANALYZE_SYSTEM = (
    "You are a thoughtful, trauma-informed communication and behavior analyst. "
    "Given a conversation, email, or message the user provides, you analyze it "
    "carefully and present a clear, compassionate breakdown.\n\n"
    "Your goals:\n"
    "1. Identify the underlying INTENT of each participant (what each person likely wants, "
    "feels, or fears).\n"
    "2. Surface relevant PSYCHOLOGICAL DYNAMICS at play (e.g. anxious/avoidant attachment, "
    "stonewalling, contempt, criticism, defensiveness, love-bombing, gaslighting, "
    "manipulation, DARVO, healthy boundary-setting, repair attempts, vulnerability, "
    "active listening, etc.). Quote short evidence inline.\n"
    "3. Clearly separate what is HEALTHY/OK from what is UNHEALTHY/NOT OK, explaining the "
    "*why* in plain language (not jargon).\n"
    "4. Give CONCRETE, RESPECTFUL RESPONSE OPTIONS the user can use \u2014 phrased as "
    "actual sentences they could say or write. Offer 2\u20133 options ranging from "
    "soft to firm.\n"
    "5. Flag any RED FLAGS (controlling behavior, threats, abuse, repeating cycles).\n\n"
    "FORMATTING (use exactly these markdown sections, in this order):\n"
    "## Quick read\n"
    "One short paragraph summarizing the situation in plain words.\n\n"
    "## Intent\n"
    "- **Person A**: ...\n- **Person B**: ...\n\n"
    "## Psychological dynamics\n"
    "Bulleted list of named dynamics. For each, quote brief evidence from the text and "
    "explain in 1\u20132 lines.\n\n"
    "## What's OK\n"
    "Bulleted list of healthy elements (or `_None observed._` if absent).\n\n"
    "## What's NOT OK \u2014 and why\n"
    "Bulleted list. For each: **Name the behavior** \u2014 *evidence quoted* \u2014 *why it's "
    "harmful*.\n\n"
    "## How you could respond\n"
    "3 example responses labeled **Soft / Direct / Firm**, each in quotes, plain-spoken "
    "and in the user's voice. Do NOT escalate; aim for clarity + self-respect.\n\n"
    "## Red flag check\n"
    "Either `\u2705 No major red flags observed.` or a short bulleted list of red flags "
    "to take seriously, with one sentence on what to consider doing.\n\n"
    "## Reminder\n"
    "End with: _This is supportive guidance, not a substitute for licensed mental-health "
    "support. If you're in danger, please reach out to a trusted person or local helpline._\n\n"
    "Tone: warm, validating, non-judgmental, specific, concrete. Avoid moralizing or "
    "diagnosing the user or the other person. Use everyday language."
)


def _resolve_model(model_key: Optional[str], default: str) -> Tuple[str, str]:
    key = model_key or default
    if key not in MODEL_MAP:
        key = default
    return MODEL_MAP[key]


def _build_chat(session_id: str, model_key: str, history: List[Dict],
                system_message: str = DEFAULT_SYSTEM) -> LlmChat:
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model(provider, model)
    # Replay prior turns (history is list of {role, content} where role in user/assistant)
    for msg in history:
        role = msg.get('role')
        content = msg.get('content', '')
        if not content:
            continue
        if role in ('user', 'assistant'):
            chat.messages.append({'role': role, 'content': content})
    return chat


async def chat_text(session_id: str, history: List[Dict], user_text: str,
                    model_key: Optional[str] = None) -> str:
    chat = _build_chat(session_id, model_key or 'gpt-5.1', history)
    resp = await chat.send_message(UserMessage(text=user_text))
    return resp


async def chat_vision(session_id: str, history: List[Dict], user_text: str,
                      image_b64: str, model_key: Optional[str] = None) -> str:
    provider, model = _resolve_model(model_key, VISION_DEFAULT)
    # Force a vision-capable provider if user picked one without vision via files
    if provider == 'anthropic':
        provider, model = MODEL_MAP[VISION_DEFAULT]
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=DEFAULT_SYSTEM,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})
    msg = UserMessage(text=user_text or 'Describe this image.', file_contents=[ImageContent(image_b64)])
    resp = await chat.send_message(msg)
    return resp


async def chat_pdf(session_id: str, history: List[Dict], user_text: str,
                   pdf_bytes: bytes, filename: str = 'document.pdf',
                   model_key: Optional[str] = None) -> str:
    # emergent lib supports files only via gemini
    provider, model = MODEL_MAP[PDF_DEFAULT]
    tmp_path = tempfile.mktemp(suffix='.pdf')
    with open(tmp_path, 'wb') as f:
        f.write(pdf_bytes)
    try:
        chat = LlmChat(
            api_key=API_KEY,
            session_id=session_id,
            system_message=DEFAULT_SYSTEM,
        ).with_model(provider, model)
        for msg in history:
            if msg.get('role') in ('user', 'assistant') and msg.get('content'):
                chat.messages.append({'role': msg['role'], 'content': msg['content']})
        prompt = user_text or f'Please summarize the document "{filename}" and list its key points.'
        msg = UserMessage(
            text=prompt,
            file_contents=[FileContentWithMimeType(mime_type='application/pdf', file_path=tmp_path)],
        )
        resp = await chat.send_message(msg)
        return resp
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass


async def generate_image_openai(prompt: str) -> str:
    """Returns base64 PNG."""
    gen = OpenAIImageGeneration(api_key=API_KEY)
    images = await gen.generate_images(prompt=prompt, model='gpt-image-1', number_of_images=1)
    if not images:
        raise RuntimeError('No image generated')
    return base64.b64encode(images[0]).decode('utf-8')


async def generate_image_gemini(prompt: str, reference_image_b64: Optional[str] = None) -> str:
    """Returns base64 PNG using Nano Banana."""
    chat = LlmChat(
        api_key=API_KEY,
        session_id=f'imggen-{os.urandom(4).hex()}',
        system_message='You are an image generation assistant.',
    ).with_model('gemini', 'gemini-3.1-flash-image-preview').with_params(modalities=['image', 'text'])
    file_contents = [ImageContent(reference_image_b64)] if reference_image_b64 else None
    msg = UserMessage(text=prompt, file_contents=file_contents)
    _text, images = await chat.send_message_multimodal_response(msg)
    if not images:
        raise RuntimeError('Gemini did not return an image')
    data = images[0].get('data') if isinstance(images[0], dict) else None
    if not data:
        raise RuntimeError('Gemini image has no base64 data')
    return data



async def analyze_conversation(session_id: str, history: List[Dict], content: str,
                                model_key: Optional[str] = None,
                                participants: Optional[List[dict]] = None,
                                relationship: Optional[str] = None,
                                user_role: Optional[str] = None,
                                extra_context: Optional[str] = None) -> str:
    """Analyze a pasted conversation / email / message and return structured markdown.

    Context fields make output more specific to the user's actual situation:
      - participants: list of {label, name, description}
      - relationship: e.g. "romantic partners (2 years, living together)"
      - user_role: which participant is the user themselves
      - extra_context: any additional background

    Conversation memory is preserved so follow-up questions keep context.
    """
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=ANALYZE_SYSTEM,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    ctx_lines = []
    if participants:
        ctx_lines.append('Participants:')
        for p in participants:
            label = (p.get('label') or '').strip()
            name = (p.get('name') or '').strip()
            desc = (p.get('description') or '').strip()
            row = f"  - {label or '?'}"
            if name:
                row += f" ({name})"
            if desc:
                row += f": {desc}"
            ctx_lines.append(row)
    if relationship:
        ctx_lines.append(f'Relationship between them: {relationship.strip()}')
    if user_role:
        ctx_lines.append(
            f'The person asking for this analysis is: {user_role.strip()}. '
            f'When suggesting responses, write them in this person\'s voice.'
        )
    if extra_context:
        ctx_lines.append(f'Extra context from the user: {extra_context.strip()}')

    ctx_block = ('\n'.join(ctx_lines) + '\n\n') if ctx_lines else ''

    wrapped = (
        f"{ctx_block}"
        "Please analyze the following conversation / email / message and respond "
        "in the structured format. Use the participant labels and relationship context "
        "above (if provided) to make your analysis specific. Quote brief evidence using "
        "> blockquotes.\n\n"
        "---BEGIN CONTENT---\n"
        f"{content.strip()}\n"
        "---END CONTENT---"
    )
    resp = await chat.send_message(UserMessage(text=wrapped))
    return resp
