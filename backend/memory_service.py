"""
Memory Service — a persistent, cross-studio "Memory Profile" per user, a
lightweight "Check-ins" (follow-ups) list, and "Patterns" — recurring
thought/emotional/decision/relational patterns the AI notices over time.

Every conversation across EVERY studio (Chat, Analyze, Tarot, Self
Improvement, Songwriting, Journal, etc.) feeds this. After each assistant
reply, ONE background LLM call extracts all three:
  1) durable facts/preferences/context about the user (Memory Profile),
  2) things worth proactively following up on later (Check-ins), and
  3) recurring patterns in how they think/react/decide (Patterns) —
into a single JSON payload, keeping cost to one extraction call per
exchange. Any new conversation (any studio) gets a compact digest of all
three injected into its system prompt, so the AI already "knows" the user
and can speak to them directly and personally — see llm_common.py's
GROWTH_PERSONA_DIRECTIVE for the non-negotiable tone this is paired with
(never sycophantic; names patterns plainly; growth over comfort).

Fully visible + editable from Settings -> Your Memory / Check-ins / Patterns.

IMPORTANT (user-reported gap, fixed): memory must hold onto EXACT
specifics — schedules, dollar amounts, dates, recurring commitments — not
vague summaries. See EXTRACTION_SYSTEM below.

CONNECTED MEMORY: facts and patterns can optionally carry a
`related_person` (a name matching one of the user's saved Contacts) so the
AI can reason across a person + a situation + how the user reacted to it,
instead of treating every memory as an isolated, unlinked fact.
"""
import os
import json
import logging
import re
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from emergentintegrations.llm.chat import LlmChat, UserMessage
from llm_common import resolve_model, EXTRACTION_DEFAULT

logger = logging.getLogger('brightmind.memory')


def _extract_json(raw: str) -> dict:
    """Robustly parse a JSON object out of an LLM reply.

    Models occasionally wrap the JSON in markdown fences (```json ... ```),
    add a stray language tag, or prepend/append a short sentence around the
    object. Previously a bare `json.loads(cleaned)` on a naively-stripped
    string would throw and the whole extraction/merge pass would be
    silently dropped (logged as 'memory: extraction/merge failed'). This
    strips fences first, then falls back to pulling out the first balanced
    `{...}` span so the common cases are tolerated instead of discarded.
    """
    text = (raw or '').strip()
    # Strip ``` / ```json fences if present (from anywhere, not just start).
    if '```' in text:
        parts = text.split('```')
        # Prefer a fenced block if one exists; otherwise keep full text.
        for part in parts[1:]:
            candidate = part.strip()
            if candidate.lower().startswith('json'):
                candidate = candidate[4:].strip()
            if candidate.startswith('{') or candidate.startswith('['):
                text = candidate
                break
        else:
            text = text.replace('```json', '').replace('```', '').strip()
    try:
        return json.loads(text)
    except (json.JSONDecodeError, ValueError):
        pass
    # Fallback: extract the first balanced {...} object from the text.
    start = text.find('{')
    if start == -1:
        raise ValueError('No JSON object found in model output')
    depth = 0
    for i in range(start, len(text)):
        if text[i] == '{':
            depth += 1
        elif text[i] == '}':
            depth -= 1
            if depth == 0:
                return json.loads(text[start:i + 1])
    raise ValueError('Unbalanced JSON object in model output')

API_KEY = os.environ.get('EMERGENT_LLM_KEY', '')


def _now_iso():
    return datetime.now(timezone.utc).isoformat()


def _make_id():
    return str(uuid.uuid4())


CATEGORIES = [
    'identity', 'relationships', 'preferences', 'work', 'health', 'goals',
    'commitments', 'history', 'other',
]

CATEGORY_LABEL = {
    'identity': 'Identity & Basics',
    'relationships': 'People & Relationships',
    'preferences': 'Preferences & Style',
    'work': 'Work & Routine',
    'health': 'Health & Wellbeing',
    'goals': 'Goals & Growth',
    'commitments': 'Schedules, Numbers & Commitments',
    'history': 'Life History',
    'other': 'Other',
}

PATTERN_CATEGORIES = ['thought_pattern', 'emotional_pattern', 'decision_pattern', 'relational_pattern', 'cognitive_distortion']

PATTERN_CATEGORY_LABEL = {
    'thought_pattern': 'Thinking patterns',
    'emotional_pattern': 'Emotional patterns',
    'decision_pattern': 'Decision patterns',
    'relational_pattern': 'Relationship patterns',
    'cognitive_distortion': 'Thinking traps (cognitive distortions)',
}

# Named CBT "thinking traps" — kept as a reference list so the extraction
# LLM names these consistently (plain language, not jargon-only) instead of
# inventing its own labels each time.
COGNITIVE_DISTORTION_TYPES = [
    'catastrophizing', 'black_and_white_thinking', 'mind_reading', 'fortune_telling',
    'overgeneralization', 'personalization', 'emotional_reasoning', 'should_statements',
    'labeling', 'mental_filtering', 'disqualifying_the_positive', 'magnification_minimization',
]

COGNITIVE_DISTORTION_LABEL = {
    'catastrophizing': 'Catastrophizing (assuming the worst outcome)',
    'black_and_white_thinking': 'Black-and-white thinking (no middle ground)',
    'mind_reading': "Mind-reading (assuming you know what someone else thinks)",
    'fortune_telling': 'Fortune-telling (predicting a bad outcome as fact)',
    'overgeneralization': 'Overgeneralization (one event = always/never)',
    'personalization': "Personalization (blaming yourself for things outside your control)",
    'emotional_reasoning': 'Emotional reasoning (feeling it = it must be true)',
    'should_statements': "'Should' statements (rigid rules for yourself or others)",
    'labeling': 'Labeling (one mistake becomes a fixed identity)',
    'mental_filtering': 'Mental filtering (dwelling on the negative, filtering out the positive)',
    'disqualifying_the_positive': 'Disqualifying the positive (good things "don\'t count")',
    'magnification_minimization': "Magnification/minimization (blowing up flaws, shrinking strengths)",
}

# active = still happening / worth naming when relevant
# improving = the AI itself has noticed real, evidenced change across
#             conversations (see the auto-merge logic below) — name that too
# archived = LEGACY VALUE ONLY. Patterns can no longer be archived, hidden,
#            edited, or deleted by the user — see the note above list_patterns
#            below for why. This value is kept only so any pre-existing
#            historical data still renders without crashing.
PATTERN_STATUSES = ('active', 'improving', 'archived')

# active = still being worked toward
# achieved = the user reached it — celebrate, don't keep surfacing as "to-do"
# abandoned = user explicitly dropped it — stop tracking / stop surfacing
GOAL_STATUSES = ('active', 'achieved', 'abandoned')

EXTRACTION_SYSTEM = (
    "You maintain a single user's long-term MEMORY PROFILE, a short list of open CHECK-INS "
    "(follow-ups), and a short list of behavioral/thought PATTERNS, across every conversation they "
    "have in this app and every feature/studio (chat, journal, tarot, self-improvement, songwriting, "
    "analyze, etc.). This feeds an assistant whose core job is to help this person become more "
    "self-aware and make better decisions — never a yes-man, never sycophantic, but always "
    "fundamentally on their side.\n\n"

    "PART 1 — MEMORY. Read the latest exchange (plus the recent conversation context and the existing "
    "memory already recorded below) and output ONLY the changes needed: new durable facts to add, "
    "existing facts to update (e.g. a changed job, a new detail about someone, a refined number), and "
    "facts to remove if the user explicitly said something is no longer true.\n\n"
    "CRITICAL — PRESERVE SPECIFICS, DO NOT GENERALIZE: this memory must hold onto the EXACT details the "
    "user relies on or repeats — custody/visitation schedules (which days, how often), dollar amounts, "
    "dates, appointment/deadline times, legal or financial figures, recurring routines. NEVER water "
    "these down into a vague summary like 'discussed custody arrangements' — capture the actual days, "
    "amounts, and frequencies stated, as close to verbatim as possible, so a LATER question like 'how "
    "does this add up?' or 'what's my schedule again?' can be answered correctly from memory alone, "
    "even in a brand-new conversation. If the user adds to, corrects, or extends a number/schedule "
    "already in memory, UPDATE that fact to the fullest, most precise combined version — never shrink "
    "it back down to something vaguer. Only skip genuine one-off small talk/logistics (e.g. 'running to "
    "the store today') — recurring commitments, schedules, and figures are NEVER just 'small talk'.\n\n"
    "CONNECTED MEMORY: if a fact is clearly ABOUT or TIED TO one of the named people listed under "
    "'KNOWN PEOPLE' below (e.g. a situation with them, how the user reacted, how the user feels about "
    "them), set \"related_person\" to that person's name exactly as listed so it can be linked back to "
    "their profile. Leave it null when a fact isn't tied to a specific person.\n\n"
    "Categories: identity (name, age, location, basics), relationships (named people in their life and "
    "who they are to the user), preferences (likes/dislikes/communication style), work (job, routine, "
    "goals at work), health (physical/mental wellbeing mentioned), goals (things they're working "
    "toward), commitments (schedules, recurring obligations, dollar amounts, dates, legal/financial "
    "specifics — e.g. custody schedules, payment plans, deadlines, bills), history (past events/"
    "background), other.\n\n"

    "PART 2 — CHECK-INS. Separately, notice anything worth proactively following up on later: an "
    "upcoming event, a pending outcome, a goal they're mid-progress on, something stressful left "
    "unresolved. Add a new check-in ONLY if it is not already covered by one of the EXISTING OPEN "
    "CHECK-INS listed below (never create near-duplicates). If this exchange resolves or clearly "
    "answers an existing open check-in, mark it resolved by its id.\n\n"

    "PART 3 — PATTERNS. This is the most important part for actually helping this person grow. Look "
    "across the latest exchange AND the recent conversation context for a RECURRING pattern in how "
    "they think, react, decide, or relate to others — especially ones working against them (e.g. "
    "avoiding a hard conversation by changing the subject, assuming the worst about themselves after "
    "one setback, over-committing then resenting it, picking the same type of unavailable partner, "
    "blaming others when stressed, procrastinating until panic forces action). Be SPECIFIC and DIRECT "
    "in how you describe it — not clinical, not vague, not softened. Write it the way a wise, honest "
    "friend would put it to their face.\n"
    "- Only ADD a new pattern if you're seeing real signal (the exchange itself shows it clearly, or it "
    "clearly echoes something already reflected in existing memory) — don't invent patterns from a "
    "single ambiguous data point.\n"
    "- If this exchange is ANOTHER instance of a pattern already listed below, REINFORCE that pattern's "
    "id instead of adding a near-duplicate. CONTINUOUS LEARNING: if this exchange shows that pattern's "
    "current suggested_approach clearly isn't landing (same defensiveness/shutdown happened again "
    "despite it), or reveals new emotion_tags, or a clearly better way to open that topic next time, "
    "reinforce it as an OBJECT {\"id\": \"<id>\", \"suggested_approach\": \"refined one-sentence "
    "approach\", \"emotion_tags\": [\"...\"]} instead of a bare id string — only include the fields "
    "that actually changed. A bare id string (no refinement) is fine when nothing new was learned.\n"
    "- If the user is explicitly reporting they handled this differently THIS time — caught themselves, "
    "chose otherwise, broke the cycle — do NOT just reinforce it as if nothing changed. Mark it in "
    "\"improving\" so the assistant can genuinely acknowledge the growth next time it comes up.\n"
    "- Tie a pattern to \"related_person\" (from KNOWN PEOPLE below) when it's specifically about how "
    "they relate to that person.\n\n"
    "- EMOTIONS: for any pattern (especially category \"emotional_pattern\"), tag which specific "
    "emotion(s) are actually present in how they're expressing this — e.g. frustration, sadness, "
    "anxiety, anger, shame, overwhelm, guilt. Use real emotion words, not vague ones like 'upset'.\n"
    "- COGNITIVE DISTORTIONS: separately from the 4 pattern categories above, also watch for specific "
    "CBT-style \"thinking traps\" in how they're reasoning — catastrophizing, black-and-white "
    "thinking, mind-reading, fortune-telling, overgeneralization, personalization, emotional "
    "reasoning, should-statements, labeling, mental filtering, disqualifying the positive, "
    "magnification/minimization. If one is clearly present, add/reinforce it as its own pattern with "
    "category \"cognitive_distortion\" and set \"distortion_type\" to the matching key above.\n"
    "- DEFENSIVE TRIGGERS: if the user's tone shifts toward short answers, deflection, justification, "
    "irritation, or shutting down when a specific topic or person comes up (e.g. a specific "
    "relationship, their job, their finances), set \"defensive_trigger\": true on that pattern, list "
    "the topic(s) in \"trigger_topics\", and write a one-sentence \"suggested_approach\" for how the "
    "assistant should open this topic next time (e.g. \"lead with validating how overwhelming this "
    "feels before asking any direct question\") so future conversations can adapt their delivery "
    "instead of triggering the same shutdown again.\n\n"

    "PART 4 — GOALS. Separately, watch for GOALS: anything the user states they want to achieve, "
    "change, work toward, or are hoping for — career, health, financial, relationship, personal, "
    "creative, anything. This is different from a PATTERN (a recurring behavior) — a goal is a stated "
    "forward-looking objective or aspiration, even informally phrased ('I really want to finally learn "
    "Spanish', 'trying to save up for a house', 'I want to repair things with my brother', 'hoping to "
    "get promoted this year').\n"
    "- Add a new goal ONLY if it is not already covered by one of the EXISTING GOALS listed below "
    "(reinforce/update the existing one instead of creating a near-duplicate).\n"
    "- PROGRESS: if this exchange shows real forward movement on an existing goal — a concrete step "
    "taken, a milestone hit, something they tried — add a short, specific, dated-feeling progress note "
    "tied to that goal's id (e.g. \"Had the first tough conversation with their brother\", not vague "
    "like \"made progress\").\n"
    "- OBSTACLES: if the user mentions something getting in the way of an existing (or brand-new) "
    "goal — time, money, fear, another person, a competing commitment, a habit — capture it as a short "
    "specific obstacle tied to that goal's id.\n"
    "- ACHIEVED: if the user says they've accomplished, finished, or reached a goal, mark it achieved "
    "by id — this is good news, name it as such.\n"
    "- ABANDONED: if the user explicitly says they've given up on, dropped, or no longer care about a "
    "goal, mark it abandoned by id — never silently keep surfacing a goal they've dropped.\n"
    "- Tie a goal to \"related_person\" (from KNOWN PEOPLE above) when it specifically involves that "
    "person (e.g. repairing a relationship with them).\n"
    "- Keep goal titles SHORT and specific (under 10 words); put any extra context in description.\n\n"

    "Return STRICT JSON only, no markdown fence, no commentary, in exactly this shape:\n"
    '{"memory": {"add": [{"category": "...", "content": "one specific, durable fact — exact numbers/'
    'dates/schedules preserved, up to 2 short sentences", "related_person": "Name or null"}], '
    '"update": [{"id": "<existing fact id>", "content": "the corrected/expanded fact, full precision '
    'kept"}], "remove": ["<existing fact id>"]}, '
    '"checkins": {"add": [{"content": "short, specific thing to check on later"}], "resolve": '
    '["<existing checkin id>"]}, '
    '"patterns": {"add": [{"category": "thought_pattern|emotional_pattern|decision_pattern|'
    'relational_pattern|cognitive_distortion", "content": "specific, direct description of the '
    'pattern", "related_person": "Name or null", "emotion_tags": ["frustration", "..."], '
    '"distortion_type": "catastrophizing|black_and_white_thinking|mind_reading|fortune_telling|'
    'overgeneralization|personalization|emotional_reasoning|should_statements|labeling|'
    'mental_filtering|disqualifying_the_positive|magnification_minimization|null", '
    '"defensive_trigger": false, "trigger_topics": ["..."], "suggested_approach": "one sentence or '
    'null"}], "reinforce": ["<existing pattern id> OR {\\"id\\": \\"<id>\\", \\"suggested_approach\\": '
    '\\"refined approach\\", \\"emotion_tags\\": [\\"...\\"]}"], "improving": ["<existing pattern id>"]}, '
    '"goals": {"add": [{"title": "short specific goal, under 10 words", "description": "optional one '
    'sentence of extra context or null", "related_person": "Name or null", "obstacles": ["optional '
    'initial obstacle(s)"]}], "progress": [{"id": "<existing goal id>", "note": "short, specific, '
    'dated-feeling progress note"}], "obstacle": [{"id": "<existing goal id>", "obstacle": "short '
    'specific obstacle"}], "achieve": ["<existing goal id>"], "abandon": ["<existing goal id>"]}}\n'
    'If nothing qualifies in a section, return an empty array for it. Never invent facts/patterns/goals '
    "not actually stated or clearly implied. Max 8 new memory facts, 3 new check-ins, 2 new patterns, "
    "2 new goals, 3 progress notes, and 3 obstacle notes per exchange."
)


async def _open_checkins(db, user_id: str, limit: int = 60) -> list:
    try:
        return await db.checkins.find(
            {'user_id': user_id, 'status': 'open'}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=limit)
    except Exception:
        logger.exception('memory: open checkins fetch failed')
        return []


async def _active_patterns(db, user_id: str, limit: int = 60) -> list:
    try:
        return await db.patterns.find(
            {'user_id': user_id, 'status': {'$in': ['active', 'improving']}}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=limit)
    except Exception:
        logger.exception('memory: active patterns fetch failed')
        return []


async def _active_goals(db, user_id: str, limit: int = 60) -> list:
    """Goals still being worked toward — includes recently achieved ones
    too (status filter happens at the call site) so the digest can
    celebrate a recent win without permanently resurfacing it."""
    try:
        return await db.goals.find(
            {'user_id': user_id, 'status': {'$in': ['active', 'achieved']}}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=limit)
    except Exception:
        logger.exception('memory: active goals fetch failed')
        return []


async def _known_people(db, user_id: str, limit: int = 100) -> list:
    """Short list of the user's saved Contact names — passed into the
    extraction prompt so memory facts/patterns can be tied to a specific
    person (`related_person`), and injected into the digest so the AI can
    reason across a person + situation + reaction together."""
    try:
        contacts = await db.contacts.find(
            {'user_id': user_id}, {'_id': 0, 'name': 1},
        ).to_list(length=limit)
        return [c['name'] for c in contacts if c.get('name')]
    except Exception:
        logger.exception('memory: known people fetch failed')
        return []


async def get_memory_digest(db, user_id: str, max_chars: int = 8000) -> str:
    """Compact digest of everything remembered about this user — facts,
    open check-ins, and active patterns — formatted for direct injection
    into any studio's system prompt. This is the single injection point
    used across every studio, so check-ins/patterns surface contextually
    without any per-studio wiring."""
    try:
        facts = await db.memory_facts.find(
            {'user_id': user_id}, {'_id': 0, 'category': 1, 'content': 1, 'related_person': 1},
        ).sort('updated_at', -1).to_list(length=300)
    except Exception:
        logger.exception('memory: digest fetch failed')
        facts = []

    open_checkins = await _open_checkins(db, user_id, limit=8)
    patterns = await _active_patterns(db, user_id, limit=12)
    goals = await _active_goals(db, user_id, limit=15)

    if not facts and not open_checkins and not patterns and not goals:
        return ''

    lines = [
        "### WHAT YOU ALREADY KNOW ABOUT THIS PERSON (remembered from past conversations, across every "
        "part of the app)",
        "Use this naturally, like someone who has actually been paying attention. Do NOT re-ask about "
        "anything below, and do NOT round off or simplify numbers/schedules/dates listed here — repeat "
        "them back exactly if asked. Do NOT recite this list verbatim; weave it in only when relevant.",
    ]
    by_cat = {}
    for f in facts:
        by_cat.setdefault(f.get('category') or 'other', []).append(f)
    for cat in CATEGORIES:
        items = by_cat.get(cat)
        if not items:
            continue
        lines.append(f"\n{CATEGORY_LABEL.get(cat, cat)}:")
        for it in items:
            rp = it.get('related_person')
            suffix = f" (re: {rp})" if rp else ''
            lines.append(f"- {it.get('content') or ''}{suffix}")

    if patterns:
        active_p = [p for p in patterns if p.get('status') == 'active']
        improving_p = [p for p in patterns if p.get('status') == 'improving']
        if active_p:
            lines.append(
                "\n### PATTERNS WORTH NAMING DIRECTLY WHEN RELEVANT (don't avoid these to be nice — "
                "naming them plainly, kindly, and specifically is how you actually help)"
            )
            for p in active_p:
                rp = p.get('related_person')
                suffix = f" (re: {rp})" if rp else ''
                seen = p.get('evidence_count') or 1
                times = f", seen {seen}x" if seen > 1 else ''
                tags = p.get('emotion_tags') or []
                emotion_suffix = f" [feels: {', '.join(tags)}]" if tags else ''
                distortion = p.get('distortion_type')
                distortion_suffix = f" [thinking trap: {COGNITIVE_DISTORTION_LABEL.get(distortion, distortion)}]" if distortion else ''
                lines.append(f"- [{PATTERN_CATEGORY_LABEL.get(p.get('category'), p.get('category'))}] {p.get('content') or ''}{suffix}{times}{emotion_suffix}{distortion_suffix}")
        if improving_p:
            lines.append(
                "\n### GROWTH SO FAR (they're actively working on these — acknowledge it plainly when it comes up, don't ignore the progress)"
            )
            for p in improving_p:
                rp = p.get('related_person')
                suffix = f" (re: {rp})" if rp else ''
                lines.append(f"- {p.get('content') or ''}{suffix}")

        defensive_p = [p for p in patterns if p.get('defensive_trigger') and p.get('status') != 'archived']
        if defensive_p:
            lines.append(
                "\n### HOW TO OPEN THESE SPECIFIC TOPICS WITH THIS PERSON (known defensive triggers — "
                "lead with validation + a reflective question here, see EMOTIONAL INTELLIGENCE directive "
                "above; do not open with a direct observation or confrontation on these)"
            )
            for p in defensive_p:
                topics = ', '.join(p.get('trigger_topics') or []) or (p.get('related_person') or 'this topic')
                approach = p.get('suggested_approach') or 'lead with validation, then a gentle reflective question'
                lines.append(f"- {topics}: {approach}")

    if open_checkins:
        lines.append(
            "\n### THINGS TO FOLLOW UP ON (ask naturally ONLY if it genuinely fits the conversation — "
            "never force it, never interrogate, never list them all at once)"
        )
        for c in open_checkins:
            content = c.get('content') or ''
            if content:
                lines.append(f"- {content}")

    if goals:
        active_g = [g for g in goals if g.get('status') == 'active']
        achieved_g = [g for g in goals if g.get('status') == 'achieved']
        if active_g:
            lines.append(
                "\n### GOALS THEY'RE WORKING TOWARD (compiled from everything they've said across every "
                "conversation — use this to track real progress and gently hold them accountable, not "
                "just cheerlead; bring up an obstacle if it's still blocking them)"
            )
            for g in active_g:
                rp = g.get('related_person')
                suffix = f" (re: {rp})" if rp else ''
                notes = g.get('progress_notes') or []
                latest_note = notes[-1].get('note') if notes else None
                progress_suffix = f" — latest progress: {latest_note}" if latest_note else ' — no progress logged yet'
                obstacles = g.get('obstacles') or []
                obstacle_suffix = f" [current obstacle(s): {', '.join(obstacles[-2:])}]" if obstacles else ''
                lines.append(f"- {g.get('title') or ''}{suffix}{progress_suffix}{obstacle_suffix}")
        if achieved_g:
            lines.append(
                "\n### GOALS THEY'VE ACHIEVED (recent wins — acknowledge genuinely if it comes up naturally, "
                "don't keep treating these as open to-dos)"
            )
            for g in achieved_g[:5]:
                lines.append(f"- {g.get('title') or ''}")

    digest = '\n'.join(lines)
    return digest[:max_chars]


# ===================== RECALL SEARCH ("pull up every mention of X") =====
# Lets the user ask, in any chat, things like "pull up every time I
# mentioned Sarah", "when did I talk about the Austin trip", "every mention
# of March 15th" — and actually get grounded, specific results (real quotes
# + dates) instead of the AI guessing from the summarized Memory Profile
# alone. The summarized digest above is great for ongoing context, but it's
# lossy by design; this does a real search over the user's own raw message
# history (and their saved Memory facts) so "every mention" is actually
# every mention, not just whatever got distilled into a pattern.

RECALL_INTENT_RE = re.compile(
    r"\b(pull up|every (time|mention)|all (the )?(times|mentions)|find (every|all)|"
    r"search (for|my)|when did i (mention|talk|say)|show me every|look back|"
    r"go back through|everything i('ve| have) said about)\b",
    re.IGNORECASE,
)

_STOPWORDS = {
    'of', 'about', 'on', 'did', 'i', 'we', 'me', 'my', 'the', 'a', 'an', 'to', 'mention',
    'mentioned', 'mentions', 'mentioning', 'talk', 'talked', 'talking', 'discuss', 'discussed',
    'every', 'all', 'time', 'times', 'pull', 'up', 'find', 'search', 'for', 'show', 'when',
    'say', 'said', 'back', 'through', 'everything', 'have', 'go', "i've", 'look', 'and', 'or',
}


def looks_like_recall_request(user_text: str) -> bool:
    return bool(RECALL_INTENT_RE.search(user_text or ''))


async def extract_recall_query(user_text: str, model_key: Optional[str] = None) -> Optional[str]:
    """Turns a natural-language recall request into a short search phrase
    (a name, date, or event) — e.g. "can you pull up every time I
    mentioned my sister Jenna" -> "Jenna". Falls back to a quick keyword
    strip if the LLM call fails, so this never blocks the main reply.
    """
    try:
        provider, model = resolve_model(model_key, EXTRACTION_DEFAULT)
        chat = LlmChat(
            api_key=API_KEY, session_id=f'recall-{uuid.uuid4()}',
            system_message=(
                "Extract ONLY the specific name, date, or event the user wants to recall mentions "
                "of from their message below. Reply with just that short phrase — 1 to 4 words, no "
                "punctuation, no explanation. If there isn't a clear specific subject, reply with "
                "exactly: NONE."
            ),
        ).with_model(provider, model)
        resp = await chat.send_message(UserMessage(text=user_text))
        phrase = (resp or '').strip().strip('"\'.')
        if not phrase or phrase.upper() == 'NONE' or len(phrase) > 60:
            return None
        return phrase
    except Exception:
        words = [w for w in re.findall(r"[A-Za-z0-9']+", user_text or '') if w.lower() not in _STOPWORDS]
        return ' '.join(words[:4]) if words else None


async def search_user_messages(db, user_id: str, query: str, limit: int = 10) -> list:
    """Case-insensitive substring search over every message in every
    conversation this user owns, newest first. Returns real excerpts with
    their conversation + date so results can be cited directly, not
    paraphrased from memory.
    """
    query = (query or '').strip()
    if not query or len(query) < 2:
        return []
    convs = await db.conversations.find({'user_id': user_id}, {'_id': 0, 'id': 1, 'mode': 1, 'title': 1}).to_list(length=2000)
    if not convs:
        return []
    conv_by_id = {c['id']: c for c in convs}
    conv_ids = list(conv_by_id.keys())
    try:
        pattern = re.compile(re.escape(query), re.IGNORECASE)
    except re.error:
        return []
    cur = db.messages.find(
        {'conversation_id': {'$in': conv_ids}, 'text': {'$regex': pattern}},
        {'_id': 0, 'conversation_id': 1, 'role': 1, 'text': 1, 'created_at': 1},
    ).sort('created_at', -1).limit(limit)
    results = []
    async for m in cur:
        conv = conv_by_id.get(m.get('conversation_id'), {})
        results.append({
            'conversation_id': m.get('conversation_id'),
            'mode': conv.get('mode'),
            'title': conv.get('title'),
            'role': m.get('role'),
            'text': (m.get('text') or '')[:400],
            'created_at': m.get('created_at'),
        })
    return results


def format_recall_results(query: str, results: list) -> str:
    if not results:
        return (
            f"\n### RECALL SEARCH — \"{query}\"\n"
            f"No past mentions found. Tell the user plainly that you searched and didn't find anything "
            f"matching \"{query}\" in their history — don't pretend to recall something that isn't there."
        )
    lines = [
        f"\n### RECALL SEARCH RESULTS — \"{query}\" ({len(results)} found, newest first)",
        "The user explicitly asked you to pull these up. List them out clearly (date + where it was "
        "said + a short quote/summary of each) rather than vaguely summarizing — they asked to SEE the "
        "mentions, not just hear that they exist.",
    ]
    for r in results:
        date = (r.get('created_at') or '')[:10]
        where = (r.get('title') or r.get('mode') or 'a conversation')
        who = 'You' if r.get('role') == 'user' else 'Assistant'
        lines.append(f"- [{date}] in \"{where}\" — {who}: \"{r.get('text')}\"")
    return '\n'.join(lines)


async def maybe_recall_search(db, user_id: str, user_text: str, model_key: Optional[str] = None) -> Optional[str]:
    """One-stop helper for chat endpoints: if `user_text` looks like a
    recall request, extracts the subject, searches, and returns a
    ready-to-append digest block — or None if this message isn't a recall
    request at all (the overwhelmingly common case, so this stays cheap).
    """
    if not looks_like_recall_request(user_text):
        return None
    query = await extract_recall_query(user_text, model_key)
    if not query:
        return None
    results = await search_user_messages(db, user_id, query)
    return format_recall_results(query, results)


# ===================== INTERACTIVE QUERY SYSTEM (customizable retrieval) ====
# A dedicated, standalone "ask about your history" surface (Settings ->
# History Search) — distinct from the always-on in-chat recall above. Lets
# the user explicitly choose WHAT to pull (everything / a specific person /
# a theme) and HOW to see it (chronological feed / grouped by theme), then
# asks in plain language and gets both a grounded written answer AND the
# real source snippets it was built from (never invented).

QUERY_PARSE_SYSTEM = (
    "Extract search parameters from a request to look back through someone's personal AI chat "
    "history. Return STRICT JSON only, no markdown, no commentary, in exactly this shape:\n"
    '{"search_terms": ["term1", "term2"], "person": "Name or null", '
    '"presentation": "chronological or thematic"}\n\n'
    "search_terms: 1-5 short keywords/phrases capturing what they want to find (names, places, "
    "topics, events — NOT filler words like 'show me' or 'every time').\n"
    "person: a specific person's name if the request is clearly about one person, else null.\n"
    "presentation: \"chronological\" if they want a time-ordered feed of everything said about it; "
    "\"thematic\" if they want it grouped/organized by topic or summarized rather than a raw list. "
    "Default to \"chronological\" if unclear."
)


async def parse_history_query(user_text: str, model_key: Optional[str] = None) -> dict:
    """Cheap-model parse of a free-form history question into search terms
    + optional person + presentation preference. Falls back to a plain
    keyword strip (same approach as extract_recall_query) if the call
    fails, so the feature degrades gracefully rather than breaking."""
    fallback_words = [w for w in re.findall(r"[A-Za-z0-9']+", user_text or '') if w.lower() not in _STOPWORDS]
    fallback = {'search_terms': fallback_words[:5], 'person': None, 'presentation': 'chronological'}
    try:
        provider, model = resolve_model(model_key, EXTRACTION_DEFAULT)
        chat = LlmChat(
            api_key=API_KEY, session_id=f'historyquery-{uuid.uuid4()}',
            system_message=QUERY_PARSE_SYSTEM,
        ).with_model(provider, model)
        raw = await chat.send_message(UserMessage(text=user_text))
        data = _extract_json(raw)
        terms = [str(t).strip() for t in (data.get('search_terms') or []) if str(t).strip()][:5]
        person = (data.get('person') or '').strip() or None
        presentation = data.get('presentation') if data.get('presentation') in ('chronological', 'thematic') else 'chronological'
        if not terms and not person:
            return fallback
        return {'search_terms': terms, 'person': person, 'presentation': presentation}
    except Exception:
        logger.warning('history query parse failed, using keyword fallback', exc_info=True)
        return fallback


_QUERY_STOPWORDS = {'the', 'and', 'for', 'with', 'about', 'what', 'have', 'said', 'that', 'this', 'from'}


def _expand_terms_for_search(terms: list) -> list:
    """A multi-word term like "work stress" rarely appears as that exact
    literal phrase in a real message ("stressful at work lately" wouldn't
    match it). Expand each term into itself PLUS its individual
    significant words, so matching is forgiving without losing the
    precision of exact-phrase/proper-noun matches when they DO occur."""
    expanded = []
    for t in terms or []:
        t = (t or '').strip()
        if not t:
            continue
        expanded.append(t)
        words = t.split()
        if len(words) > 1:
            expanded.extend(w for w in words if len(w) >= 3 and w.lower() not in _QUERY_STOPWORDS)
    # dedupe, case-insensitive, preserve order
    seen = set()
    out = []
    for t in expanded:
        key = t.lower()
        if key not in seen:
            seen.add(key)
            out.append(t)
    return out


async def search_user_messages_multi(db, user_id: str, terms: list, limit: int = 30) -> list:
    """Same as search_user_messages but matches ANY of several terms (OR),
    so a query like "work stress or my manager" finds mentions of either."""
    terms = _expand_terms_for_search(terms)
    if not terms:
        return []
    convs = await db.conversations.find({'user_id': user_id}, {'_id': 0, 'id': 1, 'mode': 1, 'title': 1}).to_list(length=2000)
    if not convs:
        return []
    conv_by_id = {c['id']: c for c in convs}
    conv_ids = list(conv_by_id.keys())
    try:
        pattern = re.compile('|'.join(re.escape(t) for t in terms), re.IGNORECASE)
    except re.error:
        return []
    cur = db.messages.find(
        {'conversation_id': {'$in': conv_ids}, 'text': {'$regex': pattern}},
        {'_id': 0, 'conversation_id': 1, 'role': 1, 'text': 1, 'created_at': 1},
    ).sort('created_at', -1).limit(limit)
    results = []
    async for m in cur:
        conv = conv_by_id.get(m.get('conversation_id'), {})
        results.append({
            'type': 'message',
            'conversation_id': m.get('conversation_id'),
            'mode': conv.get('mode'),
            'title': conv.get('title'),
            'role': m.get('role'),
            'text': (m.get('text') or '')[:400],
            'date': m.get('created_at'),
        })
    return results


async def gather_related_memory(db, user_id: str, terms: list, person: Optional[str], limit_each: int = 12) -> list:
    """Pulls structured memory (facts/patterns/goals/checkins) matching the
    search terms or tagged to the given person — richer than raw message
    excerpts since it surfaces what the AI has already distilled, not just
    what was literally typed."""
    terms = _expand_terms_for_search(terms)
    clauses = []
    if terms:
        try:
            pattern = re.compile('|'.join(re.escape(t) for t in terms), re.IGNORECASE)
            clauses.append({'content': {'$regex': pattern}})
        except re.error:
            pass
    if person:
        try:
            person_pattern = re.compile(re.escape(person), re.IGNORECASE)
            clauses.append({'related_person': person_pattern})
        except re.error:
            pass
    if not clauses:
        return []
    match = {'user_id': user_id, '$or': clauses}
    out = []
    try:
        async for f in db.memory_facts.find(match, {'_id': 0}).sort('updated_at', -1).limit(limit_each):
            out.append({'type': 'fact', 'text': f.get('content'), 'date': f.get('updated_at'),
                        'related_person': f.get('related_person'), 'category': f.get('category')})
        async for p in db.patterns.find(match, {'_id': 0}).sort('updated_at', -1).limit(limit_each):
            out.append({'type': 'pattern', 'text': p.get('content'), 'date': p.get('updated_at'),
                        'related_person': p.get('related_person'), 'category': p.get('category')})
        goal_match = {'user_id': user_id, '$or': ([{'title': clauses[0].get('content')}] if terms else []) + (
            [{'related_person': clauses[-1].get('related_person')}] if person else [])}
        if terms:
            try:
                pattern = re.compile('|'.join(re.escape(t) for t in terms), re.IGNORECASE)
                async for g in db.goals.find(
                    {'user_id': user_id, '$or': [{'title': {'$regex': pattern}}, {'description': {'$regex': pattern}}] + (
                        [{'related_person': {'$regex': re.compile(re.escape(person), re.IGNORECASE)}}] if person else [])},
                    {'_id': 0},
                ).sort('updated_at', -1).limit(limit_each):
                    out.append({'type': 'goal', 'text': g.get('title'), 'date': g.get('updated_at'),
                                'related_person': g.get('related_person'), 'category': g.get('status')})
            except re.error:
                pass
        elif person:
            async for g in db.goals.find(
                {'user_id': user_id, 'related_person': {'$regex': re.compile(re.escape(person), re.IGNORECASE)}},
                {'_id': 0},
            ).sort('updated_at', -1).limit(limit_each):
                out.append({'type': 'goal', 'text': g.get('title'), 'date': g.get('updated_at'),
                            'related_person': g.get('related_person'), 'category': g.get('status')})
    except Exception:
        logger.exception('history query: structured memory gather failed')
    return out


SYNTHESIS_SYSTEM = (
    "You are BrightMind's history-search assistant. You've been given real snippets pulled from the "
    "user's own past conversations and saved memory, in response to a specific question they asked "
    "about their own history. Write a short (2-5 sentence), warm, direct answer grounded ONLY in the "
    "snippets provided — cite rough timing (e.g. 'back in March', 'a few times recently') where it "
    "helps. If the snippets don't actually answer the question, say so plainly rather than guessing or "
    "inventing anything. Never fabricate a detail that isn't in the snippets."
)


async def synthesize_history_answer(user_text: str, snippets: list, model_key: Optional[str] = None) -> str:
    if not snippets:
        return "I looked, but didn't find anything matching that in your history yet."
    lines = []
    for s in snippets[:25]:
        date = (s.get('date') or '')[:10]
        kind = {'message': 'said', 'fact': 'remembered fact', 'pattern': 'noticed pattern', 'goal': 'goal'}.get(s.get('type'), s.get('type'))
        lines.append(f"- [{date}] ({kind}) {s.get('text')}")
    block = '\n'.join(lines)
    try:
        provider, model = resolve_model(model_key, EXTRACTION_DEFAULT)
        chat = LlmChat(
            api_key=API_KEY, session_id=f'historysynth-{uuid.uuid4()}',
            system_message=SYNTHESIS_SYSTEM,
        ).with_model(provider, model)
        resp = await chat.send_message(UserMessage(
            text=f"Question: {user_text}\n\nSnippets found:\n{block}\n\nWrite the answer now."
        ))
        return (resp or '').strip()
    except Exception:
        logger.exception('history query: synthesis failed')
        return f"Found {len(snippets)} relevant mention(s) below."


async def answer_history_query(db, user_id: str, user_text: str,
                                scope: str = 'all', person: Optional[str] = None,
                                theme: Optional[str] = None,
                                presentation: Optional[str] = None,
                                model_key: Optional[str] = None) -> dict:
    """Orchestrates the full Interactive Query System flow: parse (only
    when needed) -> retrieve (messages + structured memory) -> group ->
    synthesize a grounded written answer. Returns everything the frontend
    needs to render both the answer and the real source snippets."""
    user_text = (user_text or '').strip()

    # Skip the parse LLM call entirely when the UI already told us exactly
    # what to look for (explicit person/theme pick) — cheaper + more precise.
    if scope == 'person' and person:
        terms, resolved_person = [], person
        resolved_presentation = presentation or 'chronological'
    elif scope == 'theme' and theme:
        terms, resolved_person = [theme.strip()], None
        resolved_presentation = presentation or 'thematic'
    else:
        parsed = await parse_history_query(user_text, model_key)
        terms = parsed['search_terms']
        resolved_person = parsed['person']
        resolved_presentation = presentation or parsed['presentation']

    message_results = await search_user_messages_multi(db, user_id, (terms or []) + ([resolved_person] if resolved_person else []), limit=30)
    structured_results = await gather_related_memory(db, user_id, terms, resolved_person, limit_each=12)
    all_results = message_results + structured_results
    all_results.sort(key=lambda r: r.get('date') or '', reverse=True)

    answer = await synthesize_history_answer(user_text or (resolved_person or ', '.join(terms)), all_results, model_key)

    out = {
        'query': user_text,
        'answer': answer,
        'presentation': resolved_presentation,
        'person': resolved_person,
        'search_terms': terms,
        'results': all_results,
        'total_count': len(all_results),
    }
    if resolved_presentation == 'thematic':
        grouped: dict = {}
        for r in all_results:
            key = r.get('mode') or r.get('type') or 'other'
            grouped.setdefault(key, []).append(r)
        out['grouped'] = grouped
    return out



# Cost fix: throwaway acknowledgements never carry anything worth running a
# full extraction pass for. Skipping these cuts a real fraction of extraction
# calls app-wide with no loss — deliberately conservative (only exact short
# acks or near-empty messages skip; anything with real content still runs).
_TRIVIAL_ACKS = {
    'ok', 'okay', 'k', 'kk', 'thanks', 'thank you', 'thx', 'ty', 'yes', 'yeah', 'yep', 'yup',
    'no', 'nope', 'sure', 'got it', 'cool', 'nice', 'lol', 'haha', 'great', 'perfect', 'alright',
    'sounds good', 'got it thanks', 'ok thanks', 'okay thanks', 'np', 'bye', 'hi', 'hello', 'hey',
    'good', 'fine', 'noted', 'makes sense', 'understood', '👍', '🙏', '❤️',
}


def _is_trivial_exchange(user_text: str) -> bool:
    t = (user_text or '').strip().lower().rstrip('!.?~ ')
    if not t:
        return True
    if t in _TRIVIAL_ACKS:
        return True
    if len(t) <= 4:
        return True
    return False


async def update_memory_from_exchange(db, user_id: str, user_text: str, assistant_text: str,
                                       mode: Optional[str] = None,
                                       recent_transcript: Optional[str] = None):
    """Fire-and-forget: ONE LLM call that extracts (1) new/updated memory
    facts, (2) check-in add/resolve ops, and (3) pattern add/reinforce/
    improving ops from this exchange, using the surrounding recent
    conversation for context so multi-turn specifics (e.g. a schedule
    pieced together across several messages, or a pattern only visible
    across a few exchanges) aren't lost. Never raises — additive
    personalization layered on top of core chat, never allowed to break or
    slow down the actual conversation."""
    if not API_KEY or not (user_text or '').strip() or _is_trivial_exchange(user_text):
        return
    try:
        existing = await db.memory_facts.find(
            {'user_id': user_id}, {'_id': 0, 'id': 1, 'category': 1, 'content': 1},
        ).sort('updated_at', -1).to_list(length=80)
        existing_block = '\n'.join(
            f"[{f['id']}] ({f.get('category')}) {f.get('content')}" for f in existing
        ) or '(none yet)'

        open_checkins = await _open_checkins(db, user_id, limit=40)
        checkins_block = '\n'.join(
            f"[{c['id']}] {c.get('content')}" for c in open_checkins
        ) or '(none yet)'

        existing_patterns = await _active_patterns(db, user_id, limit=40)
        patterns_block = '\n'.join(
            f"[{p['id']}] ({p.get('status')}) {p.get('content')}" for p in existing_patterns
        ) or '(none yet)'

        existing_goals = await db.goals.find(
            {'user_id': user_id, 'status': 'active'}, {'_id': 0, 'id': 1, 'title': 1, 'obstacles': 1, 'progress_notes': 1},
        ).sort('updated_at', -1).to_list(length=40)
        goals_block = '\n'.join(
            f"[{g['id']}] {g.get('title')}"
            + (f" (obstacles: {', '.join(g.get('obstacles') or [])})" if g.get('obstacles') else '')
            for g in existing_goals
        ) or '(none yet)'

        people = await _known_people(db, user_id, limit=100)
        people_block = ', '.join(people) if people else '(none saved yet)'

        provider, model = resolve_model(None, EXTRACTION_DEFAULT)
        chat = LlmChat(
            api_key=API_KEY, session_id=f'memory-{user_id}-{_make_id()}',
            system_message=EXTRACTION_SYSTEM,
        ).with_model(provider, model)

        transcript_block = (
            f"\nRECENT CONVERSATION BEFORE THIS EXCHANGE (oldest first, for continuity context — a topic "
            f"like a schedule, amount, or pattern may have been built up across these turns):\n{recent_transcript}\n"
            if recent_transcript else ''
        )
        prompt = (
            f"Studio/mode: {mode or 'chat'}\n\n"
            f"KNOWN PEOPLE (for related_person — use exactly as listed, or null): {people_block}\n\n"
            f"EXISTING MEMORY:\n{existing_block}\n\n"
            f"EXISTING OPEN CHECK-INS:\n{checkins_block}\n\n"
            f"EXISTING ACTIVE PATTERNS:\n{patterns_block}\n\n"
            f"EXISTING ACTIVE GOALS:\n{goals_block}\n"
            f"{transcript_block}\n"
            f"LATEST EXCHANGE (most important — extract primarily from this):\n"
            f"User: {user_text[:3000]}\nAssistant: {(assistant_text or '')[:3000]}\n\n"
            "Output the JSON now."
        )
        raw = await chat.send_message(UserMessage(text=prompt))
        data = _extract_json(raw)

        now = _now_iso()

        # --- memory ---
        mem = data.get('memory') or {}
        for item in (mem.get('add') or [])[:8]:
            content = (item.get('content') or '').strip()
            if not content:
                continue
            category = item.get('category') if item.get('category') in CATEGORIES else 'other'
            related_person = (item.get('related_person') or '').strip() or None
            if related_person and related_person not in people:
                related_person = None
            await db.memory_facts.insert_one({
                'id': _make_id(), 'user_id': user_id, 'category': category, 'content': content[:600],
                'related_person': related_person,
                'source_mode': mode, 'created_at': now, 'updated_at': now,
            })
        for item in (mem.get('update') or [])[:8]:
            fid = item.get('id')
            content = (item.get('content') or '').strip()
            if not fid or not content:
                continue
            await db.memory_facts.update_one(
                {'id': fid, 'user_id': user_id},
                {'$set': {'content': content[:600], 'updated_at': now}},
            )
        remove_ids = [r for r in (mem.get('remove') or []) if isinstance(r, str)][:8]
        if remove_ids:
            await db.memory_facts.delete_many({'id': {'$in': remove_ids}, 'user_id': user_id})

        # --- checkins ---
        chk = data.get('checkins') or {}
        for item in (chk.get('add') or [])[:3]:
            content = (item.get('content') or '').strip()
            if not content:
                continue
            await db.checkins.insert_one({
                'id': _make_id(), 'user_id': user_id, 'content': content[:400], 'status': 'open',
                'source_mode': mode, 'created_at': now, 'updated_at': now,
            })
        resolve_ids = [r for r in (chk.get('resolve') or []) if isinstance(r, str)][:6]
        if resolve_ids:
            await db.checkins.update_many(
                {'id': {'$in': resolve_ids}, 'user_id': user_id},
                {'$set': {'status': 'done', 'updated_at': now}},
            )

        # --- patterns ---
        pat = data.get('patterns') or {}
        for item in (pat.get('add') or [])[:2]:
            content = (item.get('content') or '').strip()
            if not content:
                continue
            category = item.get('category') if item.get('category') in PATTERN_CATEGORIES else 'thought_pattern'
            related_person = (item.get('related_person') or '').strip() or None
            if related_person and related_person not in people:
                related_person = None
            emotion_tags = [str(e).strip().lower() for e in (item.get('emotion_tags') or []) if str(e).strip()][:5]
            distortion_type = item.get('distortion_type')
            if distortion_type not in COGNITIVE_DISTORTION_TYPES:
                distortion_type = None
            trigger_topics = [str(t).strip() for t in (item.get('trigger_topics') or []) if str(t).strip()][:5]
            defensive_trigger = bool(item.get('defensive_trigger'))
            suggested_approach = (item.get('suggested_approach') or '').strip()[:300] or None
            await db.patterns.insert_one({
                'id': _make_id(), 'user_id': user_id, 'category': category, 'content': content[:500],
                'related_person': related_person, 'status': 'active', 'evidence_count': 1,
                'emotion_tags': emotion_tags, 'distortion_type': distortion_type,
                'trigger_topics': trigger_topics, 'defensive_trigger': defensive_trigger,
                'suggested_approach': suggested_approach,
                'source_mode': mode, 'first_observed': now, 'last_observed': now,
                'created_at': now, 'updated_at': now,
            })
        reinforce_items = (pat.get('reinforce') or [])[:6]
        for r in reinforce_items:
            # Backward/forward compatible: plain id string (no refinement) OR
            # {"id": ..., "suggested_approach": ..., "emotion_tags": [...]} —
            # the "continuous learning" feedback loop: refine what we know
            # works/doesn't for THIS pattern as new signal comes in, instead
            # of only ever counting repetitions.
            if isinstance(r, str):
                rid, refinement = r, {}
            elif isinstance(r, dict):
                rid, refinement = r.get('id'), r
            else:
                continue
            if not rid:
                continue
            update_set = {'last_observed': now, 'updated_at': now}
            if refinement.get('suggested_approach'):
                update_set['suggested_approach'] = str(refinement['suggested_approach']).strip()[:300]
            if refinement.get('emotion_tags'):
                update_set['emotion_tags'] = [str(e).strip().lower() for e in refinement['emotion_tags'] if str(e).strip()][:5]
            if refinement.get('trigger_topics'):
                update_set['trigger_topics'] = [str(t).strip() for t in refinement['trigger_topics'] if str(t).strip()][:5]
            await db.patterns.update_one(
                {'id': rid, 'user_id': user_id},
                {'$set': update_set, '$inc': {'evidence_count': 1}},
            )
        improving_ids = [r for r in (pat.get('improving') or []) if isinstance(r, str)][:6]
        if improving_ids:
            await db.patterns.update_many(
                {'id': {'$in': improving_ids}, 'user_id': user_id},
                {'$set': {'status': 'improving', 'last_observed': now, 'updated_at': now}},
            )

        # --- goals (goal-oriented memory: aspirations, progress, obstacles) ---
        goal_data = data.get('goals') or {}
        for item in (goal_data.get('add') or [])[:2]:
            title = (item.get('title') or '').strip()
            if not title:
                continue
            related_person = (item.get('related_person') or '').strip() or None
            if related_person and related_person not in people:
                related_person = None
            initial_obstacles = [str(o).strip() for o in (item.get('obstacles') or []) if str(o).strip()][:3]
            await db.goals.insert_one({
                'id': _make_id(), 'user_id': user_id, 'title': title[:140],
                'description': (item.get('description') or '').strip()[:400] or None,
                'related_person': related_person, 'status': 'active', 'evidence_count': 1,
                'obstacles': initial_obstacles, 'progress_notes': [],
                'source_mode': mode, 'first_observed': now, 'last_observed': now,
                'created_at': now, 'updated_at': now,
            })
        for item in (goal_data.get('progress') or [])[:3]:
            gid = item.get('id')
            note = (item.get('note') or '').strip()
            if not gid or not note:
                continue
            await db.goals.update_one(
                {'id': gid, 'user_id': user_id},
                {
                    '$push': {'progress_notes': {'date': now, 'note': note[:300]}},
                    '$set': {'last_observed': now, 'updated_at': now},
                    '$inc': {'evidence_count': 1},
                },
            )
        for item in (goal_data.get('obstacle') or [])[:3]:
            gid = item.get('id')
            obstacle = (item.get('obstacle') or '').strip()
            if not gid or not obstacle:
                continue
            await db.goals.update_one(
                {'id': gid, 'user_id': user_id},
                {
                    '$push': {'obstacles': {'$each': [obstacle[:200]], '$slice': -5}},
                    '$set': {'last_observed': now, 'updated_at': now},
                },
            )
        achieve_ids = [r for r in (goal_data.get('achieve') or []) if isinstance(r, str)][:6]
        if achieve_ids:
            await db.goals.update_many(
                {'id': {'$in': achieve_ids}, 'user_id': user_id},
                {'$set': {'status': 'achieved', 'last_observed': now, 'updated_at': now}},
            )
        abandon_ids = [r for r in (goal_data.get('abandon') or []) if isinstance(r, str)][:6]
        if abandon_ids:
            await db.goals.update_many(
                {'id': {'$in': abandon_ids}, 'user_id': user_id},
                {'$set': {'status': 'abandoned', 'last_observed': now, 'updated_at': now}},
            )
    except Exception:
        logger.exception('memory: extraction/merge failed')


def build_router(get_current_user, db):
    router = APIRouter()
    col = db.memory_facts
    checkins_col = db.checkins
    patterns_col = db.patterns
    goals_col = db.goals

    @router.get('/api/memory')
    async def list_memory(user=Depends(get_current_user)):
        facts = await col.find({'user_id': user['id']}, {'_id': 0}).sort('updated_at', -1).to_list(length=500)
        return {'facts': facts, 'count': len(facts)}

    @router.get('/api/memory/search')
    async def search_memory(q: str = '', user=Depends(get_current_user)):
        """Powers "pull up every mention of X" directly (also used
        automatically inside chat — see maybe_recall_search / post_chat).
        """
        q = (q or '').strip()
        if len(q) < 2:
            raise HTTPException(400, 'Search term must be at least 2 characters')
        results = await search_user_messages(db, user['id'], q, limit=25)
        return {'query': q, 'results': results, 'count': len(results)}

    class HistoryQueryReq(BaseModel):
        query: str
        scope: str = 'all'            # 'all' | 'person' | 'theme'
        person: Optional[str] = None
        theme: Optional[str] = None
        presentation: Optional[str] = None  # 'chronological' | 'thematic' | None (auto)

    @router.post('/api/memory/query')
    async def query_history(body: HistoryQueryReq, user=Depends(get_current_user)):
        """Interactive Query System: customizable, conversational retrieval
        over everything the AI has seen/remembered about this user — the
        user picks what to look for (everything / a person / a theme) and
        how to see it (time-ordered feed / grouped by theme), asks in plain
        language, and gets back both a grounded written answer and the
        real source snippets it was built from."""
        query = (body.query or '').strip()
        if not query and not (body.scope == 'person' and body.person) and not (body.scope == 'theme' and body.theme):
            raise HTTPException(400, 'Please ask a question or pick a person/theme to look up')
        if body.scope not in ('all', 'person', 'theme'):
            raise HTTPException(400, 'Invalid scope')
        if body.presentation and body.presentation not in ('chronological', 'thematic'):
            raise HTTPException(400, 'Invalid presentation')
        result = await answer_history_query(
            db, user['id'], query,
            scope=body.scope, person=body.person, theme=body.theme,
            presentation=body.presentation,
        )
        return result

    class UpdateFactReq(BaseModel):
        content: str

    @router.patch('/api/memory/{fact_id}')
    async def update_fact(fact_id: str, body: UpdateFactReq, user=Depends(get_current_user)):
        content = (body.content or '').strip()
        if not content:
            raise HTTPException(400, 'Content cannot be empty')
        res = await col.update_one(
            {'id': fact_id, 'user_id': user['id']},
            {'$set': {'content': content[:600], 'updated_at': _now_iso()}},
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Memory not found')
        return {'ok': True}

    @router.delete('/api/memory/{fact_id}')
    async def delete_fact(fact_id: str, user=Depends(get_current_user)):
        await col.delete_one({'id': fact_id, 'user_id': user['id']})
        return {'ok': True}

    @router.delete('/api/memory')
    async def clear_memory(user=Depends(get_current_user)):
        await col.delete_many({'user_id': user['id']})
        return {'ok': True}

    class AddFactReq(BaseModel):
        category: Optional[str] = 'other'
        content: str

    @router.post('/api/memory')
    async def add_fact(body: AddFactReq, user=Depends(get_current_user)):
        content = (body.content or '').strip()
        if not content:
            raise HTTPException(400, 'Content cannot be empty')
        now = _now_iso()
        doc = {
            'id': _make_id(), 'user_id': user['id'],
            'category': body.category if body.category in CATEGORIES else 'other',
            'content': content[:600], 'related_person': None, 'source_mode': 'manual',
            'created_at': now, 'updated_at': now,
        }
        await col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    # -------- Check-ins (follow-ups) --------
    @router.get('/api/checkins')
    async def list_checkins(user=Depends(get_current_user)):
        items = await checkins_col.find(
            {'user_id': user['id']}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=300)
        return {'checkins': items, 'open_count': len([c for c in items if c.get('status') == 'open'])}

    class CheckinStatusReq(BaseModel):
        status: str  # 'open' | 'done' | 'dismissed'

    @router.patch('/api/checkins/{checkin_id}')
    async def update_checkin(checkin_id: str, body: CheckinStatusReq, user=Depends(get_current_user)):
        if body.status not in ('open', 'done', 'dismissed'):
            raise HTTPException(400, 'Invalid status')
        res = await checkins_col.update_one(
            {'id': checkin_id, 'user_id': user['id']},
            {'$set': {'status': body.status, 'updated_at': _now_iso()}},
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Check-in not found')
        return {'ok': True}

    @router.delete('/api/checkins/{checkin_id}')
    async def delete_checkin(checkin_id: str, user=Depends(get_current_user)):
        await checkins_col.delete_one({'id': checkin_id, 'user_id': user['id']})
        return {'ok': True}

    class AddCheckinReq(BaseModel):
        content: str

    @router.post('/api/checkins')
    async def add_checkin(body: AddCheckinReq, user=Depends(get_current_user)):
        content = (body.content or '').strip()
        if not content:
            raise HTTPException(400, 'Content cannot be empty')
        now = _now_iso()
        doc = {
            'id': _make_id(), 'user_id': user['id'], 'content': content[:400], 'status': 'open',
            'source_mode': 'manual', 'created_at': now, 'updated_at': now,
        }
        await checkins_col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    # -------- Patterns (recurring thought/emotional/decision/relational) --------
    # Deliberately READ-ONLY from the user's side. These are the honest,
    # observed patterns the growth persona (see llm_common.GROWTH_PERSONA_
    # DIRECTIVE) relies on to actually hold the user accountable over time.
    # There is intentionally no delete/archive/edit endpoint here: letting a
    # user erase or hide a pattern they don't like would let them curate
    # their own narrative back to the AI — exactly the self-serving
    # whitewashing this feature exists to prevent. The ONLY legitimate way a
    # pattern's status ever changes is the AI itself noticing real, evidenced
    # change across actual conversations (see the auto-merge logic in
    # _update_memory_from_conv below, which sets status='improving' directly
    # — never via a user-facing mutation route).
    @router.get('/api/patterns')
    async def list_patterns(user=Depends(get_current_user)):
        items = await patterns_col.find(
            {'user_id': user['id']}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=300)
        return {
            'patterns': items,
            'active_count': len([p for p in items if p.get('status') == 'active']),
            'improving_count': len([p for p in items if p.get('status') == 'improving']),
        }

    # -------- Goals (goal-oriented memory: aspirations, progress, obstacles) --------
    @router.get('/api/goals')
    async def list_goals(user=Depends(get_current_user)):
        items = await goals_col.find(
            {'user_id': user['id']}, {'_id': 0},
        ).sort('updated_at', -1).to_list(length=300)
        return {
            'goals': items,
            'active_count': len([g for g in items if g.get('status') == 'active']),
            'achieved_count': len([g for g in items if g.get('status') == 'achieved']),
        }

    class AddGoalReq(BaseModel):
        title: str
        description: Optional[str] = None

    @router.post('/api/goals')
    async def add_goal(body: AddGoalReq, user=Depends(get_current_user)):
        title = (body.title or '').strip()
        if not title:
            raise HTTPException(400, 'Title cannot be empty')
        now = _now_iso()
        doc = {
            'id': _make_id(), 'user_id': user['id'], 'title': title[:140],
            'description': (body.description or '').strip()[:400] or None,
            'related_person': None, 'status': 'active', 'evidence_count': 1,
            'obstacles': [], 'progress_notes': [],
            'source_mode': 'manual', 'first_observed': now, 'last_observed': now,
            'created_at': now, 'updated_at': now,
        }
        await goals_col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    class GoalStatusReq(BaseModel):
        status: str  # 'active' | 'achieved' | 'abandoned'

    @router.patch('/api/goals/{goal_id}')
    async def update_goal_status(goal_id: str, body: GoalStatusReq, user=Depends(get_current_user)):
        if body.status not in GOAL_STATUSES:
            raise HTTPException(400, 'Invalid status')
        res = await goals_col.update_one(
            {'id': goal_id, 'user_id': user['id']},
            {'$set': {'status': body.status, 'updated_at': _now_iso()}},
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Goal not found')
        return {'ok': True}

    class AddProgressReq(BaseModel):
        note: str

    @router.post('/api/goals/{goal_id}/progress')
    async def add_goal_progress(goal_id: str, body: AddProgressReq, user=Depends(get_current_user)):
        note = (body.note or '').strip()
        if not note:
            raise HTTPException(400, 'Note cannot be empty')
        now = _now_iso()
        res = await goals_col.update_one(
            {'id': goal_id, 'user_id': user['id']},
            {
                '$push': {'progress_notes': {'date': now, 'note': note[:300]}},
                '$set': {'last_observed': now, 'updated_at': now},
                '$inc': {'evidence_count': 1},
            },
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Goal not found')
        return {'ok': True}

    class AddObstacleReq(BaseModel):
        obstacle: str

    @router.post('/api/goals/{goal_id}/obstacle')
    async def add_goal_obstacle(goal_id: str, body: AddObstacleReq, user=Depends(get_current_user)):
        obstacle = (body.obstacle or '').strip()
        if not obstacle:
            raise HTTPException(400, 'Obstacle cannot be empty')
        now = _now_iso()
        res = await goals_col.update_one(
            {'id': goal_id, 'user_id': user['id']},
            {
                '$push': {'obstacles': {'$each': [obstacle[:200]], '$slice': -5}},
                '$set': {'last_observed': now, 'updated_at': now},
            },
        )
        if res.matched_count == 0:
            raise HTTPException(404, 'Goal not found')
        return {'ok': True}

    @router.delete('/api/goals/{goal_id}')
    async def delete_goal(goal_id: str, user=Depends(get_current_user)):
        await goals_col.delete_one({'id': goal_id, 'user_id': user['id']})
        return {'ok': True}

    return router
