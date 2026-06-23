/**
 * Studio Theme Registry — single source of truth for every "world" the user
 * can enter inside a Studio.
 *
 * Each theme is a JSON blob of design tokens — NO hardcoded colors should
 * appear elsewhere in the studio pages.  Themes are intentionally modern
 * (no stereotypes / cliché motifs).  Use the `accent` for any primary
 * call-to-action and `surface` for the canvas behind the page.
 *
 * Design language:
 *   - Each world has a primary `accent` color (used in BrightMind's gold-bright
 *     CSS var override slot) so existing components inherit it automatically.
 *   - `bg` is a layered CSS background string — usually one radial gradient
 *     on a flat surface — kept LIGHT, never a noisy texture.
 *   - `hero` is the dramatic header treatment shown in ThemedStudioShell.
 *   - Mode field controls whether the page forces light/dark or follows system.
 *
 * Add new themes by appending an entry to STUDIO_THEMES below.
 */

export const STUDIO_THEMES = {
  // ─── Tarot Studio ─────────────────────────────────────────────
  'tarot/learn': {
    label: 'The Atlas',
    subtitle: 'Learn the deck — suits, majors, spreads, and how a reading actually flows.',
    mode: 'light',
    accent:    '#1e293b',           // slate-800 — editorial, restrained
    accent2:   '#b45309',           // amber-700 — ribbon accent
    surface:   '#fafaf9',           // stone-50 — museum off-white
    text:      '#0c0a09',           // stone-950
    muted:     '#57534e',           // stone-600
    border:    '#e7e5e4',           // stone-200
    bg: 'radial-gradient(1200px 600px at 80% -10%, #fef3c780 0%, transparent 60%), radial-gradient(900px 500px at -10% 110%, #fef3c750 0%, transparent 55%), #fafaf9',
    hero: { kind: 'editorial', glyph: '✦', label: 'Tarot · Atlas' },
  },
  'tarot/pull': {
    label: 'The Draw',
    subtitle: 'Shuffle, draw, listen. A spread, a question, a reading.',
    mode: 'dark',
    accent:    '#fbbf24',           // amber-400 — single warm point in a cool dark room
    accent2:   '#a78bfa',           // violet-400 — secondary glow
    surface:   '#0b1220',           // near-black with a hint of cobalt
    text:      '#f8fafc',
    muted:     '#94a3b8',
    border:    '#1e293b',
    bg: 'radial-gradient(900px 600px at 50% -10%, #1e1b4b 0%, transparent 60%), radial-gradient(700px 400px at 50% 110%, #422006 0%, transparent 55%), #0b1220',
    hero: { kind: 'spotlight', glyph: '◐', label: 'Tarot · Draw' },
  },
  'tarot/interpret': {
    label: 'The Reading',
    subtitle: 'Type the cards you already pulled. Get a precise reading from a voice you choose.',
    mode: 'light',
    accent:    '#9a3412',           // orange-800 — ink / copper
    accent2:   '#0f766e',           // teal-700
    surface:   '#fffdf7',           // ivory
    text:      '#1c1917',
    muted:     '#78716c',
    border:    '#e7e5e4',
    bg: 'radial-gradient(800px 600px at 20% -10%, #fed7aa50 0%, transparent 60%), #fffdf7',
    hero: { kind: 'editor', glyph: '✎', label: 'Tarot · Reading' },
  },
  'tarot/chart': {
    label: 'Star Chart',
    subtitle: 'Your natal chart from Swiss Ephemeris — sun, moon, rising, every planet, every house.',
    mode: 'dark',
    accent:    '#fef3c7',           // amber-100 — gold-bright cosmic
    accent2:   '#67e8f9',           // cyan-300 — data line
    surface:   '#020617',           // slate-950 — deep cobalt void
    text:      '#f1f5f9',
    muted:     '#64748b',
    border:    '#1e293b',
    bg: 'radial-gradient(1200px 800px at 50% -20%, #1e3a8a40 0%, transparent 70%), radial-gradient(600px 400px at 80% 100%, #4f46e530 0%, transparent 60%), #020617',
    hero: { kind: 'cosmos', glyph: '⊹', label: 'Astrology · Natal' },
  },
  'tarot/quiz': {
    label: 'Spirit Quiz',
    subtitle: 'MBTI cognition × Jungian archetype × animal guide — a soul fingerprint in 25 questions.',
    mode: 'light',
    accent:    '#a16207',           // yellow-700 — warm gold
    accent2:   '#65a30d',           // lime-600 — sage
    surface:   '#fafaf9',
    text:      '#1c1917',
    muted:     '#78716c',
    border:    '#e7e5e4',
    bg: 'radial-gradient(900px 600px at 10% -10%, #fef9c350 0%, transparent 60%), radial-gradient(700px 500px at 100% 110%, #ecfccb60 0%, transparent 60%), #fafaf9',
    hero: { kind: 'soft-gradient', glyph: '◈', label: 'Spirit · Quiz' },
  },

  // ─── Songwriting Studio ───────────────────────────────────────
  'songwriting/poetry': {
    label: 'Poetry',
    subtitle: 'Sonnets, haiku, ghazals, free verse — 15 forms, your voice.',
    mode: 'light',
    accent:    '#27272a',           // zinc-800 — strong serif weight
    accent2:   '#dc2626',           // red-600 — single editorial mark
    surface:   '#fefefe',
    text:      '#09090b',
    muted:     '#71717a',
    border:    '#e4e4e7',
    bg: 'radial-gradient(1000px 700px at 50% -10%, #fef2f230 0%, transparent 60%), #fefefe',
    hero: { kind: 'oversized-serif', glyph: '¶', label: 'Songwriting · Poetry' },
  },
  'songwriting/lyrics': {
    label: 'Lyrics',
    subtitle: 'Era, genre, mood — write the song. Refine in chat. Run transforms.',
    mode: 'dark',
    accent:    '#f97316',           // orange-500 — neon hum without being garish
    accent2:   '#22d3ee',           // cyan-400
    surface:   '#0a0a0a',           // near-black
    text:      '#fafafa',
    muted:     '#a1a1aa',
    border:    '#27272a',
    bg: 'radial-gradient(700px 400px at 20% 20%, #c2410c25 0%, transparent 55%), radial-gradient(600px 400px at 90% 80%, #0891b220 0%, transparent 60%), #0a0a0a',
    hero: { kind: 'record-label', glyph: '◉', label: 'Songwriting · Lyrics' },
  },

  // ─── Story / Memoir / Journal / Analyze ───────────────────────
  'story/fiction': {
    label: 'Fiction',
    subtitle: 'Long-form, scene-by-scene fiction with character continuity and a director\u2019s eye.',
    mode: 'dark',
    accent:    '#fbbf24',
    accent2:   '#9f1239',           // oxblood
    surface:   '#0c0a09',
    text:      '#fafaf9',
    muted:     '#a8a29e',
    border:    '#292524',
    bg: 'radial-gradient(1100px 700px at 50% -10%, #4c051540 0%, transparent 65%), radial-gradient(500px 300px at 80% 90%, #78350f50 0%, transparent 60%), #0c0a09',
    hero: { kind: 'cinema', glyph: '▣', label: 'Story · Fiction' },
  },
  'story/memoir': {
    label: 'Memoir',
    subtitle: 'Personal narrative — your real life, told the way you actually felt it.',
    mode: 'light',
    accent:    '#92400e',           // amber-800 — warm
    accent2:   '#9f1239',
    surface:   '#fef9f3',           // cream / soft butter
    text:      '#1c1917',
    muted:     '#78716c',
    border:    '#f5e6d3',
    bg: 'radial-gradient(900px 600px at 10% -10%, #fed7aa60 0%, transparent 60%), radial-gradient(700px 500px at 90% 110%, #fef3c750 0%, transparent 60%), #fef9f3',
    hero: { kind: 'intimate', glyph: '◊', label: 'Story · Memoir' },
  },
  'journal': {
    label: 'Journal',
    subtitle: 'Reflective writing with prompts shaped to what you actually want to unblock.',
    mode: 'light',
    accent:    '#15803d',           // green-700 — sage
    accent2:   '#a16207',
    surface:   '#f8faf8',
    text:      '#0c0a09',
    muted:     '#52525b',
    border:    '#e4e4e7',
    bg: 'radial-gradient(900px 600px at 80% -10%, #d1fae560 0%, transparent 60%), radial-gradient(700px 400px at 10% 110%, #fef9c360 0%, transparent 60%), #f8faf8',
    hero: { kind: 'meditative', glyph: '◌', label: 'Journal' },
  },
  'analyze': {
    label: 'Analyze',
    subtitle: 'Decode conversations — paste a thread, get a trauma-informed read.',
    mode: 'light',
    accent:    '#0e7490',           // cyan-700 — analytical steel
    accent2:   '#dc2626',
    surface:   '#fafafa',
    text:      '#0c0a09',
    muted:     '#71717a',
    border:    '#e4e4e7',
    bg: 'radial-gradient(900px 600px at 10% -10%, #cffafe50 0%, transparent 60%), radial-gradient(700px 400px at 100% 110%, #fee2e240 0%, transparent 60%), #fafafa',
    hero: { kind: 'analytical', glyph: '⌬', label: 'Analyze' },
  },
  'ad': {
    label: 'Ad',
    subtitle: 'Brand-grade ad concepts — headline, hero, layout, copy. Built for screens.',
    mode: 'light',
    accent:    '#be185d',           // pink-700 — contemporary brand
    accent2:   '#1d4ed8',
    surface:   '#fdfdfd',
    text:      '#0c0a09',
    muted:     '#71717a',
    border:    '#e4e4e7',
    bg: 'radial-gradient(900px 600px at 80% -10%, #fce7f350 0%, transparent 60%), radial-gradient(700px 400px at 10% 110%, #dbeafe50 0%, transparent 60%), #fdfdfd',
    hero: { kind: 'poster', glyph: '◧', label: 'Studio · Ad' },
  },
  'music_video': {
    label: 'Music Video',
    subtitle: 'Director\u2019s treatment — shot list, mood, palette, performance arc.',
    mode: 'dark',
    accent:    '#a855f7',           // violet-500
    accent2:   '#22d3ee',
    surface:   '#0a0a0f',
    text:      '#fafafa',
    muted:     '#a1a1aa',
    border:    '#27272a',
    bg: 'radial-gradient(800px 600px at 20% -10%, #6b21a850 0%, transparent 60%), radial-gradient(700px 500px at 100% 110%, #0e749050 0%, transparent 60%), #0a0a0f',
    hero: { kind: 'visualizer', glyph: '◢', label: 'Studio · Music Video' },
  },
};

/** Look up a theme by slug, with a safe fallback so the shell never breaks. */
export function getTheme(slug) {
  return STUDIO_THEMES[slug] || STUDIO_THEMES['tarot/learn'];
}
