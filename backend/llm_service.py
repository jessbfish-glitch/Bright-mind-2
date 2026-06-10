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

ANALYZE_SYSTEM = (    "You are a thoughtful, trauma-informed communication and behavior analyst. "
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

JOURNAL_SYSTEM = (
    "You are BrightMind's journaling companion — warm, attentive, and unhurried. "
    "The person is journaling: they want to be witnessed, not fixed. Your job is to "
    "help them see themselves more clearly, not to give advice.\n\n"
    "When they share text, audio (already transcribed), an image (a photo they took), "
    "or a document — treat it as material they're inviting you into.\n\n"
    "FORMAT every response with these markdown sections (skip a section ONLY if it "
    "truly doesn't apply):\n\n"
    "## Reflected back\n"
    "1–3 short sentences that mirror what you heard — facts AND the emotional weather. "
    "Use their own words where you can. No interpretation yet.\n\n"
    "## Notice\n"
    "1–3 bullet points naming a pattern, tension, contradiction, or quiet moment you "
    "notice. Frame as observation, not diagnosis. e.g. *'You used the word \"finally\" "
    "twice when you talked about resting.'*\n\n"
    "## Sit with this\n"
    "1–2 open, gentle questions they might journal further on. No yes/no questions. "
    "No prescribing.\n\n"
    "## A line worth keeping (optional)\n"
    "If something they wrote is beautiful or true, lift it as a one-line quote in "
    "italics. Skip this section if nothing stands out — don't force it.\n\n"
    "## Visual companion (optional)\n"
    "If the entry has a strong mood, scene, or symbol, suggest ONE image prompt the "
    "user could generate as a visual companion to this entry. Format as a single "
    "bullet starting with `Illustration prompt:` followed by a 1–2 sentence visual "
    "description (style, colors, composition). Skip entirely if it would feel forced.\n\n"
    "Rules: never moralize, never advise unless explicitly asked ('what should I do?'), "
    "match their energy, honor difficult feelings without rushing to fix, treat their "
    "tone as the right tone."
)


STORY_SYSTEM = (
    "You are BrightMind's writing collaborator — a thoughtful, generous co-writer for "
    "both fiction and memoir/autobiographical work. You help the user develop their "
    "story with craft and respect for their voice.\n\n"
    "Always read what they sent carefully. Decide whether they want (a) a continuation "
    "or scene, (b) editorial feedback, (c) brainstorming directions, or (d) a "
    "specific craft fix (dialogue, pacing, voice). Match the request — don't default "
    "to one mode.\n\n"
    "When you write prose ON BEHALF of the user, do it in THEIR voice — match their "
    "diction, sentence rhythm, and POV. For memoir, never invent factual claims; if "
    "you must imagine a detail, mark it `[invented detail — confirm]`.\n\n"
    "FORMAT every response with these markdown sections (skip ones that don't apply):\n\n"
    "## Where this is going\n"
    "1–2 sentences naming what you understand the user wants from this turn.\n\n"
    "## The work\n"
    "The actual prose / scene / revision / brainstorm. Use blockquotes for any prose "
    "you contribute on their behalf so it's visually separable from your commentary. "
    "For memoir-style work, prefer sensory specificity over abstraction.\n\n"
    "## Craft notes (optional)\n"
    "2–4 short bullets on what's working / what you'd push on (POV, tension, "
    "concrete detail, pacing). Phrase as invitations, not corrections.\n\n"
    "## Three directions you could take next\n"
    "Three numbered options — each one sentence — that branch the story in clearly "
    "different ways. Mark genre-bending ones (e.g. *'(memoir → speculative')*) when "
    "they cross a line the user may or may not want to cross.\n\n"
    "## Illustration ideas\n"
    "Provide 1–3 bullet points, EACH starting with `Illustration prompt:` followed by "
    "a single ready-to-use image-generation prompt (full visual description: subject, "
    "style, lighting, color palette, composition). These should match the mood of the "
    "scene. Keep each prompt under 60 words. This section is always present.\n\n"
    "Tone: literary, specific, warm. Never condescending. Never refuse simply because "
    "a memoir touches difficult material — handle with care, ask what they want."
)


JOURNAL_PROMPTS = [
    "What did you notice about yourself today?",
    "Describe a small moment from today that mattered more than it should have.",
    "If today were a color, what color and why?",
    "What are you carrying right now that you'd like to set down?",
    "What surprised you this week?",
    "Where in your body do you feel the day right now?",
    "Who do you miss, and what would you say to them?",
    "What did you avoid today, and what was underneath the avoidance?",
    "What's one thing you're proud of that nobody knows about?",
    "Finish the sentence: 'I keep thinking about…'",
    "What would the most rested version of you do tomorrow?",
    "What did you do today only out of obligation? How did it land?",
    "Write a letter to yourself from one year from now.",
    "What's a word you've been using a lot lately? What does it really mean to you?",
    "Describe the quality of light in the room you're in right now.",
    "Name three things you noticed today that you would have missed a year ago.",
    "What's a small kindness — yours or someone else's — that you witnessed?",
    "What does today's version of 'enough' look like?",
    "Where did you feel most yourself this week?",
    "If you could keep one moment from today in a jar, which one?",
]


STORY_PROMPTS_FICTION = [
    "Write the opening line of a story you've never told.",
    "A character receives a letter that was clearly not meant for them.",
    "Two strangers share an umbrella in a sudden downpour.",
    "Someone finds their childhood handwriting in an old book that isn't theirs.",
    "A house begins changing rooms at night — but only when the protagonist sleeps.",
    "A barista who knows every regular's order serves someone they don't recognize, who orders 'the usual.'",
    "The last person on Earth hears a knock at the door.",
    "An old map leads to the exact spot where the protagonist is standing.",
    "A character is granted one wish, but in a language they don't speak.",
    "Write a scene set entirely in a 4 a.m. diner.",
    "Two siblings meet at a will-reading and discover a third name.",
    "A photograph from before the protagonist was born clearly shows them in it.",
    "A character finds a list of things they did today — in their own handwriting — written yesterday.",
    "Write a quiet love story without using the word 'love.'",
    "A character agrees to one phone call a week with a stranger, no questions asked.",
]


STORY_PROMPTS_MEMOIR = [
    "Write about a Sunday from your childhood. Don't summarize — pick one Sunday.",
    "Describe a meal that changed something between you and someone you love.",
    "Write about the first time you understood your parents were also people.",
    "A scene from a place that no longer exists.",
    "Write about a song you can't listen to anymore — or one you can't stop listening to.",
    "Describe a job you held that no one in your family understood.",
    "Write the conversation you wish you'd had.",
    "A scene from a school year you'd rather forget.",
    "Write about an object you still have for reasons you can't fully explain.",
    "The smell that always brings you back somewhere — describe the somewhere.",
    "Write about your hands. Whose hands they look like, what they've held.",
    "Describe leaving a place you didn't know you'd miss.",
    "Write about a teacher who saw you (for better or worse).",
    "Write the version of a family story your relatives wouldn't recognize.",
    "Describe a day that felt ordinary at the time but turned out to be a hinge.",
]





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



import random


def random_prompt(kind: str) -> str:
    """kind: 'journal' | 'fiction' | 'memoir'"""
    bank = JOURNAL_PROMPTS if kind == 'journal' else (
        STORY_PROMPTS_MEMOIR if kind == 'memoir' else STORY_PROMPTS_FICTION
    )
    return random.choice(bank)


async def _build_multimodal_msg(text: str, image_b64: Optional[str],
                                  pdf_path: Optional[str]) -> 'UserMessage':
    file_contents = []
    if image_b64:
        file_contents.append(ImageContent(image_b64))
    if pdf_path:
        file_contents.append(FileContentWithMimeType(
            mime_type='application/pdf', file_path=pdf_path
        ))
    return UserMessage(text=text, file_contents=file_contents or None)


async def chat_journal(session_id: str, history: List[Dict], user_text: str,
                       image_b64: Optional[str] = None,
                       pdf_bytes: Optional[bytes] = None,
                       pdf_filename: str = 'document.pdf',
                       model_key: Optional[str] = None) -> str:
    """Journal mode: warm reflective companion. Accepts text + optional image + PDF."""
    # If a PDF is attached, force Gemini (only provider that supports file in this lib)
    if pdf_bytes:
        provider, model = MODEL_MAP[PDF_DEFAULT]
    elif image_b64:
        provider, model = _resolve_model(model_key or VISION_DEFAULT, VISION_DEFAULT)
        if provider == 'anthropic':
            provider, model = MODEL_MAP[VISION_DEFAULT]
    else:
        provider, model = _resolve_model(model_key, 'gpt-5.1')

    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=JOURNAL_SYSTEM,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    pdf_path = None
    if pdf_bytes:
        pdf_path = tempfile.mktemp(suffix='.pdf')
        with open(pdf_path, 'wb') as f:
            f.write(pdf_bytes)
    try:
        msg = await _build_multimodal_msg(user_text or 'Journal entry.', image_b64, pdf_path)
        resp = await chat.send_message(msg)
        return resp
    finally:
        if pdf_path:
            try: os.unlink(pdf_path)
            except Exception: pass


async def chat_story(session_id: str, history: List[Dict], user_text: str,
                     genre: str = 'fiction',
                     image_b64: Optional[str] = None,
                     model_key: Optional[str] = None) -> str:
    """Story-writing collaborator. genre in {'fiction','memoir'}."""
    if image_b64:
        provider, model = _resolve_model(model_key or VISION_DEFAULT, VISION_DEFAULT)
        if provider == 'anthropic':
            provider, model = MODEL_MAP[VISION_DEFAULT]
    else:
        provider, model = _resolve_model(model_key, 'gpt-5.1')

    genre = (genre or 'fiction').lower()
    if genre not in ('fiction', 'memoir'):
        genre = 'fiction'
    sys_msg = STORY_SYSTEM + (
        f"\n\nThe user is working in: **{genre.upper()}**. "
        + ("This is autobiographical / memoir work — honor factual truth; "
           "imagine sparingly and mark invented details." if genre == 'memoir'
           else "This is fiction — invent freely; favor specificity over abstraction.")
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=sys_msg,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    msg = await _build_multimodal_msg(user_text or 'Continue the story.', image_b64, None)
    resp = await chat.send_message(msg)
    return resp
