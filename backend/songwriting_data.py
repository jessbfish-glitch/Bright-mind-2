"""Songwriting Studio data — genres, eras, moods, poetry forms, lyrics
structures, and transformation prompts.

Two kinds:
  - poetry — short-form literary writing with a "form" picker (sonnet, haiku, …)
  - lyrics — songwriting with section markers ([Verse], [Chorus], …),
            genre + era + mood + optional reference song

All entries carry an LLM-facing ``prompt`` field that the songwriting endpoint
injects into the system message. Keep prompts concise so multiple combinations
can be stacked.
"""
from __future__ import annotations
from typing import Dict, List, Optional


# ────────────────────────────────────────────────────────────────────────
# GENRES (14) — applies to lyrics primarily; can also color poetry tone.
# ────────────────────────────────────────────────────────────────────────
GENRES: List[Dict] = [
    {"id": "pop",       "label": "Pop",
     "prompt": "Modern pop song: punchy hooks, repeatable chorus, conversational verses, 3-4 minute structure, radio-friendly diction. Keep lines economical and singable."},
    {"id": "rock",      "label": "Rock",
     "prompt": "Rock song: driving rhythm, riff-led verses, anthem-grade chorus, room for guitar breaks. Lyrics should feel kinetic — verbs over adjectives."},
    {"id": "edm",       "label": "EDM",
     "prompt": "EDM/electronic track: minimalist verses, big build, drop-friendly chorus, short repeating phrases that can be chopped into samples. Atmosphere over exposition."},
    {"id": "hip_hop",   "label": "Hip-Hop / Rap",
     "prompt": "Hip-hop/rap: internal rhyme, multi-syllable rhyme stacks, vivid imagery, swagger, references can be specific (places, brands, slang). Default to 16-bar verses unless told otherwise."},
    {"id": "country",   "label": "Country",
     "prompt": "Country song: storytelling first, plain-spoken language, concrete details (truck, porch, late-night phone call), strong narrative arc, AABA or verse/chorus."},
    {"id": "rnb",       "label": "R&B",
     "prompt": "R&B: smooth phrasing, melodic emphasis on consonants, romantic or wounded subject matter, room for melismatic riffs (long single-vowel runs). Lyrics that breathe."},
    {"id": "folk",      "label": "Folk",
     "prompt": "Folk song: acoustic-leaning, character-driven, story-song bones, plain language with sudden poetic turns. Often modal, often political or personal-historical."},
    {"id": "indie",     "label": "Indie",
     "prompt": "Indie: literary, oblique, specific (named towns, named people, named brands), unguarded vulnerability, willingness to break pop song form."},
    {"id": "punk",      "label": "Punk",
     "prompt": "Punk: short, fast, direct. 1-2 minute songs. Anger or sarcasm or both. No precious metaphors. Choruses you can yell along to."},
    {"id": "metal",     "label": "Metal",
     "prompt": "Metal: heavy imagery (mythic, apocalyptic, internal demons), aggressive cadence, growl-friendly consonants. Lyrics can support clean chorus / heavy verse contrast."},
    {"id": "jazz",      "label": "Jazz",
     "prompt": "Jazz standard: sophisticated harmonic implication, AABA or ABAC form, wordplay, internal rhyme, swing-friendly cadence. Cocktail-room sensibility."},
    {"id": "blues",     "label": "Blues",
     "prompt": "Blues: 12-bar narrative bones, AAB lyric form (line, repeat, twist), call-and-response feel. Direct, plain, devastating."},
    {"id": "soul",      "label": "Soul",
     "prompt": "Soul: gospel-rooted vocal-first writing, room for testimony and witness, repeated refrains that grow in intensity. Heart on sleeve, not clever."},
    {"id": "singer_songwriter", "label": "Singer-songwriter",
     "prompt": "Singer-songwriter: confessional, specific, literary. Verses do most of the work; choruses can be small. Trust the listener to follow."},
]


# ────────────────────────────────────────────────────────────────────────
# ERAS (1940s → 2020s) — vocabulary, rhyme conventions, tropes.
# ────────────────────────────────────────────────────────────────────────
ERAS: List[Dict] = [
    {"id": "1940s", "label": "1940s",
     "prompt": (
         "Write in the lyrical idiom of the 1940s: WWII-era Tin Pan Alley + early swing/jazz vocal "
         "standards (Sinatra, Andrews Sisters, Billie Holiday). AABA 32-bar form. Decorous diction, "
         "'darling', 'sweetheart', 'this heart of mine.' Internal rhyme and clever turns of phrase. "
         "References to the home front, letters, trains, dance halls, the radio. No modern slang."
     )},
    {"id": "1950s", "label": "1950s",
     "prompt": (
         "Write in the lyrical idiom of the 1950s: early rock & roll + doo-wop + Nashville crooners "
         "(Elvis, Buddy Holly, Patsy Cline). Simple AABA or verse/chorus, soda-shop imagery, first love, "
         "cars, drive-ins, jukeboxes. Diction is plain and earnest. Light slang: 'baby,' 'gone,' 'a-rockin'."
     )},
    {"id": "1960s", "label": "1960s",
     "prompt": (
         "Write in the lyrical idiom of the 1960s: British Invasion + Motown + protest folk + early "
         "psychedelia (Beatles, Dylan, Aretha, Joni). Civil-rights consciousness, anti-war undertones, "
         "consciousness expansion. Verses can sprawl. Imagery is bright, occasionally surreal."
     )},
    {"id": "1970s", "label": "1970s",
     "prompt": (
         "Write in the lyrical idiom of the 1970s: singer-songwriter confessional + funk + disco + "
         "arena rock + early punk. Personal-political crossover, mirror ball, gas-crisis weariness, "
         "California sprawl, kitchen-table introspection. Diction can be plain or sweeping; verses do work."
     )},
    {"id": "1980s", "label": "1980s",
     "prompt": (
         "Write in the lyrical idiom of the 1980s: new wave + synth-pop + arena rock + early hip-hop. "
         "Neon, payphones, mixtapes, MTV, big choruses, big feelings. Hooks have to land in under 8 seconds. "
         "Light slang: 'radical,' 'gnarly,' 'totally.' Reagan-era anxiety bleeds into love songs."
     )},
    {"id": "1990s", "label": "1990s",
     "prompt": (
         "Write in the lyrical idiom of the 1990s: grunge + R&B vocal melisma + boy bands + golden-age "
         "hip-hop + alt-rock. Irony coexists with raw vulnerability. References: dial-up, AIM, cargo pants, "
         "answering machines. Slang: 'all that,' 'whatever,' 'phat,' 'as if.' Verse/chorus is taut."
     )},
    {"id": "2000s", "label": "2000s",
     "prompt": (
         "Write in the lyrical idiom of the 2000s: TRL pop + emo + post-9/11 rock + crunk + early indie "
         "blog era. Heart-on-sleeve, sometimes melodramatic. References: flip phones, MySpace, iPods, the "
         "mall. Slang: 'epic fail,' 'pwned,' 'bling.' Pre-chorus becomes a defined formal section."
     )},
    {"id": "2010s", "label": "2010s",
     "prompt": (
         "Write in the lyrical idiom of the 2010s: streaming-era pop + EDM-pop crossover + trap + indie "
         "folk revival + alt-R&B. Conversational, low-key, often sad-girl/sad-boy. References: smartphones, "
         "Instagram, ubers, ghosting. Slang: 'lit,' 'on fleek,' 'finsta,' 'salty.' Hooks repeat fast."
     )},
    {"id": "2020s", "label": "2020s",
     "prompt": (
         "Write in the lyrical idiom of the 2020s: TikTok-era pop + hyperpop + bedroom indie + drill + "
         "country crossover + alt-R&B. Verses are short, the hook arrives by 0:25, lines often feel like "
         "screenshots. References: TikTok trends, finstas, Venmo, situationships, therapy-speak, AI. "
         "Slang: 'lowkey/highkey,' 'no cap,' 'main character,' 'unhinged,' 'bestie,' 'it's giving.'"
     )},
]


# ────────────────────────────────────────────────────────────────────────
# MOODS — tonal coloring; can be combined with genre + era.
# Includes user's specific picks: dramatic, impactful, calm-aggressive.
# ────────────────────────────────────────────────────────────────────────
MOODS: List[Dict] = [
    {"id": "dramatic",        "label": "Dramatic",
     "prompt": "Tone: dramatic. Heightened stakes, cinematic imagery, room for a big emotional swing. Don't be precious — be operatic."},
    {"id": "impactful",       "label": "Impactful",
     "prompt": "Tone: impactful. Every line should leave a mark. Cut anything that doesn't punch. Land big single-line ideas the listener can repeat."},
    {"id": "calm_aggressive", "label": "Calm-aggressive",
     "prompt": "Tone: calm-aggressive. Quiet menace. Restraint that suggests a threat. Even, controlled diction over white-knuckle subject matter."},
    {"id": "tender",          "label": "Tender",
     "prompt": "Tone: tender. Soft observations, small noticed details, restraint in declarations. Love or grief at a whisper."},
    {"id": "defiant",         "label": "Defiant",
     "prompt": "Tone: defiant. Spine straight. Refusal in the verbs. Don't apologize. Don't qualify."},
    {"id": "melancholy",      "label": "Melancholy",
     "prompt": "Tone: melancholy. Beautiful sadness. Past tense often. Things ending or having ended."},
    {"id": "joyful",          "label": "Joyful",
     "prompt": "Tone: joyful. Bright verbs, percussive consonants. Specifics, not generic 'happy' platitudes."},
    {"id": "introspective",   "label": "Introspective",
     "prompt": "Tone: introspective. Inner monologue, second-person address to the self okay. Quiet self-examination, no posturing."},
    {"id": "angry",           "label": "Angry",
     "prompt": "Tone: angry. Heat in the verbs. Short sentences. Don't moralize — let the fury be specific."},
    {"id": "longing",         "label": "Longing",
     "prompt": "Tone: longing. Yearning for something just out of reach. Sensory specifics of the missing thing."},
    {"id": "hopeful",         "label": "Hopeful",
     "prompt": "Tone: hopeful. Earned, not naïve. The light is coming but the singer has seen the dark."},
    {"id": "cinematic",       "label": "Cinematic",
     "prompt": "Tone: cinematic. Wide-screen imagery. Lines that could be a shot in a film. Lights, weather, motion."},
]


# ────────────────────────────────────────────────────────────────────────
# POETRY FORMS
# ────────────────────────────────────────────────────────────────────────
POETRY_FORMS: List[Dict] = [
    {"id": "free_verse",  "label": "Free verse",
     "prompt": "Form: free verse. No fixed meter or rhyme scheme. Lineation should still feel deliberate — break for breath, for emphasis, for surprise."},
    {"id": "sonnet",      "label": "Sonnet",
     "prompt": "Form: sonnet. 14 lines of iambic pentameter. Either Shakespearean (3 quatrains + couplet, ABAB CDCD EFEF GG) or Petrarchan (octave + sestet, ABBAABBA CDECDE). Volta around line 9. End on a strong turn."},
    {"id": "haiku",       "label": "Haiku",
     "prompt": "Form: haiku. 3 lines, 5/7/5 syllables. A kigo (season word) and a kireji (cutting word/turn) where possible. Image-driven, no explanation."},
    {"id": "tanka",       "label": "Tanka",
     "prompt": "Form: tanka. 5 lines, 5/7/5/7/7 syllables. Like a haiku that opens up into a personal/emotional response in the last two lines."},
    {"id": "villanelle",  "label": "Villanelle",
     "prompt": "Form: villanelle. 19 lines, five tercets + final quatrain. Two refrains alternate as the last line of each tercet and form a couplet at the end. Rhyme scheme ABA ABA ABA ABA ABA ABAA. Obsession through repetition."},
    {"id": "ghazal",      "label": "Ghazal",
     "prompt": "Form: ghazal. 5-15 couplets, each a self-contained thought. Each couplet ends with the same refrain word (radif), preceded by a rhyming word (qafia). Often signs off with the poet's name in the last couplet."},
    {"id": "prose_poem",  "label": "Prose poem",
     "prompt": "Form: prose poem. No line breaks — written in paragraphs but with the compression, image-density, and musicality of poetry. Use rhythm and image instead of lineation to do the work."},
    {"id": "spoken_word", "label": "Spoken word",
     "prompt": "Form: spoken word / slam. Built for performance: heavy internal rhyme, alliteration, anaphora (repeated openings), rhythmic accumulation, direct address. Can sprawl. End with a knockout line."},
    {"id": "limerick",    "label": "Limerick",
     "prompt": "Form: limerick. 5 lines, AABBA rhyme. Lines 1, 2, 5 are anapestic trimeter; lines 3, 4 are anapestic dimeter. Light, often comic, with a punchline."},
    {"id": "acrostic",    "label": "Acrostic",
     "prompt": "Form: acrostic. First letter of each line spells a word vertically (which the user will name). Don't be cute — the poem should also stand on its own as a poem."},
    {"id": "ode",         "label": "Ode",
     "prompt": "Form: ode. Sustained address to a subject (a person, a thing, an idea). Elevated diction. Praise that earns its emotion through specific detail."},
    {"id": "elegy",       "label": "Elegy",
     "prompt": "Form: elegy. A poem of mourning. Three motions traditionally — lament, praise, consolation. Let the praise be specific and the consolation be hard-won."},
    {"id": "sestina",     "label": "Sestina",
     "prompt": "Form: sestina. 6 stanzas of 6 lines + 3-line envoi. The 6 end-words rotate through every stanza in a fixed pattern: 615243. Envoi uses all 6 words. Obsessive."},
    {"id": "blank_verse", "label": "Blank verse",
     "prompt": "Form: blank verse. Unrhymed iambic pentameter. Conversational but elevated. Let enjambment do work."},
    {"id": "pantoum",     "label": "Pantoum",
     "prompt": "Form: pantoum. Quatrains where lines 2 and 4 of each stanza become lines 1 and 3 of the next. Final stanza closes the loop with lines 1 and 3 of the opening stanza. Hypnotic."},
]


# ────────────────────────────────────────────────────────────────────────
# LYRICS STRUCTURES — when writing a full song, which skeleton to use.
# ────────────────────────────────────────────────────────────────────────
LYRICS_STRUCTURES: List[Dict] = [
    {"id": "pop_3min", "label": "Pop song (≈3 min)",
     "prompt": (
         "Structure: standard pop song.\n"
         "[Verse 1] (4-8 lines) → [Pre-Chorus] (2-4 lines, lift) → [Chorus] (4 lines, big hook) → \n"
         "[Verse 2] (4-8 lines) → [Pre-Chorus] → [Chorus] → [Bridge] (2-4 lines, key change in idea) → \n"
         "[Chorus] (repeat, optionally with extension/tag). Use the bracketed markers verbatim."
     )},
    {"id": "pop_extended", "label": "Extended pop (≈4 min)",
     "prompt": (
         "Structure: extended pop.\n"
         "[Intro] (2 lines or instrumental note) → [Verse 1] → [Pre-Chorus] → [Chorus] → \n"
         "[Verse 2] → [Pre-Chorus] → [Chorus] → [Bridge] → [Post-Chorus / Drop] → [Chorus x2] → [Outro]."
     )},
    {"id": "rock_anthem", "label": "Rock anthem",
     "prompt": (
         "Structure: rock anthem.\n"
         "[Intro] → [Verse 1] → [Chorus] → [Verse 2] → [Chorus] → [Guitar Solo] → [Bridge] → \n"
         "[Chorus x2 — bigger]. Choruses should be yellable in a stadium."
     )},
    {"id": "ballad", "label": "Ballad",
     "prompt": (
         "Structure: ballad.\n"
         "[Verse 1] → [Verse 2] → [Chorus] → [Verse 3] → [Chorus] → [Bridge] → [Chorus]. \n"
         "Verses do narrative; chorus distills the heart of it. Slower tempo, longer lines."
     )},
    {"id": "rap_16bars", "label": "Rap verse (16 bars)",
     "prompt": (
         "Structure: single 16-bar rap verse. Use multi-syllable rhyme, internal rhyme, occasional triple-rhymes. "
         "Number each bar [1] through [16] in your output. Land a punchline by bar 8 and again by bar 16."
     )},
    {"id": "rap_full", "label": "Full rap song",
     "prompt": (
         "Structure: full rap song.\n"
         "[Intro] → [Verse 1: 16 bars] → [Hook x2] → [Verse 2: 16 bars] → [Hook x2] → \n"
         "[Verse 3: 8-16 bars] → [Hook x4] → [Outro]. Use the [Hook] marker rather than [Chorus]."
     )},
    {"id": "folk_storytelling", "label": "Folk storytelling",
     "prompt": (
         "Structure: folk story-song. 4-6 narrative verses, optional refrain after each verse. "
         "The arc IS the song. The listener should know who, where, what happens, and what's broken by the end."
     )},
    {"id": "edm_drop", "label": "EDM drop format",
     "prompt": (
         "Structure: EDM with drop.\n"
         "[Verse 1] (sparse, often half-time) → [Pre-Chorus / Build] → [Drop] (very short, repeatable phrase) → \n"
         "[Verse 2] → [Pre-Chorus / Build] → [Drop x2]. Lyrics are minimal — vibe over exposition."
     )},
    {"id": "singer_songwriter", "label": "Singer-songwriter",
     "prompt": (
         "Structure: singer-songwriter.\n"
         "[Verse 1] → [Verse 2] → [Chorus] (often understated) → [Verse 3] → [Chorus] → [Bridge] → [Chorus]. \n"
         "Verses do all the heavy lifting. Choruses are small and resonant rather than big and shouty."
     )},
]


# ────────────────────────────────────────────────────────────────────────
# TRANSFORMATIONS — applied to the most recent assistant output.
# ────────────────────────────────────────────────────────────────────────
TRANSFORMATIONS: List[Dict] = [
    {"id": "modernize_slang", "label": "Modernize with current slang",
     "prompt": "Rewrite this with current (mid-2020s) slang and pop-culture references. Keep the core sentiment intact; swap dated diction for what people actually say right now. Don't try too hard — be naturally contemporary."},
    {"id": "shorten_simplify", "label": "Shorten & simplify",
     "prompt": "Rewrite this shorter and simpler. Cut at least 30%. Use plain words. One idea per line. Land the same emotional core in fewer syllables."},
    {"id": "same_sentiment_diff_words", "label": "Same sentiment, different words",
     "prompt": "Rewrite this with the same emotional core and meaning, but completely different vocabulary, imagery, and phrasing. No phrase should repeat. Treat it as a fresh translation of the same feeling."},
    {"id": "heavier_metaphor", "label": "Heavier metaphor",
     "prompt": "Rewrite this with denser, more sustained metaphor. Pick one central image and let it do the work for the whole piece. Make the literal subject visible only through the figure."},
    {"id": "strip_metaphor", "label": "Strip metaphor (plain-spoken)",
     "prompt": "Rewrite this in plain, literal language. Strip out figures and similes. Say the thing directly. Trust the bare statement to carry the feeling."},
    {"id": "translate_era", "label": "Translate to a different era",
     "prompt": "Rewrite this in the lyrical idiom of a different decade (the user will name which). Apply that era's vocabulary, rhyme conventions, song-structure norms, and cultural references."},
    {"id": "translate_genre", "label": "Translate to a different genre",
     "prompt": "Rewrite this in the conventions of a different genre (the user will name which). Apply that genre's structure, diction, rhythm, and typical subject framing."},
    {"id": "to_spoken_word", "label": "Convert to spoken-word",
     "prompt": "Rewrite this as a performance-ready spoken-word piece. Add internal rhyme, anaphora, rhythmic accumulation, direct address. Aim for it to land out loud."},
    {"id": "to_ballad", "label": "Convert to ballad",
     "prompt": "Rewrite this as a slow ballad. Longer lines, more narrative bones, room for emotional swells. Move from verse-driven storytelling to a chorus that distills the whole feeling."},
    {"id": "more_dramatic", "label": "Make it more dramatic",
     "prompt": "Rewrite this with operatic stakes. Heighten the imagery, push the verbs harder, let it swing for the fences. Cut anything timid."},
    {"id": "more_impactful", "label": "Make it more impactful",
     "prompt": "Rewrite this so every line lands. Trim adjectives, sharpen verbs, end on a punch. Each line should be quotable on its own."},
    {"id": "calm_aggressive", "label": "Calm-aggressive rewrite",
     "prompt": "Rewrite this with quiet menace. Lower the volume, keep the violence in the verbs and the specifics. Even diction over white-knuckle subject matter."},
]


def all_options() -> Dict:
    """Used by the /api/songwriting/options endpoint."""
    return {
        "genres":        GENRES,
        "eras":          ERAS,
        "moods":         MOODS,
        "poetry_forms":  POETRY_FORMS,
        "lyrics_structures": LYRICS_STRUCTURES,
        "transformations":   TRANSFORMATIONS,
    }


# Lookup helpers ────────────────────────────────────────────────────────────
def _lookup(items: List[Dict], key: Optional[str]) -> Optional[Dict]:
    if not key:
        return None
    for it in items:
        if it["id"] == key:
            return it
    return None


def lookup_genre(key: Optional[str]) -> Optional[Dict]:        return _lookup(GENRES, key)
def lookup_era(key: Optional[str]) -> Optional[Dict]:          return _lookup(ERAS, key)
def lookup_mood(key: Optional[str]) -> Optional[Dict]:         return _lookup(MOODS, key)
def lookup_poetry_form(key: Optional[str]) -> Optional[Dict]:  return _lookup(POETRY_FORMS, key)
def lookup_lyrics_struct(key: Optional[str]) -> Optional[Dict]:return _lookup(LYRICS_STRUCTURES, key)
def lookup_transformation(key: Optional[str]) -> Optional[Dict]:return _lookup(TRANSFORMATIONS, key)
