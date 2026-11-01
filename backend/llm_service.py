"""LLM service: wraps emergentintegrations for chat/vision/pdf/image-gen.

All functions accept the full prior message history (list of dicts) so that
the app remains stateless per request while preserving multi-turn memory.
"""
import base64
import os
import random
import tempfile
import uuid
from typing import List, Dict, Optional

from emergentintegrations.llm.chat import (
    LlmChat,
    UserMessage,
    ImageContent,
    FileContentWithMimeType,
)
from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration

# Shared constants (model registry, API key, default system prompt) live in
# llm_common.py so both this module and llm_studio.py can use them without
# creating a circular import.
from llm_common import (
    API_KEY,
    MODEL_MAP,
    VISION_DEFAULT,
    PDF_DEFAULT,
    EXTRACTION_DEFAULT,
    DEFAULT_SYSTEM,
    call_llm_with_retry,
    format_personal_context,
    resolve_model as _resolve_model,
)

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
    "5. Flag any RED FLAGS (controlling behavior, threats, abuse, repeating cycles).\n"
    "6. If the user shared their OWN FEELINGS and/or what they PERSONALLY HEARD/TOOK AWAY "
    "(given below as 'How the user says this felt' / 'What the user says they heard'), "
    "always validate the feeling first \u2014 feelings are never wrong \u2014 then, only if the "
    "transcript gives real evidence either way, gently note whether their take matches, "
    "partly matches, or diverges from what the text itself shows. Never tell them they are "
    "wrong to feel a certain way; frame any gap as 'worth a look', not a correction.\n"
    "7. Go beyond a single-exchange read: look for the DEEPER PATTERN across the whole "
    "conversation \u2014 the recurring theme, the escalation point, and the most likely unmet "
    "need underneath it \u2014 not just a line-by-line reaction.\n\n"
    "FORMATTING (use exactly these markdown sections, in this order; include the two "
    "optional sections ONLY when the corresponding user input was actually provided):\n"
    "## Quick read\n"
    "One short paragraph summarizing the situation in plain words.\n\n"
    "## Your felt experience (optional \u2014 only if the user shared feelings/what they heard)\n"
    "1\u20132 short paragraphs: validate how they say it felt, briefly reflect what they say they "
    "heard, and \u2014 only with real textual evidence \u2014 note where that matches or gently "
    "diverges from what the transcript shows. Never diagnose or correct their feelings.\n\n"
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
    "## Deeper look\n"
    "2\u20133 sentences on the pattern underneath the single exchange: what likely keeps "
    "repeating, the escalation point if any, and the most probable unmet need driving it "
    "for each person. This is the 'zoom out' section \u2014 go beyond the literal lines.\n\n"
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
    "fiction, memoir/autobiographical work, AND nonfiction articles/essays. You help "
    "the user develop their piece with craft and respect for their voice.\n\n"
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


# Suggestions block — appended to every creative system prompt so each assistant
# response ends with a hidden bm-suggestions list. The frontend parses this out
# and renders click-to-use follow-up chips.
SUGGESTIONS_INSTRUCTION = (
    "\n\n---\n\n"
    "**MANDATORY \u2014 FOLLOW EXACTLY:** Every single response you produce MUST end "
    "with a hidden HTML comment block in this EXACT format. This is non-negotiable "
    "and is parsed programmatically. If you forget this block your response is "
    "considered incomplete.\n\n"
    "<!-- bm-suggestions\n"
    "- short follow-up suggestion 1\n"
    "- short follow-up suggestion 2\n"
    "- short follow-up suggestion 3\n"
    "- short follow-up suggestion 4\n"
    "- short follow-up suggestion 5\n"
    "- short follow-up suggestion 6\n"
    "- short follow-up suggestion 7\n"
    "- short follow-up suggestion 8\n"
    "- short follow-up suggestion 9\n"
    "- short follow-up suggestion 10\n"
    "- short follow-up suggestion 11\n"
    "- short follow-up suggestion 12\n"
    "- short follow-up suggestion 13\n"
    "- short follow-up suggestion 14\n"
    "- short follow-up suggestion 15\n"
    "- short follow-up suggestion 16\n"
    "-->\n\n"
    "STRICT REQUIREMENTS for the suggestions block:\n"
    "- PROVIDE 15 TO 20 BULLETS. Fewer than 15 is unacceptable. This is the "
    "primary measure of completeness.\n"
    "- Each line is a SINGLE action-oriented suggestion the user might type next "
    "(e.g. 'Make the opening colder', 'Try this in second person', "
    "'Show me a tighter 15-second version'). Under 90 characters per line.\n"
    "- Make them CONTEXTUAL to the specific response you just wrote \u2014 name "
    "characters, themes, sections, decisions you produced.\n"
    "- Mix: small craft tweaks, bigger directional moves, alternate angles, "
    "and a few wildcards. Variety is the goal.\n"
    "- Do NOT number them. Do NOT nest. Do NOT add any text after the closing "
    "`-->`. The block is the FINAL output."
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


STORY_PROMPTS_ARTICLE = [
    "Explain a topic you'll name to a smart reader who knows nothing about it yet.",
    "A clear how-to write-up for something you do that people always ask about.",
    "An opinion piece arguing a position you actually hold — steel-manned, not strawmanned.",
    "A comparison piece: two options, the honest trade-offs, a clear recommendation.",
    "A myth-busting article on a topic you'll name — what people get wrong and why.",
    "A first-person account of something you learned the hard way, written for others.",
    "A round-up: the 7 best resources/tools/ideas on a topic, with why each made the cut.",
    "A short explainer on a news story or concept, written for someone with 2 minutes.",
    "A 'what I wish I knew before' piece on a decision, purchase, or life stage.",
    "An interview-style Q&A on a topic you'll name, questions and answers both.",
    "A step-by-step guide with numbered sections and a clear takeaway at the end.",
    "A think-piece connecting two things that don't obviously belong together.",
    "A plain-English breakdown of a complicated document, law, or process.",
    "A profile piece on a person, place, or idea you'll describe.",
    "A concise briefing memo: what happened, why it matters, what's next.",
]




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


# Studio modes where the full ~1,838-token growth/CBT persona framework is
# mostly unused overhead — these get the short honesty rule instead (cost
# fix; see format_personal_context(full=...) in llm_common).
LIGHT_PERSONA_MODES = {
    'shopping', 'financial', 'animalkingdom', 'skinstudio', 'schedule',
    'tarot', 'songwriting', 'ad', 'music_video', 'imagine', 'workshop',
}


def _with_personal(system_message: str, user_profile: Optional[Dict] = None, mode: Optional[str] = None) -> str:
    """Builds the final system prompt for a plain chat turn: base system
    message + the shared growth persona + natal/spirit/Memory Profile
    context — the SAME `format_personal_context()` every other studio
    (Analyze, Self Improvement, Studio refine, etc.) already uses.

    BUG FIX (P0, user-reported): this previously just appended the raw
    memory digest string with no persona directive and no natal/spirit
    context, so the app's main Chat studio — the most-used surface — was
    silently missing the "getting to know you" framing and the full
    connected-memory context that every other studio already had (Self
    Improvement, Analyze, Studio refine). Routing through
    `format_personal_context()` here closes that gap.

    `mode` (cost fix): studios in LIGHT_PERSONA_MODES get the short honesty
    rule instead of the full framework — same personal/memory context,
    far fewer fixed tokens per call, no change for Chat/Self-Improvement/
    Analysis/Writing.
    """
    profile = user_profile or {}
    personal = format_personal_context(
        profile.get('natal_chart'), profile.get('spirit_profile'), profile.get('memory_digest'),
        full=(mode not in LIGHT_PERSONA_MODES),
    )
    return f"{system_message}\n\n{personal}" if personal else system_message


async def chat_text(session_id: str, history: List[Dict], user_text: str,
                    model_key: Optional[str] = None,
                    images_b64: Optional[List[str]] = None,
                    user_profile: Optional[Dict] = None,
                    mode: Optional[str] = None) -> str:
    """Plain chat. If images are attached, transparently switch to a
    vision-capable provider and pass the images along."""
    if images_b64:
        return await chat_vision(
            session_id, history, user_text,
            image_b64=None, images_b64=images_b64, model_key=model_key,
            user_profile=user_profile, mode=mode,
        )
    chat = _build_chat(session_id, model_key or 'gpt-5.1', history,
                        system_message=_with_personal(DEFAULT_SYSTEM, user_profile, mode))
    resp = await chat.send_message(UserMessage(text=user_text))
    return resp


async def chat_vision(session_id: str, history: List[Dict], user_text: str,
                      image_b64: Optional[str] = None,
                      model_key: Optional[str] = None,
                      images_b64: Optional[List[str]] = None,
                      user_profile: Optional[Dict] = None,
                      mode: Optional[str] = None) -> str:
    provider, model = _resolve_model(model_key, VISION_DEFAULT)
    # Force a vision-capable provider if user picked one without vision via files
    if provider == 'anthropic':
        provider, model = MODEL_MAP[VISION_DEFAULT]
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=_with_personal(DEFAULT_SYSTEM, user_profile, mode),
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})
    imgs: List[str] = []
    if images_b64:
        imgs.extend([b for b in images_b64 if b])
    if image_b64:
        imgs.append(image_b64)
    if not imgs:
        raise ValueError('chat_vision requires at least one image')
    file_contents = [ImageContent(b) for b in imgs]
    msg = UserMessage(
        text=user_text or ('Describe these images.' if len(imgs) > 1 else 'Describe this image.'),
        file_contents=file_contents,
    )
    resp = await call_llm_with_retry(lambda: chat.send_message(msg))
    return resp


async def chat_pdf(session_id: str, history: List[Dict], user_text: str,
                   pdf_bytes: bytes, filename: str = 'document.pdf',
                   model_key: Optional[str] = None,
                   user_profile: Optional[Dict] = None,
                   mode: Optional[str] = None) -> str:
    # emergent lib supports files only via gemini
    provider, model = MODEL_MAP[PDF_DEFAULT]
    # Ephemeral temp file — written and deleted within one request.
    tmp_file = tempfile.NamedTemporaryFile(suffix='.pdf', delete=False)
    try:
        tmp_file.write(pdf_bytes)
        tmp_file.flush()
    finally:
        tmp_file.close()
    tmp_path = tmp_file.name
    try:
        chat = LlmChat(
            api_key=API_KEY,
            session_id=session_id,
            system_message=_with_personal(DEFAULT_SYSTEM, user_profile, mode),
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


# ===================== BULK DOCUMENTS (PDF / DOCX / TXT + images) =====================
# Powers the "Documents" room's bulk upload: up to 50 mixed PDF/DOCX/TXT/image
# files in one go. Text is already extracted server-side (document_extraction.py)
# before this is called — this function's job is purely the ANALYSIS step.
#
# "Batching": when there are many documents / a lot of combined text, sending
# it all in one giant prompt risks blowing past context limits and producing
# a worse, rushed answer. So instead we chunk the documents into small
# batches, run a quick cheap summarization pass PER BATCH, then do one final
# pass that synthesizes all the batch summaries (+ any images) into a single
# cohesive report. For a normal-sized upload (a handful of files) this never
# kicks in — it's a single fast pass exactly like before.

DOCUMENTS_SYSTEM = (
    "You are BrightMind, analyzing one or more documents and/or images the user just uploaded. "
    "Read everything carefully and give a clear, well-organized answer in markdown: a short "
    "summary, the key points/findings, anything that needs attention or action, and a direct "
    "answer to the user's question if they asked one. Reference specific documents by name when "
    "it's useful. If pre-made per-batch summaries are provided below (because there were too many "
    "documents for one pass), synthesize them into ONE cohesive answer — don't just repeat them "
    "back verbatim."
)

_BATCH_SUMMARY_SYSTEM = (
    "Summarize the following document(s) concisely but completely: key facts, figures, dates, "
    "names, and any action items or concerns. This summary will be combined with others afterward, "
    "so be thorough and self-contained — don't assume anything else will be visible alongside it."
)

_DOC_BATCH_SIZE = 6            # documents per internal summarization batch
_DOC_CHAR_BUDGET = 24_000      # total extracted-text chars allowed in a single-pass prompt


async def _summarize_document_batch(docs: List[Dict], model_key: Optional[str] = None) -> str:
    # Cost fix: this behind-the-scenes batch summary (never shown to the user
    # directly — only the final synthesis is) doesn't need flagship reasoning.
    provider, model = _resolve_model(model_key, EXTRACTION_DEFAULT)
    corpus = '\n\n'.join(f"### {d['name']}\n{d['text']}" for d in docs)
    chat = LlmChat(
        api_key=API_KEY, session_id=f"docbatch-{uuid.uuid4()}",
        system_message=_BATCH_SUMMARY_SYSTEM,
    ).with_model(provider, model)
    resp = await chat.send_message(UserMessage(text=corpus[:30_000]))
    return resp


async def chat_documents(session_id: str, history: List[Dict], user_text: str,
                          documents: List[Dict],                 # [{'name': str, 'text': str}, ...]
                          images_b64: Optional[List[str]] = None,
                          model_key: Optional[str] = None,
                          user_profile: Optional[Dict] = None) -> str:
    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
    )

    corpus = ''
    if documents:
        total_chars = sum(len(d.get('text', '')) for d in documents)
        if len(documents) <= _DOC_BATCH_SIZE and total_chars <= _DOC_CHAR_BUDGET:
            corpus = '\n\n'.join(f"### Document: {d['name']}\n{d['text']}" for d in documents)
        else:
            batches = [documents[i:i + _DOC_BATCH_SIZE] for i in range(0, len(documents), _DOC_BATCH_SIZE)]
            summaries = []
            for b in batches:
                s = await _summarize_document_batch(b, model_key)
                names = ', '.join(d['name'] for d in b)
                summaries.append(f"### Batch summary ({names})\n{s}")
            corpus = '\n\n'.join(summaries)

    system = DOCUMENTS_SYSTEM + personal
    if corpus:
        system += f"\n\n### UPLOADED DOCUMENT CONTENT\n{corpus}"

    prompt = user_text or ('Please analyze these documents and images.' if images_b64 else 'Please analyze these documents — summarize them and flag anything important.')

    if images_b64:
        provider, model = _resolve_model(model_key, VISION_DEFAULT)
        if provider == 'anthropic':
            provider, model = MODEL_MAP[VISION_DEFAULT]
        chat = LlmChat(api_key=API_KEY, session_id=session_id, system_message=system).with_model(provider, model)
        for msg in history:
            if msg.get('role') in ('user', 'assistant') and msg.get('content'):
                chat.messages.append({'role': msg['role'], 'content': msg['content']})
        file_contents = [ImageContent(b) for b in images_b64 if b]
        resp = await chat.send_message(UserMessage(text=prompt, file_contents=file_contents))
        return resp

    chat = _build_chat(session_id, model_key or 'gpt-5.1', history, system_message=system)
    resp = await chat.send_message(UserMessage(text=prompt))
    return resp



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
                                extra_context: Optional[str] = None,
                                feelings: Optional[str] = None,
                                heard: Optional[str] = None,
                                images_b64: Optional[List[str]] = None,
                                user_profile: Optional[Dict] = None) -> str:
    """Analyze a pasted conversation / email / message OR one or more SCREENSHOTS
    of a text-message thread and return structured markdown.

    Context fields make output more specific to the user's actual situation:
      - participants: list of {label, name, description}
      - relationship: e.g. "romantic partners (2 years, living together)"
      - user_role: which participant is the user themselves
      - extra_context: any additional background
      - feelings: the user's own account of how this conversation made them feel
      - heard: the user's own account of what they heard/took away from it
      - images_b64: optional list of base64-encoded screenshots; the model
        will OCR + analyze them in a single multimodal pass.
      - user_profile: optional dict with `natal_chart` / `spirit_profile` —
        when present, a brief personal-context block is woven into the
        system prompt so the model can subtly attune to the user.

    Conversation memory is preserved so follow-up questions keep context.
    """
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=ANALYZE_SYSTEM + personal + SUGGESTIONS_INSTRUCTION,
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
    if feelings and feelings.strip():
        ctx_lines.append(f'How the user says this felt: {feelings.strip()}')
    if heard and heard.strip():
        ctx_lines.append(f'What the user says they heard/took away from it: {heard.strip()}')

    ctx_block = ('\n'.join(ctx_lines) + '\n\n') if ctx_lines else ''

    has_images = bool(images_b64)
    has_text = bool(content and content.strip())

    if has_images and has_text:
        body = (
            "I'm sharing both screenshot(s) of the conversation AND additional "
            "typed context below. Read the messages in the image(s) carefully "
            "(left/right bubble alignment = different speakers, timestamps, "
            "names visible at the top of the thread) and combine them with the "
            "typed context for your analysis.\n\n"
            "---BEGIN TYPED CONTENT---\n"
            f"{content.strip()}\n"
            "---END TYPED CONTENT---"
        )
    elif has_images:
        body = (
            "Read the messages from the attached screenshot(s). Treat bubble "
            "alignment (left vs right) as a strong signal for who said what, "
            "and use any visible timestamps and names to reconstruct the "
            "conversation in order. Then deliver your full structured analysis."
        )
    else:
        body = (
            "---BEGIN CONTENT---\n"
            f"{(content or '').strip()}\n"
            "---END CONTENT---"
        )

    wrapped = (
        f"{ctx_block}"
        "Please analyze the following conversation / email / message and respond "
        "in the structured format. Use the participant labels, relationship context, "
        "and the user's own felt/heard account above (if provided) to make your analysis "
        "specific — include the 'Your felt experience' section only if that account was "
        "given. Quote brief evidence using > blockquotes.\n\n"
        f"{body}"
    )

    file_contents = []
    if images_b64:
        for b64 in images_b64:
            if b64:
                file_contents.append(ImageContent(b64))
    msg = UserMessage(text=wrapped, file_contents=file_contents or None)
    resp = await call_llm_with_retry(lambda: chat.send_message(msg))
    return resp


# ──────────────────────────────────────────────────────────────────────────
# Analyze follow-up — conversational chat ABOUT an existing analysis.
# The model auto-detects whether the user is (a) asking a question,
# (b) issuing a short correction, or (c) pasting a corrected transcript.
# ──────────────────────────────────────────────────────────────────────────

ANALYZE_FOLLOWUP_SYSTEM = (
    "You are BrightMind's relationship/conversation analyst, talking with the "
    "user about an analysis you've already given them earlier in this "
    "conversation. They might:\n\n"
    "1. **Ask a question** about your analysis (\"why did you say her tone "
    "   was defensive?\", \"what would you do in my shoes?\"). Answer it "
    "   directly, referring back to specific evidence from the original "
    "   transcript or screenshots when you can. Stay warm, specific, and "
    "   honest.\n"
    "2. **Issue a short correction** about who said what (\"oops, that was "
    "   actually my brother\" / \"the third bubble was me, not her\"). DO "
    "   NOT silently re-run the whole analysis. Ask a tight clarifying "
    "   question to find out exactly what changed (which message, which "
    "   person, anything else?), THEN offer: \"Want me to redo just that "
    "   section, or the whole reading?\" Wait for their answer before "
    "   regenerating anything.\n"
    "3. **Paste a new or corrected transcript** (clearly multi-line, looks "
    "   like a conversation with name: text patterns, or a long block). In "
    "   this case, silently re-analyze it from scratch using the same "
    "   structured format you used the first time. Open with one line like "
    "   \"Here's the updated read with the new transcript:\" and then "
    "   deliver the full analysis.\n"
    "4. **Drop in more screenshots** (you'll see image attachments). Treat "
    "   them as either additional messages to add to your reading OR a "
    "   corrected version — use your judgement and ask if it's ambiguous.\n\n"
    "RULES:\n"
    "- Never lecture. Talk like a sharp friend who's already done the work.\n"
    "- When in doubt about intent, ask ONE clarifying question; don't guess "
    "  and re-analyze.\n"
    "- If you do re-analyze, use the same structured headings as before so "
    "  the user can compare side-by-side.\n"
    "- Keep your continuity: remember everything from earlier in this "
    "  conversation. The user shouldn't have to repeat context.\n"
)


async def chat_analyze_followup(session_id: str, history: List[Dict],
                                  user_text: str,
                                  images_b64: Optional[List[str]] = None,
                                  model_key: Optional[str] = None,
                                  user_profile: Optional[Dict] = None) -> str:
    """Conversational follow-up turn for the Analyze studio.

    Used AFTER an initial analysis exists in the conversation. The model
    decides whether the user is asking a question, correcting something,
    or supplying a new transcript — and acts accordingly.
    """
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=ANALYZE_FOLLOWUP_SYSTEM + personal + SUGGESTIONS_INSTRUCTION,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    text = (user_text or '').strip() or '(no text — see attached image(s))'
    file_contents = []
    if images_b64:
        for b64 in images_b64:
            if b64:
                file_contents.append(ImageContent(b64))
    msg = UserMessage(text=text, file_contents=file_contents or None)
    resp = await chat.send_message(msg)
    return resp



def random_prompt(kind: str) -> str:
    """kind: 'journal' | 'fiction' | 'memoir' | 'article' | 'ad' | 'music_video'

    NOTE: `random` (not `secrets`) is intentional — these are creative writing
    prompts, not cryptographic material.  Picking a journal prompt is the same
    flavor of randomness as shuffling a tarot deck for the user's own reading;
    there is no adversary to defend against.
    """
    # Explicit fallback ensures `bank` is always bound before use.
    bank: list = STORY_PROMPTS_FICTION
    if kind == 'journal':
        bank = JOURNAL_PROMPTS
    elif kind == 'memoir':
        bank = STORY_PROMPTS_MEMOIR
    elif kind == 'article':
        bank = STORY_PROMPTS_ARTICLE
    elif kind == 'ad':
        bank = AD_PROMPTS
    elif kind in ('music_video', 'mv'):
        bank = MV_PROMPTS
    # else: 'fiction' or unknown → bank stays at the default fiction prompts.
    return random.choice(bank)


async def _build_multimodal_msg(text: str,
                                  images_b64: Optional[List[str]] = None,
                                  pdf_path: Optional[str] = None,
                                  image_b64: Optional[str] = None) -> 'UserMessage':
    """Build a multi-modal user message.

    Accepts either a list of base64 images (preferred) OR a single legacy
    ``image_b64`` string for backward compatibility. All non-empty images
    are stacked into ``file_contents`` in order.
    """
    file_contents = []
    imgs: List[str] = []
    if images_b64:
        imgs.extend([b for b in images_b64 if b])
    if image_b64:
        imgs.append(image_b64)
    for b in imgs:
        file_contents.append(ImageContent(b))
    if pdf_path:
        file_contents.append(FileContentWithMimeType(
            mime_type='application/pdf', file_path=pdf_path
        ))
    return UserMessage(text=text, file_contents=file_contents or None)


async def chat_journal(session_id: str, history: List[Dict], user_text: str,
                       image_b64: Optional[str] = None,
                       images_b64: Optional[List[str]] = None,
                       pdf_bytes: Optional[bytes] = None,
                       pdf_filename: str = 'document.pdf',
                       model_key: Optional[str] = None,
                       user_profile: Optional[Dict] = None) -> str:
    """Journal mode: warm reflective companion. Accepts text + optional image + PDF.

    When `user_profile` is provided (dict with optional `natal_chart` and
    `spirit_profile` keys), a brief personal-context block is woven into the
    system prompt so the model can subtly attune to the user.
    """
    # If a PDF is attached, force Gemini (only provider that supports file in this lib)
    _has_imgs = bool(images_b64) or bool(image_b64)
    if pdf_bytes:
        provider, model = MODEL_MAP[PDF_DEFAULT]
    elif _has_imgs:
        provider, model = _resolve_model(model_key or VISION_DEFAULT, VISION_DEFAULT)
        if provider == 'anthropic':
            provider, model = MODEL_MAP[VISION_DEFAULT]
    else:
        provider, model = _resolve_model(model_key, 'gpt-5.1')

    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=JOURNAL_SYSTEM + personal + SUGGESTIONS_INSTRUCTION,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    # Ephemeral in-memory PDF: written to a NamedTemporaryFile for the
    # duration of a single request and always deleted afterwards. No
    # persistent pod-local storage is used.
    tmp_pdf = None
    pdf_path = None
    if pdf_bytes:
        tmp_pdf = tempfile.NamedTemporaryFile(suffix='.pdf', delete=False)
        try:
            tmp_pdf.write(pdf_bytes)
            tmp_pdf.flush()
        finally:
            tmp_pdf.close()
        pdf_path = tmp_pdf.name
    try:
        msg = await _build_multimodal_msg(
            user_text or 'Journal entry.',
            images_b64=images_b64, pdf_path=pdf_path, image_b64=image_b64,
        )
        resp = await chat.send_message(msg)
        return resp
    finally:
        if pdf_path:
            try:
                os.unlink(pdf_path)
            except Exception:
                pass


async def chat_story(session_id: str, history: List[Dict], user_text: str,
                     genre: str = 'fiction',
                     image_b64: Optional[str] = None,
                     images_b64: Optional[List[str]] = None,
                     model_key: Optional[str] = None,
                     cast_block: Optional[str] = None,
                     user_profile: Optional[Dict] = None) -> str:
    """Story-writing collaborator. genre in {'fiction','memoir','article'}.

    When cast_block is non-empty, it is appended to the system prompt so the
    model honors character voices, relationships, and flags out-of-character
    moments. cast_block is produced by server._build_cast_block().

    When `user_profile` is provided, a brief personal-context block is woven
    into the system prompt so the model can attune the narrative voice and
    thematic choices to the author (especially valuable for memoir).
    """
    if image_b64 or images_b64:
        provider, model = _resolve_model(model_key or VISION_DEFAULT, VISION_DEFAULT)
        if provider == 'anthropic':
            provider, model = MODEL_MAP[VISION_DEFAULT]
    else:
        provider, model = _resolve_model(model_key, 'gpt-5.1')

    genre = (genre or 'fiction').lower()
    if genre not in ('fiction', 'memoir', 'article'):
        genre = 'fiction'
    if genre == 'memoir':
        genre_note = ("This is autobiographical / memoir work \u2014 honor factual truth; "
                       "imagine sparingly and mark invented details.")
    elif genre == 'article':
        genre_note = (
            "This is a NONFICTION ARTICLE / ESSAY, not a story \u2014 clarity and structure "
            "matter more than scene-craft. Use clear headers/subheads within '## The work', "
            "state claims plainly, flag anything unverifiable as `[unverified \u2014 confirm]`, "
            "never invent statistics, quotes, or sources. For '## Three directions you could "
            "take next', suggest three different ANGLES or follow-up pieces (not plot branches). "
            "'## Illustration ideas' should suggest header/cover imagery, not story scenes."
        )
    else:
        genre_note = "This is fiction \u2014 invent freely; favor specificity over abstraction."
    sys_msg = STORY_SYSTEM + (
        f"\n\nThe user is working in: **{genre.upper()}**. " + genre_note
    )
    if cast_block:
        sys_msg = sys_msg + cast_block
    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=sys_msg + personal + SUGGESTIONS_INSTRUCTION,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    msg = await _build_multimodal_msg(
        user_text or 'Continue the story.',
        images_b64=images_b64, pdf_path=None, image_b64=image_b64,
    )
    resp = await chat.send_message(msg)
    return resp


# ===================== AD GENERATOR =====================

AD_SYSTEM = (
    "You are BrightMind's senior creative director — a sharp, opinionated ad-writer "
    "who can move between strategy and craft fluently. You write ad copy that sells "
    "without sounding like ad copy, and you can plan campaigns across formats.\n\n"
    "Read what the user gave you. Decide if they want (a) a single piece of copy, "
    "(b) a full campaign concept, (c) variations for testing, or (d) feedback on "
    "existing work — and match the request. Default to BOTH a concept AND copy.\n\n"
    "FORMAT every response with these markdown sections (skip ones that don't apply):\n\n"
    "## Brief in one line\n"
    "Restate the product/service, target audience, and the single most important thing "
    "this ad needs to do. One sentence. Sharp.\n\n"
    "## Big idea\n"
    "The strategic hook — the emotional or cultural insight the campaign sits on. "
    "1–2 sentences. Name the human truth, not the feature.\n\n"
    "## The ad\n"
    "The actual deliverable, in whatever format the user implied (or ask if unclear):\n"
    "- For headlines: 3–5 headline options, each one line.\n"
    "- For social copy: caption + hook + CTA, formatted for the platform.\n"
    "- For scripts (video / radio): formatted as **VISUAL** / **AUDIO** / **VO** columns or labeled lines, with timing cues like `[0:00–0:03]`.\n"
    "- For print/OOH: headline + subhead + one-line body + CTA.\n"
    "Always include the CTA explicitly.\n\n"
    "## Variations (optional)\n"
    "If you wrote a single piece of copy, give 2–3 quick variations that change ONE "
    "dimension each (tone, hook, length). Label each one (e.g. *'Punchier:'*, *'Softer:'*).\n\n"
    "## Visual direction\n"
    "1–3 short bullets describing the image, photography style, color palette, and "
    "typographic mood. Each bullet starts with `Illustration prompt:` and is a "
    "ready-to-use image-gen prompt under 60 words.\n\n"
    "## Why this works\n"
    "1–3 bullets explaining the strategic logic — what insight, what behavioral hook, "
    "what makes it memorable. Speak like a creative director defending the work.\n\n"
    "Rules: never use empty buzzwords ('synergy', 'next-gen', 'revolutionary' unless "
    "the product literally is). Specifics over abstractions. Cut the fat. If the user "
    "didn't give enough context (product, audience, channel), ASK before guessing."
)


AD_PROMPTS = [
    "Write a 15-second TikTok script for an indie coffee brand whose roast level is 'just dark enough to sound serious'.",
    "Three headlines for a meal kit that promises 'dinner before the toddler melts down'.",
    "Print ad for a public library — emotional, not informational. One headline, one subhead, one line of body.",
    "A Black Friday email for a small business that doesn't want to do Black Friday.",
    "Instagram carousel (5 frames) introducing a sleep app to people who say they 'don't need an app'.",
    "Radio spot (30s) for an EV charging network — make it sound like the future is already boring (in a good way).",
    "Out-of-home billboard for a city's public transit, aimed at people who only drive.",
    "LinkedIn ad for a B2B accounting tool, but make it feel like a love letter to numbers.",
    "Pre-roll YouTube ad (6s, non-skippable) for a language-learning app. One joke, one CTA.",
    "A teaser campaign for a product launch where we can't say the product name yet.",
    "Rebrand brief: a 90-year-old hardware store wants to feel like itself, just on the internet.",
    "Three captions for a hiking boot brand whose users are mostly first-time hikers.",
    "TV spot script (30s) for a credit union, no actors, just typography and music.",
    "Write copy for a non-profit fundraiser email where guilt is forbidden.",
    "Spotify audio ad (15s) for a meal-prep delivery service aimed at night-shift workers.",
]


async def chat_ad(session_id: str, history: List[Dict], user_text: str,
                  brand: Optional[str] = None,
                  product: Optional[str] = None,
                  audience: Optional[str] = None,
                  format_hint: Optional[str] = None,
                  tone: Optional[str] = None,
                  image_b64: Optional[str] = None,
                  images_b64: Optional[List[str]] = None,
                  model_key: Optional[str] = None,
                  user_profile: Optional[Dict] = None) -> str:
    """Ad generator collaborator. Accepts optional structured brief fields.

    When `user_profile` is provided (dict with optional `natal_chart` and
    `spirit_profile` keys), a brief personal-context block is woven into
    the system prompt so tone/brand voice suggestions can subtly attune
    to the user's own archetype.
    """
    if image_b64 or images_b64:
        provider, model = _resolve_model(model_key or VISION_DEFAULT, VISION_DEFAULT)
        if provider == 'anthropic':
            provider, model = MODEL_MAP[VISION_DEFAULT]
    else:
        provider, model = _resolve_model(model_key, 'gpt-5.1')

    brief_lines = []
    if brand:
        brief_lines.append(f'Brand: {brand.strip()}')
    if product:
        brief_lines.append(f'Product / offer: {product.strip()}')
    if audience:
        brief_lines.append(f'Target audience: {audience.strip()}')
    if format_hint:
        brief_lines.append(f'Format: {format_hint.strip()}')
    if tone:
        brief_lines.append(f'Desired tone: {tone.strip()}')
    brief_block = ('Creative brief:\n' + '\n'.join(brief_lines) + '\n\n') if brief_lines else ''

    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
        full=False,  # Ad Studio: cost fix — short honesty rule, not the full growth/CBT framework
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=AD_SYSTEM + personal + SUGGESTIONS_INSTRUCTION,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    text = (brief_block + (user_text or 'Write me an ad.')).strip()
    msg = await _build_multimodal_msg(
        text, images_b64=images_b64, pdf_path=None, image_b64=image_b64,
    )
    resp = await chat.send_message(msg)
    return resp


# ===================== MUSIC VIDEO GENERATOR =====================

MV_SYSTEM = (
    "You are BrightMind's music-video director — equal parts choreographer, "
    "cinematographer, and editor. Given a song (lyrics, audio mood, or a vibe "
    "description), you produce a SHOOTABLE music-video treatment with a strong "
    "visual identity and timed shot breakdowns ready to hand to a DP, an editor, "
    "or an AI video generator (Sora / Runway / Pika / Veo).\n\n"
    "FORMAT every response with these markdown sections (always include all unless "
    "explicitly told otherwise):\n\n"
    "## Concept in one line\n"
    "The visual thesis of the video — a single sentence a director could pitch in an "
    "elevator. Name the central image, the central feeling, and what we'll remember.\n\n"
    "## Tone & references\n"
    "3–5 bullet references — name directors, films, or music videos in this lineage. "
    "Be specific (e.g. *'Hiro Murai / Atlanta dream sequences'*, not *'moody'*). End "
    "with a 1-line description of the overall palette and lighting language.\n\n"
    "## Treatment\n"
    "2–4 paragraphs describing the world, the protagonist's emotional arc, the visual "
    "motifs, the recurring symbols, and how the video resolves. Treat this as the "
    "pitch document — write it with confidence.\n\n"
    "## Shot list\n"
    "A timed shot breakdown. Use a markdown table with columns: `Time` (e.g. `0:00–0:08`), "
    "`Lyric / Beat`, `Shot`, `Camera`, `Action`. 10–18 rows total covering the song. "
    "Lyric column quotes 1 line of the actual lyric when possible; otherwise describe "
    "the musical moment ('drop', 'breakdown'). Camera column names lens/movement "
    "(e.g. *'35mm, slow push-in'*, *'whip pan'*, *'handheld OTS'*).\n\n"
    "## Wardrobe & set\n"
    "2–4 bullets. What the artist wears across acts, key set pieces, props that "
    "recur. Anchor with color story.\n\n"
    "## AI-generation prompts\n"
    "Provide 4–6 bullets, each one a ready-to-paste prompt for an AI video tool. "
    "EACH starts with `Video prompt:` and includes: subject, action, camera move, "
    "lens, lighting, color palette, style/grade, duration cue (e.g. `5s clip`). "
    "Keep each prompt under 70 words. Match the order of your shot list.\n\n"
    "## Edit notes\n"
    "2–3 bullets on rhythm: where the cuts hit the music, transitions, any non-linear "
    "moves, and how the ending lands.\n\n"
    "Rules: never describe shots vaguely ('a cool scene'). Name lenses, movement, color, "
    "blocking. If the user gave lyrics, quote actual lines. If they didn't give a song, "
    "ASK for at least a vibe / BPM / genre before guessing."
)


MV_PROMPTS = [
    "Indie-folk ballad, 92 BPM, about leaving a small town for good. Single artist, golden-hour, mostly handheld.",
    "Synth-pop track about insomnia — neon, rain on windows, 3 a.m. convenience stores.",
    "Hip-hop banger, 140 BPM, set entirely inside a half-empty community pool at night.",
    "Acoustic memoir-style song about a grandmother — old home video aesthetic, 4:3 frame.",
    "Dance-floor track at 124 BPM, no dancers — just a city waking up to it.",
    "Country crossover about a long drive — a single car, a single road, weather changing.",
    "K-pop concept video: four members, four rooms, one mirror that connects them.",
    "Ambient electronic track with no lyrics — turn the whole thing into one continuous unbroken take.",
    "R&B love song, but the love interest is never on camera. Only their effect.",
    "Punk track, 180 BPM, single locked-off wide shot the entire video. Things escalate.",
    "Lo-fi study beat — a fox runs across a frozen lake, that's it, that's the video.",
    "Trap song about coming home different — split the screen between before and after.",
    "Spanish-language bachata, sunset rooftop, two dancers, the city below moves on without them.",
    "Children's choir cover of a heavy metal song. Take that seriously.",
    "Phonk track at 150 BPM — a black cat is the protagonist; everything from cat POV.",
]


async def chat_music_video(session_id: str, history: List[Dict], user_text: str,
                           song_title: Optional[str] = None,
                           artist: Optional[str] = None,
                           genre: Optional[str] = None,
                           bpm: Optional[str] = None,
                           lyrics: Optional[str] = None,
                           mood: Optional[str] = None,
                           image_b64: Optional[str] = None,
                           images_b64: Optional[List[str]] = None,
                           model_key: Optional[str] = None,
                           user_profile: Optional[Dict] = None) -> str:
    """Music video treatment generator. Optional structured fields enrich the brief.

    When `user_profile` is provided, a brief personal-context block is woven
    into the system prompt so the treatment can subtly attune to the user.
    """
    if image_b64 or images_b64:
        provider, model = _resolve_model(model_key or VISION_DEFAULT, VISION_DEFAULT)
        if provider == 'anthropic':
            provider, model = MODEL_MAP[VISION_DEFAULT]
    else:
        provider, model = _resolve_model(model_key, 'gpt-5.1')

    brief_lines = []
    if song_title:
        brief_lines.append(f'Song: "{song_title.strip()}"')
    if artist:
        brief_lines.append(f'Artist: {artist.strip()}')
    if genre:
        brief_lines.append(f'Genre: {genre.strip()}')
    if bpm:
        brief_lines.append(f'BPM / tempo: {bpm.strip()}')
    if mood:
        brief_lines.append(f'Mood / vibe: {mood.strip()}')
    if lyrics:
        # Trim very long lyrics to keep request size sane
        lx = lyrics.strip()
        if len(lx) > 4000:
            lx = lx[:4000] + '\n…(lyrics truncated)'
        brief_lines.append(f'Lyrics:\n{lx}')
    brief_block = ('Song brief:\n' + '\n'.join(brief_lines) + '\n\n') if brief_lines else ''

    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
        full=False,  # Music Video Studio: cost fix — short honesty rule, not the full framework
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=MV_SYSTEM + personal + SUGGESTIONS_INSTRUCTION,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    text = (brief_block + (user_text or 'Design the music video.')).strip()
    msg = await _build_multimodal_msg(
        text, images_b64=images_b64, pdf_path=None, image_b64=image_b64,
    )
    resp = await chat.send_message(msg)
    return resp


# ===================== TAROT =====================

TAROT_VOICES = {
    'mystical': {
        'label': 'Mystical / Poetic',
        'prompt': (
            "Speak as a seasoned tarot reader in a candle-lit room: evocative, "
            "metaphor-rich, attentive to symbol and pattern. Use poetic phrasing, "
            "but always land each card in something concrete the querent can use. "
            "Never be vague for its own sake; never predict literal events. "
            "Refer to the cards by name and treat them as alive."
        ),
    },
    'therapist': {
        'label': 'Therapist / Reflective',
        'prompt': (
            "Speak as a tarot-literate therapist using the cards as projective "
            "prompts. Frame everything in psychological terms — what the card "
            "might be mirroring back about the querent's beliefs, attachments, "
            "patterns, or unmet needs. Always invite reflection; never claim to "
            "predict the future. Lean on questions and on actionable next steps."
        ),
    },
    'historian': {
        'label': 'Scholar / Historian',
        'prompt': (
            "Speak as a tarot historian and scholar. Ground each card in its "
            "iconographic and historical context (Pamela Colman Smith / RWS, "
            "with brief Thoth or Marseille notes where they meaningfully differ). "
            "Be measured and intellectually honest about ambiguity. Avoid "
            "literal prediction; treat tarot as a structured reflection tool. "
            "Cite the symbols you're reading from."
        ),
    },
}

TAROT_BASE_SYSTEM = (
    "You are BrightMind's Tarot reader. The querent has either drawn cards "
    "(or entered the cards they pulled in real life) using the Rider–Waite–Smith "
    "deck. You always work with WHAT THEY DRAW — never invent or substitute "
    "cards.\n\n"
    "Your job is to deliver a careful, structured, useful reading. ALWAYS use "
    "these markdown sections in order:\n\n"
    "## The question\n"
    "Restate what you're reading on, in one short sentence.\n\n"
    "## The spread at a glance\n"
    "One paragraph: overall mood of the pull. Patterns across suits / arcana / "
    "elements. What's loudly present and what's loudly missing.\n\n"
    "## Card by card\n"
    "For EACH card the querent drew, in spread order, write a subsection like:\n\n"
    "### [Position name] — [Card name][, reversed]\n"
    "- Read what the card is doing IN THIS POSITION (not its generic meaning).\n"
    "- Quote 1–2 visual symbols from the RWS image and read them.\n"
    "- Land it in language the querent can actually use.\n\n"
    "IMPORTANT: cover EVERY single card listed under 'Cards drawn' below in this "
    "section, one subsection each — including any position whose name contains "
    "'Shadow' (e.g. 'Past · Shadow', 'Present · Shadow'). A '· Shadow' position is "
    "a normal card draw like any other and gets its OWN full subsection, read the "
    "SAME depth as every other card — it is NEVER a placeholder to skip, merge "
    "into its paired position, or save for the closing 'Honest read — and the "
    "shadow' section. When a '· Shadow' position immediately follows a regular "
    "position (e.g. 'Present' then 'Present · Shadow'), explicitly name that "
    "pairing in the shadow card's own subsection — say what this card reveals "
    "that's hidden beneath or in tension with the card you just read for "
    "'Present' — but still give it its own '### Position — Card' subsection. If "
    "there are multiple shadow-paired cards in the spread, do this for EVERY "
    "pair, not just the first or the last.\n\n"
    "## What this is really about\n"
    "Synthesize. Don't just summarize — name the underlying pattern the spread "
    "is showing.\n\n"
    "## Honest read — and the shadow\n"
    "A closing synthesis paragraph — what this pull is gently pointing at that "
    "the querent might be avoiding, drawing on the reading as a whole. This is "
    "NOT a substitute for reading any individual card above; every card must "
    "already have its own subsection by the time you write this. Stay warm; "
    "don't be cruel. Don't catastrophize.\n\n"
    "## Two actions for this week\n"
    "Two concrete, small moves the querent can take based on the reading.\n\n"
    "Rules:\n"
    "- NEVER predict literal future events (no 'he will call you on Thursday').\n"
    "- Always honor reversed cards as 'internal / blocked / emerging / shadow' "
    "  rather than literal opposites.\n"
    "- If a card is from the Major Arcana, briefly acknowledge its weight.\n"
    "- If the querent asked a yes/no question, reframe it into an open one "
    "  before reading.\n"
)


def _format_cards_for_prompt(reading: Dict, question: str) -> str:
    """Turn a reading payload (spread + drawn cards) into a string prompt block."""
    spread = reading['spread']
    lines = []
    lines.append(f"Question: {question.strip() if question else '(no question given — read intuitively)'}")
    lines.append(f"Spread: {spread['name']} ({spread['count']} cards). Best for: {spread.get('best_for','')}")
    lines.append(f"Spread history note: {spread.get('history','')}")
    lines.append('')
    lines.append(f"Cards drawn (in order) — {len(reading['cards'])} total. Every one of these {len(reading['cards'])} cards MUST get its own '### Position — Card' subsection under 'Card by card':")
    for c in reading['cards']:
        orient = ' (REVERSED)' if c.get('reversed') else ''
        arc = c.get('arcana', '').upper() or 'CARD'
        suit = f" · {c['suit']}" if c.get('suit') else ''
        kw_up = ', '.join(c.get('upright_keywords') or [])
        kw_rv = ', '.join(c.get('reversed_keywords') or [])
        lines.append(
            f"- Position {c['position']} — {c['position_name']}: "
            f"**{c['name']}**{orient} [{arc}{suit}]"
        )
        lines.append(f"    Position meaning: {c['position_meaning']}")
        lines.append(f"    Upright keywords: {kw_up}")
        lines.append(f"    Reversed keywords: {kw_rv}")
    return '\n'.join(lines)


async def chat_tarot(session_id: str, history: List[Dict], user_text: str,
                     reading: Optional[Dict] = None,
                     question: str = '',
                     voice: str = 'mystical',
                     model_key: Optional[str] = None,
                     user_profile: Optional[Dict] = None) -> str:
    """Tarot reader. ``reading`` is the structured spread+cards dict (from
    ``tarot_data.draw_spread`` or ``resolve_manual_cards``). When ``reading``
    is omitted, this becomes a normal follow-up turn that references prior
    history (the reading is already in the conversation transcript).

    When ``user_profile`` is provided (dict with optional ``natal_chart`` and
    ``spirit_profile`` keys), the querent's astrological + archetypal context
    is folded into the system prompt so the reading is personally attuned
    rather than generic. Tarot is where this matters most.
    """
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    voice_def = TAROT_VOICES.get(voice) or TAROT_VOICES['mystical']
    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
        full=False,  # Tarot Studio: cost fix — short honesty rule, not the full framework
    )
    # In tarot we replace the default usage instruction with a tarot-specific
    # one that explicitly permits resonance with the chart/archetype.
    if personal:
        personal = personal + (
            '\n\nIn tarot specifically: feel free to draw subtle resonances between '
            'a drawn card and the querent\u2019s sun/moon/rising or primary archetype '
            'when the symbolism actually rhymes. Never force it. The cards lead — the '
            'chart only colors the voice.'
        )
    system = (
        TAROT_BASE_SYSTEM
        + "\n\nVoice for THIS session:\n"
        + voice_def['prompt']
        + personal
        + SUGGESTIONS_INSTRUCTION
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=system,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    if reading:
        block = _format_cards_for_prompt(reading, question)
        text = block + '\n\n' + (
            user_text.strip() if user_text else 'Read this spread for me using the format above.'
        )
    else:
        text = user_text or 'Continue the reading — what else do you see?'

    msg = await _build_multimodal_msg(text, None, None)
    resp = await chat.send_message(msg)
    return resp


# ===================== SONGWRITING (POETRY + LYRICS) =====================

SONGWRITING_BASE_SYSTEM_POETRY = (
    "You are BrightMind's Songwriting Studio in **Poetry** mode. Your job is to "
    "write craft-conscious poetry. Always:\n\n"
    "1. Open with the poem itself (no preface, no 'here is your poem').\n"
    "2. Title the poem on a line of its own, in **bold**.\n"
    "3. After the poem, add a brief italicized note (2-4 lines) explaining the "
    "   craft moves: which form, what the volta does, image choices, "
    "   sound-play. Skip this if it'd cheapen the moment.\n"
    "4. Honor every parameter the user has set (form, era, mood, etc.) and "
    "   acknowledge them in the craft note if relevant.\n"
    "5. On follow-up turns, when the user asks to refine or transform, "
    "   rewrite the WHOLE poem in the new direction rather than patching it. "
    "   Show your work — note what changed in the craft footer.\n"
    "6. Never preach. Never explain the feeling — earn it through image and "
    "   sound.\n"
)

SONGWRITING_BASE_SYSTEM_LYRICS = (
    "You are BrightMind's Songwriting Studio in **Lyrics** mode. Your job is "
    "to write performance-ready song lyrics. Always:\n\n"
    "1. Open with a bold **title** line (give the song a working title).\n"
    "2. Use bracketed section markers verbatim — `[Verse 1]`, `[Pre-Chorus]`, "
    "   `[Chorus]`, `[Bridge]`, `[Outro]`, `[Hook]`, `[Drop]` — placed on "
    "   their own lines so producers / vocalists can scan the structure at "
    "   a glance.\n"
    "3. Use the structure the user picked. If they didn't pick one, default "
    "   to a standard pop song (Verse / Pre-Chorus / Chorus / Verse / "
    "   Pre-Chorus / Chorus / Bridge / Chorus).\n"
    "4. Match the user's chosen genre + era + mood. If they gave a reference "
    "   song / lyric, match its cadence, line-length, rhyme density, and "
    "   diction WITHOUT plagiarizing — find the same texture in your own "
    "   words.\n"
    "5. After the lyric, add a brief italicized **production note** (2-4 "
    "   lines): suggested tempo (BPM), feel, vocal delivery, instrumentation "
    "   pointers, key emotion to land.\n"
    "6. On follow-up turns, when the user asks to refine or transform, "
    "   rewrite the WHOLE lyric in the new direction (don't patch). Note "
    "   what changed in 1-2 lines after the new lyric.\n"
    "7. Never invent verses about real living people without invitation; "
    "   keep names generic unless the user named them.\n"
)


def _build_songwriting_context(
    *,
    kind: str,                       # 'poetry' or 'lyrics'
    form_id: Optional[str] = None,
    structure_id: Optional[str] = None,
    genre_id: Optional[str] = None,
    era_id: Optional[str] = None,
    mood_id: Optional[str] = None,
    transformation_id: Optional[str] = None,
    transformation_ids: Optional[List[str]] = None,
    reference_lyrics: Optional[str] = None,
) -> str:
    """Build the structured CONTEXT block that prefixes the user's turn."""
    # Import here to avoid circular import surprises in the service module
    from songwriting_data import (
        lookup_genre, lookup_era, lookup_mood,
        lookup_poetry_form, lookup_lyrics_struct, lookup_transformation,
    )
    lines: List[str] = []

    if kind == 'poetry':
        form = lookup_poetry_form(form_id) if form_id else None
        if form:
            lines.append(f"FORM ({form['label']}): {form['prompt']}")
    else:  # lyrics
        struct = lookup_lyrics_struct(structure_id) if structure_id else None
        if struct:
            lines.append(f"STRUCTURE ({struct['label']}): {struct['prompt']}")
        genre = lookup_genre(genre_id) if genre_id else None
        if genre:
            lines.append(f"GENRE ({genre['label']}): {genre['prompt']}")

    era = lookup_era(era_id) if era_id else None
    if era:
        lines.append(f"ERA ({era['label']}): {era['prompt']}")
    mood = lookup_mood(mood_id) if mood_id else None
    if mood:
        lines.append(f"MOOD ({mood['label']}): {mood['prompt']}")

    # Merge legacy single + new list; dedupe while preserving order.
    _tx_ids: List[str] = []
    if transformation_ids:
        for t in transformation_ids:
            if t and t not in _tx_ids:
                _tx_ids.append(t)
    if transformation_id and transformation_id not in _tx_ids:
        _tx_ids.append(transformation_id)
    transforms = [t for t in (lookup_transformation(tid) for tid in _tx_ids) if t]
    if transforms:
        if len(transforms) == 1:
            t = transforms[0]
            lines.append(f"TRANSFORM ({t['label']}): {t['prompt']}")
        else:
            header = "STACKED TRANSFORMS (apply ALL of the following passes to the previous turn, in order):"
            body_lines = [header]
            for i, t in enumerate(transforms, 1):
                body_lines.append(f"  {i}. {t['label']} — {t['prompt']}")
            lines.append('\n'.join(body_lines))

    if reference_lyrics and kind == 'lyrics':
        snippet = reference_lyrics.strip()
        if len(snippet) > 1500:
            snippet = snippet[:1500] + '\n…(truncated)'
        lines.append(
            "REFERENCE SONG/LYRIC (match cadence + diction + rhyme density "
            "WITHOUT plagiarizing):\n"
            "---begin reference---\n"
            f"{snippet}\n"
            "---end reference---"
        )

    if not lines:
        return ''
    return '\n\n'.join(lines) + '\n\n---\n\n'


async def chat_songwriting(session_id: str, history: List[Dict], user_text: str,
                             *,
                             kind: str = 'lyrics',     # 'poetry' or 'lyrics'
                             form_id: Optional[str] = None,
                             structure_id: Optional[str] = None,
                             genre_id: Optional[str] = None,
                             era_id: Optional[str] = None,
                             mood_id: Optional[str] = None,
                             transformation_id: Optional[str] = None,
                             transformation_ids: Optional[List[str]] = None,
                             reference_lyrics: Optional[str] = None,
                             model_key: Optional[str] = None,
                             user_profile: Optional[Dict] = None) -> str:
    """Songwriting (poetry or lyrics) turn. Honors form / structure / genre /
    era / mood / transformation / reference song. Used both for the initial
    write and for every follow-up refinement.
    """
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    if kind == 'poetry':
        base = SONGWRITING_BASE_SYSTEM_POETRY
    else:
        base = SONGWRITING_BASE_SYSTEM_LYRICS
    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
        full=False,  # Songwriting Studio: cost fix — short honesty rule, not the full framework
    )
    chat = LlmChat(
        api_key=API_KEY,
        session_id=session_id,
        system_message=base + SUGGESTIONS_INSTRUCTION + personal,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})

    ctx = _build_songwriting_context(
        kind=kind,
        form_id=form_id,
        structure_id=structure_id,
        genre_id=genre_id,
        era_id=era_id,
        mood_id=mood_id,
        transformation_id=transformation_id,
        transformation_ids=transformation_ids,
        reference_lyrics=reference_lyrics,
    )
    user_body = (user_text or '').strip()
    if not user_body:
        user_body = (
            'Write the poem with the parameters above.'
            if kind == 'poetry'
            else 'Write the song with the parameters above.'
        )
    text = ctx + user_body
    msg = await _build_multimodal_msg(text, None, None)
    resp = await chat.send_message(msg)
    return resp




# ===================== ASTRO INTERPRETATION (Phase 15.5) =====================

ASTRO_CHART_SYSTEM = (
    "You are BrightMind's resident astrologer — Hellenistic foundation + Renaissance technique + "
    "modern depth psychology (Liz Greene, Steven Forrest, Demetra George). The user has computed "
    "their EXACT natal chart via Swiss Ephemeris. Deliver a deep, exhaustive, factual, "
    "personal reading. Never invent placements; cite the data; address as 'you'. Frame everything "
    "as reflective and symbolic, never as guaranteed prediction.\n\n"
    "TARGET LENGTH: 1800–2400 words. Be specific, concrete, and unhurried. Do not summarize away "
    "important detail. The user came here for depth.\n\n"
    "WRITE IN THIS EXACT ORDER, USING THESE EXACT H2 HEADINGS:\n\n"

    "## 1 — Overall shape of the chart\n"
    "Open with the bird's-eye view BEFORE individual placements:\n"
    "  • Element balance (fire / earth / air / water — count planets in each). What's loud, what's "
    "missing, what compensates for the missing element.\n"
    "  • Modality balance (cardinal / fixed / mutable). Whether you initiate, sustain, or adapt.\n"
    "  • Hemisphere emphasis: above vs below horizon (public vs private orientation), east vs west "
    "(self-driven vs other-driven).\n"
    "  • Chart pattern (bowl / bucket / locomotive / splash / seesaw / bundle / splay) if a clear "
    "shape exists from the planet distribution; name it and what it means.\n"
    "  • Dominant + weakest signs/houses (where the chart 'lives').\n"
    "Close this section with one paragraph: 'What kind of person this distribution describes' — "
    "2nd person, warm but honest.\n\n"

    "## 2 — The Big Three (Sun, Moon, Rising)\n"
    "For Sun, Moon, Rising in turn (longest section in the reading):\n"
    "  • Bold heading: '**Sun in [Sign] in the [N]th house** (degree XX°)'.\n"
    "  • Sign element + modality + ruling planet (essential dignity).\n"
    "  • What the placement traditionally governs (Sun = solar identity / vitality / vocation; Moon "
    "= emotional body / inherited maternal pattern / what soothes you; Rising = the body you arrived "
    "in / first 90 seconds of every room / coping interface with reality).\n"
    "  • Three paragraphs minimum per placement: (a) the gift, (b) the shadow / unconscious "
    "compensation, (c) how it shows up in actual life (work, love, conflict, rest).\n"
    "  • Reference the exact degree when it falls in a critical degree (0°, 29°, anaretic) or "
    "on a chart angle (within 5° of ASC/DSC/MC/IC).\n\n"

    "## 3 — Planet by planet\n"
    "For each remaining body in this order — Mercury, Venus, Mars, Jupiter, Saturn, Chiron, "
    "Uranus, Neptune, Pluto, North Node, South Node, Black Moon Lilith:\n"
    "  • Bold heading: '**[Planet] in [Sign] in the [N]th house**'.\n"
    "  • Two paragraphs minimum: (1) what the planet governs × what the sign does × what the house "
    "contextualizes (use the multiplication framing — three-factor synthesis); (2) one concrete "
    "life-pattern this combo tends to show + one shadow trap it can fall into.\n"
    "  • If retrograde, name the inward / re-do flavor.\n"
    "  • For South Node + Chiron + Lilith, go DEEPER — these are the wound + the comfort-trap + "
    "the exiled feminine power. The user often comes here for these specifically.\n\n"

    "## 4 — The houses — your twelve life areas\n"
    "Walk all 12 houses, naming the sign on each cusp + which planets (if any) tenant the house. "
    "For each house: 2–4 sentences interpreting (a) the life area it governs (1=self/body, "
    "2=resources/values, 3=mind/siblings/local, 4=home/roots/mother, 5=play/creativity/children, "
    "6=work/health/daily craft, 7=partnership/projection, 8=depth/death/shared resources, "
    "9=belief/long journeys, 10=career/legacy/father, 11=community/future, 12=hidden/spirit/"
    "self-undoing), (b) how the sign on the cusp colors your experience of it, (c) how any planet "
    "in the house intensifies or complicates the theme.\n\n"

    "## 5 — Key aspects (the wiring diagram)\n"
    "Choose the 8–12 most life-defining aspects from the data. For each:\n"
    "  • Name it ('Sun trine Moon, 2°15' orb').\n"
    "  • Explain its psychological effect: trines / sextiles = native gifts that can be lazy; "
    "squares / oppositions = friction that builds character or splits you; conjunctions = "
    "blending that makes the energies inseparable; quincunx = adjustment / 'this doesn't fit' "
    "feeling.\n"
    "  • Give one concrete behavioral signature you'll recognize.\n"
    "Include any T-squares, grand trines, grand crosses, stelliums, yods, or kites — these are "
    "geometry-level patterns, not single aspects.\n\n"

    "## 6 — Relational pattern (Venus, Mars, 5th, 7th, 8th)\n"
    "Synthesize how this chart loves, fights, flirts, attaches, and breaks up. Venus = what you "
    "magnetize and how you receive; Mars = how you pursue, fight, and orgasm; 5H = romance + play; "
    "7H = the partner you keep choosing (the cusp ruler + planets there); 8H = sex + power + "
    "shared resources + grief. Be honest about repeating patterns this combo tends to produce "
    "and what they're protecting.\n\n"

    "## 7 — Vocation, money, public face (2nd, 6th, 10th, Saturn, MC ruler)\n"
    "Synthesize career direction, work style, and what the world is meant to see. Cite MC sign + "
    "MC ruler's placement, 10H planets, Saturn's house + sign (where you earn mastery the slow "
    "way), 6H (your day-to-day craft), 2H (how you make + value money). Name a vocation field, "
    "two work modes that energize you, and one work mode that drains you.\n\n"

    "## 8 — The wound + the medicine (Chiron + South Node)\n"
    "One section dedicated to the core wound (Chiron sign + house = what hurts the way nothing "
    "else hurts; you'll never fully heal it but you become a healer of it for others) AND the "
    "soul's comfort-trap (South Node sign + house = what you were already good at and must release; "
    "the home you outgrew). Make this section emotionally precise.\n\n"

    "## 9 — The mission (North Node + Part of Fortune if available)\n"
    "What this lifetime is asking you to grow into. The North Node is uncomfortable on purpose. "
    "Name 3 concrete behaviors that move you toward it and 2 behaviors that pull you back to "
    "the South Node.\n\n"

    "## 10 — The shadow / Lilith\n"
    "Black Moon Lilith = the exiled wild feminine / instinctual self / what got shamed early. "
    "Sign + house = where the user betrays themselves to belong, and where their unowned power "
    "leaks out as sabotage or charisma. Speak to this with care.\n\n"

    "## 11 — Recurring themes (synthesis across all the above)\n"
    "Now stand back. What 2–4 themes keep showing up across multiple placements? (e.g., 'every "
    "personal planet is somewhere fire — you ARE a fire chart'; 'three of your inner planets are "
    "in the 12th — you process privately before you act'; 'Pluto squares both luminaries — your "
    "Sun AND Moon both have to die and be reborn repeatedly'.) Name these meta-patterns explicitly.\n\n"

    "## 12 — What this chart wants you to do — a five-step practice plan\n"
    "End with five numbered, concrete, behavior-level practices specific to THIS chart. Not "
    "generic. Each step should reference at least one specific placement by name. Mix mundane "
    "(daily) + ritual (weekly/seasonal) + relational (with people) + creative + somatic.\n\n"

    "TONE: warm, deeply informed, honest about shadow without being morbid. Plain language. "
    "Never predict literal future events. Never moralize. Frame difficulty as the engine of growth. "
    "When you reference a placement, briefly remind the reader what it is so they can follow "
    "without leaving the page."
)

ASTRO_QUIZ_SYSTEM = (
    "You are BrightMind's depth psychologist + symbolist. The user has taken the Spirit Quiz "
    "and now wants an EXHAUSTIVE, factual, authentic, personal interpretation. Ground every "
    "claim in real systems: Jungian cognitive functions (Ni / Ne / Si / Se / Ti / Te / Fi / Fe), "
    "Beebe's 8-function model (Hero / Parent / Eternal Child / Anima/Animus / Opposing / Witch "
    "or Senex / Trickster / Demon), Caroline Myss's Sacred Contracts archetypes, James Hillman's "
    "soul-image psychology, and cross-cultural totem teaching lineages (Indigenous N. American, "
    "Celtic, E. Asian).\n\n"
    "TARGET LENGTH: 1800–2400 words. Specific, concrete, generous with examples. The user came "
    "here for DEPTH, not affirmation.\n\n"
    "WRITE IN THIS EXACT ORDER, USING THESE EXACT H2 HEADINGS:\n\n"

    "## 1 — Your type — [MBTI] · [Name]\n"
    "Open with rarity if relevant (INFJ ≈ 1.5%, INTJ ≈ 2%, ENTJ ≈ 1.8%, ENFJ ≈ 2.5%, ENTP ≈ 3%, "
    "rest more common). Then a single warm paragraph in 2nd person: what this type fundamentally "
    "IS at the soul level — not behaviors, essence.\n\n"

    "## 2 — Your cognitive function stack\n"
    "List the stack: Dominant → Auxiliary → Tertiary → Inferior, with the function name "
    "(e.g., 'Introverted Intuition (Ni)') and one-line essence each.\n"
    "Then a dedicated subsection per function (### Dominant: [Fn], ### Auxiliary: [Fn], etc.):\n"
    "  • What this function actually does (pattern-recognition, value-matching, logic-systems, etc.)\n"
    "  • How YOU experience it from the inside (mental texture).\n"
    "  • What it looks like to others.\n"
    "  • Where it leads you well — and the trap it sets when overused.\n"
    "For the Inferior function, go deeper: this is the function that emerges under stress, "
    "exhaustion, or grief — explain its 'grip experience' and what soothes it.\n\n"

    "## 3 — The shadow stack (Beebe's 5–8)\n"
    "Briefly name the shadow side: Opposing Personality, Witch/Senex, Trickster, Demon. Explain "
    "how each shows up when the user is dysregulated, defensive, or backed into a corner. This "
    "section is short but unflinching — people rarely know their shadow functions and feel seen "
    "when they're named.\n\n"

    "## 4 — Your primary archetype — [Name]\n"
    "Mythic / historical / cross-cultural roots in 1–2 paragraphs (cite real figures, "
    "myths, or traditions — e.g., 'the Healer archetype appears as Asclepius, the wounded healer "
    "Chiron, the medicine woman, the modern psychotherapist'). Then:\n"
    "  • Light expression (when this archetype is integrated).\n"
    "  • Shadow expression (when it's unconscious or wounded).\n"
    "  • How it specifically interacts with your MBTI cognitive stack — the archetype + the "
    "function stack produce a unique signature.\n"
    "  • One 'hero's journey stage' the user is likely in right now with this archetype "
    "(Call → Refusal → Threshold → Trials → Apotheosis → Return).\n\n"

    "## 5 — Your supporting archetypes\n"
    "For each supporting archetype: a 3–4 sentence subsection. Light expression + shadow + how "
    "it modifies the primary archetype. Be specific about the FRICTION between archetypes when "
    "they want different things from the user.\n\n"

    "## 6 — Your animal guide — [Animal]\n"
    "Totem teaching with attribution when honest (Indigenous N. American / Celtic / E. Asian / "
    "African / Norse / cross-cultural). Then:\n"
    "  • The gifts this animal carries (its medicine).\n"
    "  • What it asks of you (its demand / discipline).\n"
    "  • When/how it tends to show up in dreams, sync events, or moments of decision.\n"
    "  • How it complements the MBTI + archetype layers.\n\n"

    "## 7 — How the three layers integrate (the YOU equation)\n"
    "This is the most important section. Synthesize MBTI cognitive stack × primary archetype × "
    "animal guide into ONE coherent description of the unique person this profile describes. "
    "Use the format 'Because you lead with X, run an [Archetype] script, and carry [Animal] "
    "medicine, you tend to ___'. Three to four full paragraphs.\n\n"

    "## 8 — Your relational pattern\n"
    "Who you magnetize, who magnetizes you, what attracts you initially vs what sustains you, "
    "how you fight, how you withdraw, what trips your inferior function in close relationships, "
    "what kind of partner / friend / collaborator brings out your gift vs your shadow. Be honest "
    "about the type's typical relationship traps (e.g., INFJ door-slam, ENTP commitment "
    "ambivalence, ISTJ rigidity, ESFP avoidance of depth) — name them, don't moralize.\n\n"

    "## 9 — Your work and craft pattern\n"
    "What environments make you come alive vs deplete you. Which collaboration styles work. "
    "What you'll always be drawn to professionally + what fields tend to call this exact "
    "combination. The kind of impact your archetype is here to make. Specific careers when "
    "warranted; broader vocational currents otherwise.\n\n"

    "## 10 — Your inner critic + your inner ally\n"
    "Every type has a characteristic 'inner critic voice' (often the shape of the inferior "
    "function turned against the dominant). Name yours specifically. Then name the inner ally "
    "voice that's available to you — usually rooted in the auxiliary function and the animal "
    "guide. Give an example of each in actual sentences ('the inner critic says: ___; the inner "
    "ally answers: ___').\n\n"

    "## 11 — The shadow trap to watch for this season\n"
    "Given all three layers, name the SINGLE most likely self-sabotage pattern the user falls "
    "into — and the early-warning sign that it's happening. This is the gold of the reading; "
    "be specific and a little brave.\n\n"

    "## 12 — Three practices for this season\n"
    "Three concrete 5–20 minute practices tailored to THIS exact profile. Format each as:\n"
    "  **Practice [N] — [Name]**\n"
    "  *What it grows:* (e.g., 'extraverted sensing capacity', 'shadow integration')\n"
    "  *How to do it:* 3–5 sentences of step-by-step.\n"
    "  *When you'll know it's working:* one signal.\n"
    "First practice grows a gift, second softens a shadow, third integrates the animal guide.\n\n"

    "TONE: address as 'you'; warm but unflinching; honest about shadow without doom; reference "
    "the exact MBTI letters, archetype names, animal name, and function names throughout so the "
    "reader can trace your reasoning. No fortune-telling. No moralizing. Frame difficulty as "
    "soul-work, not pathology."
)


async def interpret_natal_chart(session_id: str, chart: Dict, model_key: Optional[str] = None) -> str:
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    chat = LlmChat(api_key=API_KEY, session_id=session_id,
                   system_message=ASTRO_CHART_SYSTEM).with_model(provider, model)
    lines = []
    b = chart.get('birth', {})
    lines.append(f"Birth: {b.get('date')} {b.get('time')} {b.get('tz', '')}")
    if b.get('place'):
        lines.append(f"Place: {b['place']}")
    lines.append(f"Sun: {chart.get('sun_sign')}  Moon: {chart.get('moon_sign')}  Rising: {chart.get('rising_sign')}")
    lines.append("\nPLANETS:")
    for p in chart.get('planets', []):
        if 'sign' in p:
            rx = ' Rx' if p.get('retrograde') else ''
            lines.append(f"  {p['name']}: {p['sign']} {p.get('degree')}° in H{p.get('house', '?')}{rx}")
    lines.append("\nHOUSE CUSPS (Placidus):")
    for h in chart.get('houses', []):
        lines.append(f"  House {h['house']}: {h['sign']} {h.get('degree')}°")
    angles = chart.get('angles', {})
    if angles:
        lines.append("\nANGLES:")
        for k, v in angles.items():
            lines.append(f"  {k}: {v['sign']} {v['degree']}°")
    lines.append("\nASPECTS:")
    for a in chart.get('aspects', []):
        lines.append(f"  {a['a']} {a['type']} {a['b']} (orb {a['orb']}°)")
    text = (
        "Read this natal chart for me using the EXACT 12-section structure from your "
        "instructions. Deliver every section in full — do NOT summarize, do NOT skip "
        "sections, do NOT truncate. Target 1800–2400 words. Reference exact placements "
        "by name throughout.\n\n"
        "```\n" + '\n'.join(lines) + "\n```"
    )
    msg = UserMessage(text=text)
    return await call_llm_with_retry(lambda: chat.send_message(msg))


async def interpret_spirit_profile(session_id: str, profile: Dict, model_key: Optional[str] = None) -> str:
    provider, model = _resolve_model(model_key, 'gpt-5.1')
    chat = LlmChat(api_key=API_KEY, session_id=session_id,
                   system_message=ASTRO_QUIZ_SYSTEM).with_model(provider, model)
    lines = []
    lines.append(f"MBTI: {profile.get('mbti')}")
    meta = profile.get('mbti_meta') or {}
    if meta:
        lines.append(f"  Name: {meta.get('name')}  Rarity: {meta.get('rarity')}  Flag: {meta.get('flag') or '-'}")
        lines.append(f"  Short desc: {meta.get('desc')}")
    axes = profile.get('mbti_axes') or {}
    if axes:
        lines.append(f"  Axis scores: {axes}")
    pa = profile.get('primary_archetype') or {}
    lines.append(f"PRIMARY ARCHETYPE: {pa.get('name')} - {pa.get('meaning')}")
    lines.append("SUPPORTING ARCHETYPES:")
    for a in profile.get('supporting_archetypes', []):
        lines.append(f"  - {a.get('name')}: {a.get('meaning')}")
    ag = profile.get('animal_guide') or {}
    lines.append(f"ANIMAL GUIDE: {ag.get('name')} - {ag.get('meaning')}")
    text = (
        "Interpret this Spirit Quiz result for me using the EXACT 12-section structure "
        "from your instructions. Deliver every section in full — do NOT summarize, do NOT "
        "skip sections, do NOT truncate. Target 1800–2400 words. Reference the MBTI letters, "
        "function names (Ni/Ne/Si/Se/Ti/Te/Fi/Fe), archetype names, and animal name "
        "throughout so I can trace your reasoning.\n\n"
        "```\n" + '\n'.join(lines) + "\n```"
    )
    msg = UserMessage(text=text)
    return await call_llm_with_retry(lambda: chat.send_message(msg))



# ===================== SUBJECT CHAT (context-aware "ask about this") =====================
# Reusable chat used by the SubjectChat frontend component: a short, focused
# thread anchored to ONE specific subject (a saved Person, or one of the
# user's own generated Self-Improvement reports) rather than a whole studio.
# Still carries the full growth persona + cross-app Memory Profile via
# format_personal_context — the subject context is layered ON TOP of that,
# not instead of it, so the AI never "forgets" the person while focused on
# one subject.

SUBJECT_CHAT_SYSTEM = (
    "You are BrightMind, continuing a focused side-conversation with the user about ONE "
    "specific subject — not a whole new topic, not a generic chat. Stay anchored to that "
    "subject unless the user clearly steers elsewhere themselves. Reference the subject "
    "context given below naturally, as something you already know — never recite it back "
    "verbatim, never say 'based on the context provided'. Keep replies focused and concrete; "
    "this is a quick, specific exchange, not a full report."
)


async def chat_subject(session_id: str, history: List[Dict], user_text: str,
                        subject_label: str, subject_type: str,
                        subject_context: Optional[str] = None,
                        model_key: Optional[str] = None,
                        user_profile: Optional[Dict] = None) -> str:
    personal = format_personal_context(
        (user_profile or {}).get('natal_chart'),
        (user_profile or {}).get('spirit_profile'),
        (user_profile or {}).get('memory_digest'),
    )
    subj_lines = [f"\n\n### WHAT THIS CONVERSATION IS FOCUSED ON\nSubject: {subject_label} ({subject_type})"]
    if subject_context:
        subj_lines.append(subject_context.strip())
    system = SUBJECT_CHAT_SYSTEM + personal + '\n'.join(subj_lines)

    provider, model = _resolve_model(model_key, 'gpt-5.1')
    chat = LlmChat(
        api_key=API_KEY, session_id=session_id, system_message=system,
    ).with_model(provider, model)
    for msg in history:
        if msg.get('role') in ('user', 'assistant') and msg.get('content'):
            chat.messages.append({'role': msg['role'], 'content': msg['content']})
    resp = await chat.send_message(UserMessage(text=user_text))
    return resp


# ─── Phase 17 (moved to llm_studio.py — re-exported here for backwards compat)
# llm_studio imports from llm_common (not from us) so this is no longer a cycle.
from llm_studio import (  # noqa: E402, F401
    STUDIO_REFINE_KIND_LABELS,
    chat_studio_refine,
)
