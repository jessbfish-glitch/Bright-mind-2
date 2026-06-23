/**
 * Studio Theme Registry — high-end art direction.
 *
 * Reference palette pulls: Aesop catalog, Hermès digital, 4AD record sleeves,
 * Sézane lookbook, Le Labo packaging, A24 film pages, SOMA editorial.
 *
 * Every world has an UNEXPECTED accent (not the obvious choice for its theme)
 * because that's what makes high-end visual identity feel modern instead of
 * predictable.  No clip-art motifs, no clichés.
 */

export const STUDIO_THEMES = {
  // ─── Tarot Studio ─────────────────────────────────────────────
  'tarot/learn': {
    label: 'The Atlas',
    subtitle: 'Learn the deck — suits, majors, spreads, and how a reading actually flows.',
    mode: 'light',
    accent:    '#831843',        // deep bordeaux ink (unexpected for "library")
    accent2:   '#a16207',        // foil gold
    surface:   '#f4ede4',        // raw bone / unbleached linen
    text:      '#1c1310',        // espresso, not pure black
    muted:     '#78645a',
    border:    '#e4d8c8',
    bg: 'radial-gradient(1100px 700px at 85% -10%, #e7d2c440 0%, transparent 60%), radial-gradient(800px 500px at -10% 110%, #c9a87830 0%, transparent 55%), #f4ede4',
    hero: { kind: 'editorial', glyph: '✦', label: 'Tarot · Atlas' },
    grain: 0.04,
  },

  'tarot/pull': {
    label: 'The Draw',
    subtitle: 'Shuffle, draw, listen. A spread, a question, a reading.',
    mode: 'dark',
    accent:    '#e8d5a6',        // champagne, not yellow gold
    accent2:   '#9d174d',        // pomegranate bleed
    surface:   '#08070a',        // pure obsidian
    text:      '#f5f3ee',        // warm bone
    muted:     '#7a7468',
    border:    '#1a1820',
    bg: 'radial-gradient(900px 700px at 50% -15%, #1a0f1c 0%, transparent 65%), radial-gradient(500px 400px at 85% 110%, #4c0519 0%, transparent 55%), #08070a',
    hero: { kind: 'spotlight', glyph: '◐', label: 'Tarot · Draw' },
    grain: 0.06,
  },

  'tarot/interpret': {
    label: 'The Reading',
    subtitle: 'Type the cards you already pulled. Get a precise reading from a voice you choose.',
    mode: 'light',
    accent:    '#7c2d12',        // bordeaux ink
    accent2:   '#854d0e',        // brushed brass
    surface:   '#f6f1ea',        // porcelain
    text:      '#1a120c',
    muted:     '#7a6a5e',
    border:    '#e6dccd',
    bg: 'radial-gradient(900px 600px at 15% -10%, #efe1d040 0%, transparent 60%), radial-gradient(600px 400px at 100% 100%, #f3e5d260 0%, transparent 55%), #f6f1ea',
    hero: { kind: 'editor', glyph: '✎', label: 'Tarot · Reading' },
    grain: 0.04,
  },

  'tarot/chart': {
    label: 'Star Chart',
    subtitle: 'Your natal chart from Swiss Ephemeris — sun, moon, rising, every planet, every house.',
    mode: 'dark',
    accent:    '#bef264',        // unexpected chartreuse — data line on prussian
    accent2:   '#f0abfc',        // orchid haze
    surface:   '#0a0e1a',        // prussian void
    text:      '#f1f5f9',
    muted:     '#5a6378',
    border:    '#1a1f30',
    bg: 'radial-gradient(1200px 800px at 50% -15%, #1e1b4b50 0%, transparent 70%), radial-gradient(700px 500px at 80% 110%, #581c8740 0%, transparent 60%), radial-gradient(400px 300px at 10% 90%, #15803d20 0%, transparent 55%), #0a0e1a',
    hero: { kind: 'cosmos', glyph: '⊹', label: 'Astrology · Natal' },
    grain: 0.05,
  },

  'tarot/quiz': {
    label: 'Spirit Quiz',
    subtitle: 'MBTI cognition × Jungian archetype × animal guide — a soul fingerprint in 25 questions.',
    mode: 'light',
    accent:    '#3f6212',        // deep olive (not the obvious sage)
    accent2:   '#a16207',        // ochre
    surface:   '#ede5d3',        // dune sand
    text:      '#1a1408',
    muted:     '#7a6b50',
    border:    '#d6c9af',
    bg: 'radial-gradient(900px 600px at 10% -10%, #d9d09040 0%, transparent 60%), radial-gradient(700px 500px at 100% 110%, #c8be8540 0%, transparent 60%), #ede5d3',
    hero: { kind: 'soft-gradient', glyph: '◈', label: 'Spirit · Quiz' },
    grain: 0.05,
  },

  // ─── Songwriting Studio ───────────────────────────────────────
  'songwriting/poetry': {
    label: 'Poetry',
    subtitle: 'Sonnets, haiku, ghazals, free verse — 15 forms, your voice.',
    mode: 'light',
    accent:    '#064e3b',        // deep emerald (not safe charcoal)
    accent2:   '#be185d',        // magenta serif mark
    surface:   '#fafaf7',        // paper white
    text:      '#0a0a0a',
    muted:     '#6b7280',
    border:    '#e4e4e7',
    bg: 'radial-gradient(1100px 700px at 50% -15%, #ecfdf530 0%, transparent 60%), radial-gradient(400px 300px at 90% 90%, #fce7f330 0%, transparent 55%), #fafaf7',
    hero: { kind: 'oversized-serif', glyph: '¶', label: 'Songwriting · Poetry' },
    grain: 0.03,
  },

  'songwriting/lyrics': {
    label: 'Lyrics',
    subtitle: 'Era, genre, mood — write the song. Refine in chat. Run transforms.',
    mode: 'dark',
    accent:    '#d9f99d',        // acid lime — 4AD / Warp Records energy
    accent2:   '#f43f5e',        // hot coral mark
    surface:   '#050505',        // pure black
    text:      '#fafafa',
    muted:     '#737373',
    border:    '#1a1a1a',
    bg: 'radial-gradient(600px 400px at 15% 20%, #1c1c1c 0%, transparent 50%), radial-gradient(500px 400px at 90% 80%, #14110820 0%, transparent 55%), #050505',
    hero: { kind: 'record-label', glyph: '◉', label: 'Songwriting · Lyrics' },
    grain: 0.07,
  },

  // ─── Story / Memoir / Journal / Analyze / Ad / MV ────────────
  'story/fiction': {
    label: 'Fiction',
    subtitle: 'Long-form, scene-by-scene fiction with character continuity and a director\u2019s eye.',
    mode: 'dark',
    accent:    '#fcd34d',
    accent2:   '#7c2d12',
    surface:   '#0c0a09',
    text:      '#fafaf9',
    muted:     '#78716c',
    border:    '#1c1917',
    bg: 'radial-gradient(1100px 700px at 50% -10%, #44081950 0%, transparent 65%), radial-gradient(500px 300px at 85% 95%, #78350f40 0%, transparent 60%), #0c0a09',
    hero: { kind: 'cinema', glyph: '▣', label: 'Story · Fiction' },
    grain: 0.05,
  },
  'story/memoir': {
    label: 'Memoir',
    subtitle: 'Personal narrative — your real life, told the way you actually felt it.',
    mode: 'light',
    accent:    '#9a3412',
    accent2:   '#6b21a8',
    surface:   '#f4ede4',
    text:      '#1c1310',
    muted:     '#78645a',
    border:    '#e4d8c8',
    bg: 'radial-gradient(900px 600px at 12% -10%, #fed7aa40 0%, transparent 60%), radial-gradient(700px 500px at 90% 110%, #f5d0fe25 0%, transparent 60%), #f4ede4',
    hero: { kind: 'intimate', glyph: '◊', label: 'Story · Memoir' },
    grain: 0.04,
  },
  'journal': {
    label: 'Journal',
    subtitle: 'Reflective writing with prompts shaped to what you actually want to unblock.',
    mode: 'light',
    accent:    '#166534',
    accent2:   '#854d0e',
    surface:   '#f0ede4',
    text:      '#0c0a09',
    muted:     '#4a5a4a',
    border:    '#d4d0bf',
    bg: 'radial-gradient(900px 600px at 80% -10%, #d1fae540 0%, transparent 60%), radial-gradient(700px 400px at 10% 110%, #fef3c740 0%, transparent 60%), #f0ede4',
    hero: { kind: 'meditative', glyph: '◌', label: 'Journal' },
    grain: 0.04,
  },
  'analyze': {
    label: 'Analyze',
    subtitle: 'Decode conversations — paste a thread, get a trauma-informed read.',
    mode: 'light',
    accent:    '#155e75',
    accent2:   '#be123c',
    surface:   '#f5f5f4',
    text:      '#0c0a09',
    muted:     '#6b6b6b',
    border:    '#e4e4e4',
    bg: 'radial-gradient(900px 600px at 10% -10%, #cffafe40 0%, transparent 60%), radial-gradient(700px 400px at 100% 110%, #fda4af20 0%, transparent 60%), #f5f5f4',
    hero: { kind: 'analytical', glyph: '⌬', label: 'Analyze' },
    grain: 0.04,
  },
  'ad': {
    label: 'Ad',
    subtitle: 'Brand-grade ad concepts — headline, hero, layout, copy. Built for screens.',
    mode: 'light',
    accent:    '#9f1239',
    accent2:   '#1e3a8a',
    surface:   '#fafafa',
    text:      '#0a0a0a',
    muted:     '#6b6b6b',
    border:    '#e4e4e4',
    bg: 'radial-gradient(900px 600px at 80% -10%, #ffe4e640 0%, transparent 60%), radial-gradient(700px 400px at 10% 110%, #dbeafe30 0%, transparent 60%), #fafafa',
    hero: { kind: 'poster', glyph: '◧', label: 'Studio · Ad' },
    grain: 0.03,
  },
  'music_video': {
    label: 'Music Video',
    subtitle: 'Director\u2019s treatment — shot list, mood, palette, performance arc.',
    mode: 'dark',
    accent:    '#fda4af',           // dusty rose on void
    accent2:   '#6ee7b7',           // mint pulse
    surface:   '#08080c',
    text:      '#fafafa',
    muted:     '#737373',
    border:    '#1a1a22',
    bg: 'radial-gradient(800px 600px at 18% -10%, #4c1d9530 0%, transparent 60%), radial-gradient(700px 500px at 100% 110%, #0f766e30 0%, transparent 60%), #08080c',
    hero: { kind: 'visualizer', glyph: '◢', label: 'Studio · Music Video' },
    grain: 0.06,
  },
};

export function getTheme(slug) {
  return STUDIO_THEMES[slug] || STUDIO_THEMES['tarot/learn'];
}
