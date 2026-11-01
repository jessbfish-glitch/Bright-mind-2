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
  // A single cohesive "Tarot world": mystical + cosmic. One family palette
  // running across all five sub-pages — deep indigos, royal purples, midnight
  // blues, and a lot of glittering, candlelit antique gold. No silver, no greys.
  // Each sub-page is a different *room* in the same universe.

  // ROOM 1 — "The Atlas": the cathedral library at dusk. Light amethyst
  // vellum, royal amethyst ink, foil-gold leaf. The most legible / readable room.
  'tarot/learn': {
    label: 'The Atlas',
    subtitle: 'Learn the deck — suits, majors, spreads, and how a reading actually flows.',
    mode: 'light',
    accent:    '#7c3aed',        // saturated royal amethyst
    accent2:   '#eab308',        // vibrant gold leaf
    surface:   '#ede0f8',        // deep amethyst vellum
    text:      '#1a0f3a',        // deep amethyst ink (almost-black with violet)
    muted:     '#6b5a7f',        // dusted plum
    border:    '#e6d9f0',        // soft amethyst edge
    studioFamily: 'tarot',
    bg:
      'radial-gradient(1100px 700px at 85% -10%, #e9d5ff70 0%, transparent 60%), ' +
      'radial-gradient(900px 600px at -10% 110%, #a78bfa40 0%, transparent 55%), ' +
      'radial-gradient(500px 400px at 50% 50%, #f9a8d420 0%, transparent 70%), ' +
      '#f4eef9',
    hero: { kind: 'editorial', glyph: '✦', label: 'Tarot · Atlas' },
    grain: 0.05,
  },

  // ROOM 2 — "The Draw": the candlelit séance table. Deepest velvet of the
  // five rooms. A single drawn card lit by gold flame on indigo velvet.
  'tarot/pull': {
    label: 'The Draw',
    subtitle: 'Shuffle, draw, listen. A spread, a question, a reading.',
    mode: 'dark',
    accent:    '#fcd34d',        // glittering candle-flame gold
    accent2:   '#7c3aed',        // royal purple velvet
    surface:   '#0a0820',        // cosmic violet-black
    text:      '#f5f0fb',        // candlelight cool-cream
    muted:     '#7a6fa0',        // moonlit lavender
    border:    '#1f1b3d',        // velvet edge
    studioFamily: 'tarot',
    bg:
      'radial-gradient(900px 700px at 50% -15%, #2e1065 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 12% 110%, #4c1d9560 0%, transparent 60%), ' +
      'radial-gradient(500px 400px at 88% 100%, #b45309 0%, transparent 55%), ' +
      'radial-gradient(300px 240px at 50% 40%, #fcd34d22 0%, transparent 70%), ' +
      '#0a0820',
    hero: { kind: 'spotlight', glyph: '◐', label: 'Tarot · Draw' },
    grain: 0.07,
  },

  // ROOM 3 — "The Reading": the reader's desk at twilight. The bridge room
  // between the bright library and the candlelit table. Midnight indigo ink
  // on light sapphire-amethyst vellum, with violet accents.
  'tarot/interpret': {
    label: 'The Reading',
    subtitle: 'Type the cards you already pulled. Get a precise reading from a voice you choose.',
    mode: 'light',
    accent:    '#4338ca',        // saturated indigo
    accent2:   '#eab308',        // vibrant gold
    surface:   '#e0dff5',        // deep sapphire-amethyst vellum
    text:      '#1e1b4b',        // midnight blue ink
    muted:     '#6b6488',        // dusted twilight
    border:    '#d8d4ec',
    studioFamily: 'tarot',
    bg:
      'radial-gradient(900px 600px at 15% -10%, #c7d2fe50 0%, transparent 60%), ' +
      'radial-gradient(800px 500px at 100% 100%, #e9d5ff60 0%, transparent 55%), ' +
      'radial-gradient(400px 300px at 60% 40%, #a78bfa18 0%, transparent 70%), ' +
      '#ecebf6',
    hero: { kind: 'editor', glyph: '✎', label: 'Tarot · Reading' },
    grain: 0.05,
  },

  // ROOM 4 — "Star Chart": the cosmic observatory. The deepest, most spacious
  // room of the five. Pure nebula. Constellation gold on midnight indigo with
  // a deep amethyst aurora.
  'tarot/chart': {
    label: 'Star Chart',
    subtitle: 'Your natal chart from Swiss Ephemeris — sun, moon, rising, every planet, every house.',
    mode: 'dark',
    accent:    '#fbbf24',        // constellation gold
    accent2:   '#c084fc',        // amethyst nebula
    surface:   '#050418',        // deep cosmic void
    text:      '#f5f0fb',        // starlight cool-cream
    muted:     '#6b6398',        // dusted lavender
    border:    '#181539',
    studioFamily: 'tarot',
    bg:
      'radial-gradient(1200px 800px at 50% -15%, #1e1b4b 0%, transparent 70%), ' +
      'radial-gradient(900px 600px at 85% 110%, #581c87 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 8% 90%, #1e3a8a 0%, transparent 60%), ' +
      'radial-gradient(380px 280px at 70% 25%, #fcd34d1f 0%, transparent 70%), ' +
      'radial-gradient(280px 220px at 25% 60%, #f0abfc18 0%, transparent 70%), ' +
      '#050418',
    hero: { kind: 'cosmos', glyph: '⊹', label: 'Astrology · Natal' },
    grain: 0.06,
  },

  // ROOM 5 — "Spirit Quiz": the mystic's drawing room at twilight. Mid-dark.
  // Heavy on amethyst and royal violet, with champagne-gold candleglow.
  'tarot/quiz': {
    label: 'Spirit Quiz',
    subtitle: 'MBTI cognition × Jungian archetype × animal guide — a soul fingerprint in 25 questions.',
    mode: 'dark',
    accent:    '#e8c468',        // champagne candleglow
    accent2:   '#c084fc',        // amethyst light
    surface:   '#15102e',        // twilight amethyst
    text:      '#f5f0fb',        // candle cool-cream
    muted:     '#857bb0',        // misted lavender
    border:    '#2a2354',
    studioFamily: 'tarot',
    bg:
      'radial-gradient(900px 600px at 12% -10%, #4c1d9560 0%, transparent 60%), ' +
      'radial-gradient(800px 600px at 100% 110%, #6d28d950 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 60% 30%, #b8860b1c 0%, transparent 70%), ' +
      'radial-gradient(300px 240px at 30% 75%, #fcd34d18 0%, transparent 70%), ' +
      '#15102e',
    hero: { kind: 'soft-gradient', glyph: '◈', label: 'Spirit · Quiz' },
    grain: 0.06,
  },

  // ROOM 6 — "The Velvet Board": a freeform drag-and-drop spread builder.
  // Deep ink-blue velvet with emerald/amethyst undertones and gold
  // celestial embroidery — see /app/frontend/src/App.css `.bm-velvet-board`
  // for the CSS-only texture/sheen/embroidery implementation.
  'tarot/custom': {
    label: 'The Velvet Board',
    subtitle: 'Lay out your own spread by hand — drag positions anywhere, pin exact cards, and keep the layouts you love.',
    mode: 'dark',
    accent:    'hsl(152 52% 46%)',          // emerald thread
    accent2:   'hsl(268 62% 58%)',          // amethyst velvet
    surface:   'hsl(232 38% 12%)',          // deep ink-blue velvet
    text:      'hsl(45 85% 92%)',           // warm candlelight cream
    muted:     'hsl(230 18% 72%)',          // moonlit lavender-grey
    border:    'hsl(45 55% 35% / 0.35)',    // gold hairline
    studioFamily: 'tarot',
    bg:
      'radial-gradient(900px circle at 18% 12%, rgba(120, 255, 210, 0.10), transparent 55%), ' +
      'radial-gradient(900px circle at 82% 18%, rgba(170, 120, 255, 0.10), transparent 58%), ' +
      'radial-gradient(1100px circle at 50% 110%, rgba(255, 214, 120, 0.06), transparent 55%), ' +
      'linear-gradient(180deg, #070A18 0%, #070A18 35%, #050612 100%)',
    hero: { kind: 'constellation', glyph: '✦', label: 'Tarot · Custom Board' },
    grain: 0.06,
  },

  // ─── Songwriting Studio (Music family) ───────────────────────
  // Sapphire + teal jewel tones, with electric violet / magenta accents.
  // Per the magical-jewel theme spec.
  'songwriting/poetry': {
    label: 'Poetry',
    subtitle: 'Sonnets, haiku, ghazals, free verse — 15 forms, your voice.',
    mode: 'light',
    accent:    '#1e40af',        // deep sapphire ink
    accent2:   '#be185d',        // magenta serif mark
    surface:   '#f5f6fb',        // sapphire-tinted paper white
    text:      '#0a1124',        // sapphire-black
    muted:     '#5a6488',        // dusted blue
    border:    '#dde2f0',
    studioFamily: 'music',
    bg:
      'radial-gradient(1100px 700px at 50% -15%, #c7d2fe50 0%, transparent 60%), ' +
      'radial-gradient(400px 300px at 90% 90%, #f5d0fe45 0%, transparent 55%), ' +
      'radial-gradient(500px 380px at 10% 95%, #99f6e440 0%, transparent 60%), ' +
      '#f5f6fb',
    hero: { kind: 'oversized-serif', glyph: '¶', label: 'Songwriting · Poetry' },
    grain: 0.03,
  },

  // Notation Studio — amber/gold "instrument-panel" tone, echoing the
  // composer app's own accent color so the gate screen feels continuous
  // with what's behind it.
  'songwriting/notation': {
    label: 'Notation Studio',
    subtitle: 'Compose on a real staff, add lyrics under the melody, and play it back — sheet music made easy.',
    mode: 'dark',
    accent:    '#f59e0b',        // amber — matches the composer's own theme
    accent2:   '#a78bfa',        // soft violet counter-glow
    surface:   '#0f172a',
    text:      '#f1f5f9',
    muted:     '#94a3b8',
    border:    '#334155',
    studioFamily: 'music',
    bg:
      'radial-gradient(1100px 650px at 70% -10%, #1e3a5f 0%, transparent 60%), ' +
      'radial-gradient(600px 460px at 10% 95%, #f59e0b22 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 90% 90%, #a78bfa22 0%, transparent 60%), ' +
      '#0f172a',
    hero: { kind: 'record-label', glyph: '♪', label: 'Songwriting · Notation' },
    grain: 0.05,
  },

  'songwriting/lyrics': {
    label: 'Lyrics',
    subtitle: 'Era, genre, mood — write the song. Refine in chat. Run transforms.',
    mode: 'dark',
    accent:    '#ef4444',        // ruby-red — stage-blood energy
    accent2:   '#22d3ee',        // electric cyan — concert-light counter-glow
    surface:   '#0a0410',        // sapphire-black + garnet void
    text:      '#fff5f5',
    muted:     '#a68282',
    border:    '#2a0f14',
    studioFamily: 'music',
    bg:
      'radial-gradient(900px 700px at 18% -15%, #7f1d1d 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 95% 90%, #b91c1c60 0%, transparent 60%), ' +
      'radial-gradient(620px 480px at 55% 55%, #dc262640 0%, transparent 65%), ' +
      'radial-gradient(500px 400px at 8% 90%, #0e749040 0%, transparent 65%), ' +
      'radial-gradient(280px 220px at 75% 30%, #22d3ee20 0%, transparent 70%), ' +
      '#0a0410',
    hero: { kind: 'record-label', glyph: '◉', label: 'Songwriting · Lyrics' },
    grain: 0.07,
  },

  // ─── Story / Memoir / Journal (Writing family) ───────────────
  // Amethyst purple with rose-gold, garnet, and deep plum accents.
  // Per the magical-jewel theme spec.
  'story/fiction': {
    label: 'Fiction',
    subtitle: 'Long-form, scene-by-scene fiction with character continuity and a director\u2019s eye.',
    mode: 'dark',
    accent:    '#e879f9',        // magenta-violet jewel
    accent2:   '#fbbf24',        // rose-gold counter
    surface:   '#0e0820',        // deep amethyst void
    text:      '#fafaf9',
    muted:     '#9b8fc2',
    border:    '#251a40',
    studioFamily: 'writing',
    bg:
      'radial-gradient(1100px 700px at 50% -10%, #4c1d95 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 92% 95%, #9d174d50 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 8% 95%, #581c8740 0%, transparent 60%), ' +
      'radial-gradient(300px 240px at 50% 45%, #fbbf2418 0%, transparent 70%), ' +
      '#0e0820',
    hero: { kind: 'cinema', glyph: '▣', label: 'Story · Fiction' },
    grain: 0.05,
  },
  'story/memoir': {
    label: 'Memoir',
    subtitle: 'Personal narrative — your real life, told the way you actually felt it.',
    mode: 'light',
    accent:    '#7e22ce',        // royal amethyst
    accent2:   '#be185d',        // garnet rose
    surface:   '#f7f3fb',        // amethyst-tinted vellum
    text:      '#1c1033',        // amethyst-ink
    muted:     '#6e5a90',
    border:    '#e6dcef',
    studioFamily: 'writing',
    bg:
      'radial-gradient(900px 600px at 12% -10%, #d8b4fe60 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 92% 105%, #f9a8d455 0%, transparent 60%), ' +
      'radial-gradient(450px 320px at 55% 50%, #e9d5ff40 0%, transparent 70%), ' +
      '#f7f3fb',
    hero: { kind: 'intimate', glyph: '◊', label: 'Story · Memoir' },
    grain: 0.04,
  },
  'story/article': {
    label: 'Article',
    subtitle: 'Clear, well-structured nonfiction — essays, explainers, and write-ups that hold up.',
    mode: 'light',
    accent:    '#3730a3',        // deep indigo ink (editorial desk)
    accent2:   '#b45309',        // warm brass
    surface:   '#f5f6fb',        // cool paper, faint blue-grey tint
    text:      '#12131f',        // near-black ink
    muted:     '#6b7085',
    border:    '#e3e5f0',
    studioFamily: 'writing',
    bg:
      'radial-gradient(950px 620px at 88% -10%, #c7d2fe4a 0%, transparent 60%), ' +
      'radial-gradient(700px 480px at 6% 108%, #fde68a3a 0%, transparent 60%), ' +
      'radial-gradient(420px 320px at 50% 50%, #a5b4fc30 0%, transparent 70%), ' +
      '#f5f6fb',
    hero: { kind: 'editorial', glyph: '¶', label: 'Story · Article' },
    grain: 0.04,
  },
  'journal': {
    label: 'Journal',
    subtitle: 'Reflective writing with prompts shaped to what you actually want to unblock.',
    mode: 'light',
    accent:    '#7c3aed',        // saturated royal amethyst
    accent2:   '#dc2626',        // vibrant garnet
    surface:   '#ede0fa',        // deep amethyst cream
    text:      '#180c33',
    muted:     '#6c5a8c',
    border:    '#e2d8ee',
    studioFamily: 'writing',
    bg:
      'radial-gradient(900px 600px at 80% -10%, #ddd6fe50 0%, transparent 60%), ' +
      'radial-gradient(700px 400px at 10% 110%, #fbcfe855 0%, transparent 60%), ' +
      'radial-gradient(420px 300px at 50% 50%, #e9d5ff45 0%, transparent 70%), ' +
      '#f5f1fb',
    hero: { kind: 'meditative', glyph: '◌', label: 'Journal' },
    grain: 0.04,
  },
  'analyze': {
    label: 'Analyze',
    subtitle: 'Decode conversations — paste a thread, get a trauma-informed read.',
    mode: 'light',
    accent:    '#0e7490',          // teal jewel ink
    accent2:   '#be123c',          // garnet
    surface:   '#f3f7f9',          // cool teal-tinted neutral
    text:      '#062029',
    muted:     '#5c7b85',
    border:    '#dde6eb',
    bg: 'radial-gradient(900px 600px at 10% -10%, #cffafe55 0%, transparent 60%), radial-gradient(700px 400px at 100% 110%, #fbcfe830 0%, transparent 60%), #f3f7f9',
    hero: { kind: 'analytical', glyph: '⌬', label: 'Analyze' },
    grain: 0.04,
  },
  'ad': {
    label: 'Ad',
    subtitle: 'Brand-grade ad concepts — headline, hero, layout, copy. Built for screens.',
    mode: 'light',
    accent:    '#9f1239',          // garnet
    accent2:   '#1e3a8a',          // sapphire
    surface:   '#fafaff',          // cool sapphire-tinted white
    text:      '#0a0a0a',
    muted:     '#6b6b78',
    border:    '#e2e3ec',
    bg: 'radial-gradient(900px 600px at 80% -10%, #fecdd370 0%, transparent 60%), radial-gradient(700px 400px at 10% 110%, #c7d2fe50 0%, transparent 60%), #fafaff',
    hero: { kind: 'poster', glyph: '◧', label: 'Studio · Ad' },
    grain: 0.03,
  },
  'music_video': {
    label: 'Music Video',
    subtitle: 'Director\u2019s treatment — shot list, mood, palette, performance arc.',
    mode: 'dark',
    accent:    '#e11d48',           // ruby jewel
    accent2:   '#a855f7',           // amethyst pulse
    surface:   '#0a0816',           // sapphire-black void
    text:      '#faf7ff',
    muted:     '#7c7390',
    border:    '#1c1830',
    bg:
      'radial-gradient(800px 600px at 18% -10%, #4c1d9545 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 110%, #be123c40 0%, transparent 60%), ' +
      'radial-gradient(400px 320px at 55% 45%, #a855f720 0%, transparent 70%), ' +
      '#0a0816',
    hero: { kind: 'visualizer', glyph: '◢', label: 'Studio · Music Video' },
    grain: 0.06,
  },

  // ─── Chat / Imagine / Vision / PDF (single-page studios) ─────
  'chat': {
    label: 'Chat',
    subtitle: 'Ask anything — decisions, drafts, ideas. Your everyday AI workspace.',
    mode: 'dark',
    accent:    '#fbbf24',          // jewel topaz / citrine gold
    accent2:   '#22d3ee',          // sapphire-cyan pulse
    surface:   '#08081a',          // cool sapphire-black (no tan)
    text:      '#f8f9ff',          // cool cool-white
    muted:     '#7080a8',          // cool blue-grey
    border:    '#161a30',
    bg:
      'radial-gradient(900px 700px at 50% -15%, #1e3a8a40 0%, transparent 65%), ' +
      'radial-gradient(600px 500px at 12% 110%, #134e4a30 0%, transparent 60%), ' +
      'radial-gradient(400px 320px at 88% 95%, #f59e0b15 0%, transparent 65%), ' +
      '#08081a',
    hero: { kind: 'spotlight', glyph: '◆', label: 'Studio · Chat' },
    grain: 0.05,
  },
  'imagine': {
    label: 'Imagine',
    subtitle: 'Sketch a world. Light, color, mood — generate images with a printmaker\u2019s eye.',
    mode: 'light',
    accent:    '#a21caf',          // printmaker magenta ink
    accent2:   '#7e22ce',          // amethyst jewel
    surface:   '#f9f6fc',          // gallery white (amethyst-tinted, no tan)
    text:      '#0a0a0a',
    muted:     '#6b6b78',
    border:    '#ebe4f0',
    bg:
      'radial-gradient(1000px 700px at 90% -15%, #fae8ff55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at -10% 90%, #ddd6fe55 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 50% 50%, #fce7f330 0%, transparent 70%), ' +
      '#f9f6fc',
    hero: { kind: 'oversized-serif', glyph: '◬', label: 'Studio · Imagine' },
    grain: 0.03,
  },
  'vision': {
    label: 'Vision',
    subtitle: 'Cinematographer\u2019s reading room — paste an image, get a precise read.',
    mode: 'dark',
    accent:    '#10b981',          // emerald jewel
    accent2:   '#22d3ee',          // sapphire-cyan pulse
    surface:   '#04130d',          // deep emerald-black (no tan)
    text:      '#eef9f3',          // cool emerald-white
    muted:     '#6b8580',
    border:    '#0e221c',
    bg:
      'radial-gradient(900px 700px at 15% -10%, #064e3b50 0%, transparent 65%), ' +
      'radial-gradient(600px 500px at 100% 110%, #1e40af40 0%, transparent 60%), ' +
      'radial-gradient(400px 300px at 60% 50%, #10b98115 0%, transparent 70%), ' +
      '#04130d',
    hero: { kind: 'analytical', glyph: '◎', label: 'Analyze · Vision' },
    grain: 0.06,
  },
  'pdf': {
    label: 'Documents',
    subtitle: 'The archive room — summaries, citations, and clean reads on long PDFs.',
    mode: 'light',
    accent:    '#0e7490',          // archival teal jewel ink
    accent2:   '#1e3a8a',          // sapphire deep
    surface:   '#eef5f8',          // light teal-tinted vellum (no tan)
    text:      '#062029',
    muted:     '#5c7b85',
    border:    '#d4e1e8',
    bg:
      'radial-gradient(900px 600px at 12% -10%, #cffafe55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 110%, #dbeafe55 0%, transparent 60%), ' +
      'radial-gradient(400px 300px at 60% 40%, #0e749014 0%, transparent 70%), ' +
      '#eef5f8',
    hero: { kind: 'editor', glyph: '§', label: 'Analyze · Documents' },
    grain: 0.04,
  },
  // ── Animal Kingdom ────────────────────────────────────────────────────
  'animalkingdom': {
    label: 'Animal Kingdom',
    subtitle: 'Pets · Wildlife · Community — knowledge, care, kindness.',
    mode: 'dark',
    accent:    '#10b981',       // emerald jewel
    accent2:   '#f59e0b',       // sunlit amber
    surface:   '#04140d',
    text:      '#f0fdf4',
    muted:     '#7ea99a',
    border:    '#0f2820',
    bg:
      'radial-gradient(1100px 700px at 50% -10%, #064e3b 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 92% 100%, #b4530930 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 8% 100%, #14532d40 0%, transparent 60%), ' +
      '#04140d',
    hero: { kind: 'nature', glyph: '❦', label: 'Animal Kingdom' },
    grain: 0.06,
  },
  'animalkingdom/pets': {
    label: 'Pets',
    subtitle: 'Breed ID, body-language reads, daily care & emergency help.',
    mode: 'light',
    accent:    '#d97706',       // warm amber
    accent2:   '#059669',       // emerald counter
    surface:   '#fdf7ee',
    text:      '#231605',
    muted:     '#7c6a53',
    border:    '#ecdfc9',
    bg:
      'radial-gradient(900px 600px at 15% -10%, #fed7aa55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #d1fae555 0%, transparent 60%), ' +
      '#fdf7ee',
    hero: { kind: 'nature', glyph: '♡', label: 'Animal Kingdom · Pets' },
    grain: 0.04,
  },
  'animalkingdom/wildlife': {
    label: 'Wildlife',
    subtitle: 'Fascinating creatures, veganism 101, and nonprofits worth your time.',
    mode: 'dark',
    accent:    '#22c55e',       // living green
    accent2:   '#38bdf8',       // sky
    surface:   '#031610',
    text:      '#ecfdf5',
    muted:     '#89ac9d',
    border:    '#0a2c22',
    bg:
      'radial-gradient(1100px 700px at 60% -10%, #14532d 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 5% 100%, #0e749030 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 100% 90%, #22c55e25 0%, transparent 65%), ' +
      '#031610',
    hero: { kind: 'nature', glyph: '🌿', label: 'Animal Kingdom · Wildlife' },
    grain: 0.06,
  },
  'animalkingdom/community': {
    label: 'Community',
    subtitle: 'Homeless animals, feral cat TNR, and how to actually help.',
    mode: 'light',
    accent:    '#b45309',       // rich amber (rescue)
    accent2:   '#0f766e',       // deep teal
    surface:   '#fbf3e6',
    text:      '#26170a',
    muted:     '#7e6641',
    border:    '#ebd9bd',
    bg:
      'radial-gradient(900px 600px at 12% -10%, #fef3c755 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 100%, #ccfbf130 0%, transparent 60%), ' +
      '#fbf3e6',
    hero: { kind: 'nature', glyph: '⚘', label: 'Animal Kingdom · Community' },
    grain: 0.05,
  },
  // ── Shopping ──────────────────────────────────────────────────────────
  'shopping': {
    label: 'Shopping',
    subtitle: 'Products · Compare — smarter carts, safer choices.',
    mode: 'dark',
    accent:    '#f43f5e',       // rose jewel
    accent2:   '#8b5cf6',       // amethyst counter
    surface:   '#160414',
    text:      '#fff1f5',
    muted:     '#b58896',
    border:    '#2c0f22',
    bg:
      'radial-gradient(1100px 700px at 50% -10%, #4c1d3d 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 92% 100%, #7c3aed30 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 8% 100%, #f43f5e30 0%, transparent 60%), ' +
      '#160414',
    hero: { kind: 'boutique', glyph: '❦', label: 'Shopping' },
    grain: 0.06,
  },
  'shopping/products': {
    label: 'Products',
    subtitle: 'Ingredient decoder, recall lookup, and hidden health concerns.',
    mode: 'light',
    accent:    '#be123c',       // deep rose
    accent2:   '#059669',       // clean-label green
    surface:   '#fdf3f5',
    text:      '#280811',
    muted:     '#8a5867',
    border:    '#eecdd5',
    bg:
      'radial-gradient(900px 600px at 15% -10%, #ffd1dc55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #d1fae555 0%, transparent 60%), ' +
      '#fdf3f5',
    hero: { kind: 'boutique', glyph: '⌾', label: 'Shopping · Products' },
    grain: 0.04,
  },
  'shopping/compare': {
    label: 'Compare',
    subtitle: 'This vs That · This or That — objective, fast, cost-aware.',
    mode: 'dark',
    accent:    '#22d3ee',       // clear cyan
    accent2:   '#f43f5e',       // rose contrast
    surface:   '#051216',
    text:      '#ecfeff',
    muted:     '#7fa3ab',
    border:    '#0d2830',
    bg:
      'radial-gradient(1000px 650px at 60% -10%, #0e7490 0%, transparent 65%), ' +
      'radial-gradient(600px 400px at 5% 100%, #7c3aed25 0%, transparent 60%), ' +
      '#051216',
    hero: { kind: 'boutique', glyph: '⇌', label: 'Shopping · Compare' },
    grain: 0.06,
  },

  // ── Workshop ──────────────────────────────────────────────────────────
  'workshop': {
    label: 'Workshop Studio',
    subtitle: 'Build plans · Cut lists · Safety checklists for DIY & woodworking.',
    mode: 'light',
    accent:    '#b45309',       // sawdust amber
    accent2:   '#44403c',       // toolbox charcoal
    surface:   '#fdf6ec',
    text:      '#2b1c0f',
    muted:     '#8a7259',
    border:    '#e8d9c0',
    bg:
      'radial-gradient(900px 600px at 15% -10%, #fde8c855 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #44403c20 0%, transparent 60%), ' +
      '#fdf6ec',
    hero: { kind: 'craft', glyph: '⚒', label: 'Workshop' },
    grain: 0.05,
  },

  // ─── Self Improvement Studio ──────────────────────────────────────────
  // A "mirror" world: warm, human, honest. Unexpected accent pairing —
  // terracotta/copper (warmth, groundedness) against sage (growth, calm) —
  // deliberately avoiding the purple/violet already saturating Tarot/Writing
  // and the raw red/green clichés of "warning" and "growth" imagery.
  'selfimprovement': {
    label: 'Self Improvement',
    subtitle: 'Overall Perspective · Red Flags · Daily Encouragement · Better Me · Resources.',
    mode: 'dark',
    accent:    '#c17a54',       // warm terracotta / copper
    accent2:   '#2aa6a1',       // ocean-teal pop — breaks the brown-on-brown monotony
    surface:   '#170f0c',       // deep umber-black
    text:      '#faf3ec',
    muted:     '#a4897c',
    border:    '#2b1f1a',
    studioFamily: 'writing',
    bg:
      'radial-gradient(1100px 700px at 50% -10%, #4a2c1c 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 92% 100%, #35402f60 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 8% 100%, #5c331d40 0%, transparent 60%), ' +
      '#170f0c',
    hero: { kind: 'spotlight', glyph: '◑', label: 'Self Improvement' },
    grain: 0.06,
  },
  'selfimprovement/plans': {
    label: 'My Plans',
    subtitle: 'Every plan you\u2019ve saved, tracked in one place \u2014 one small next step at a time.',
    mode: 'dark',
    accent:    '#caa14a',       // warm gold — distinct from the terracotta family, signals "action/tracking"
    accent2:   '#3aa0a6',       // teal companion, consistent with the Self Improvement family
    surface:   '#120f0a',
    text:      '#f7efe0',
    muted:     '#a4927a',
    border:    '#241e14',
    studioFamily: 'writing',
    bg:
      'radial-gradient(1000px 650px at 50% -10%, #4a3a1c 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 90% 105%, #1f3a3850 0%, transparent 60%), ' +
      'radial-gradient(420px 300px at 10% 20%, #caa14a22 0%, transparent 70%), ' +
      '#120f0a',
    hero: { kind: 'spotlight', glyph: '◉', label: 'Self Improvement · My Plans' },
    grain: 0.05,
  },
  'selfimprovement/overview': {
    label: 'Overall Perspective',
    subtitle: 'Communication style, self-awareness, self-esteem, and where to grow — from everything you\u2019ve shared.',
    mode: 'light',
    accent:    '#a8552f',       // deep terracotta ink
    accent2:   '#0f766e',       // deep sea-teal — reads like "ink" on parchment
    surface:   '#f3e9df',       // warm parchment
    text:      '#2a1810',
    muted:     '#8a6d5c',
    border:    '#e3d2c2',
    studioFamily: 'writing',
    bg:
      'radial-gradient(900px 600px at 15% -10%, #f0d9bf55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #cfe0d055 0%, transparent 60%), ' +
      'radial-gradient(420px 300px at 55% 50%, #e8c8a640 0%, transparent 70%), ' +
      '#f3e9df',
    hero: { kind: 'editorial', glyph: '◑', label: 'Self Improvement · Overview' },
    grain: 0.04,
  },
  'selfimprovement/redflags': {
    label: 'My Red Flags',
    subtitle: 'An honest, compassionate read on patterns worth your attention.',
    mode: 'dark',
    accent:    '#c2542f',       // ember rust — serious, not cartoon-red
    accent2:   '#1b7c8a',       // cooler, bluer teal — diagnostic, not cliché warning-green
    surface:   '#120d0a',
    text:      '#f5ece5',
    muted:     '#8c7264',
    border:    '#241a14',
    studioFamily: 'writing',
    bg:
      'radial-gradient(900px 700px at 50% -15%, #4a1f0f 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 10% 110%, #33361f50 0%, transparent 60%), ' +
      'radial-gradient(380px 280px at 80% 20%, #c2542f22 0%, transparent 70%), ' +
      '#120d0a',
    hero: { kind: 'spotlight', glyph: '⚑', label: 'Self Improvement · Red Flags' },
    grain: 0.07,
  },
  'selfimprovement/no-sugarcoat': {
    label: "Don't Sugarcoat It",
    subtitle: 'The plain, unflattering truth about what\u2019s not working \u2014 and exactly what to do about it.',
    mode: 'dark',
    accent:    '#c94f3a',       // hard, hot rust-red — sharper than Red Flags' ember
    accent2:   '#2bc4d6',       // bright cyan-teal — "cold truth" energy, intentionally high-contrast
    surface:   '#0c0b0a',
    text:      '#f1ece5',
    muted:     '#82796f',
    border:    '#1e1b17',
    studioFamily: 'writing',
    bg:
      'radial-gradient(800px 600px at 50% -12%, #3a140f 0%, transparent 60%), ' +
      'radial-gradient(600px 480px at 90% 105%, #2a292650 0%, transparent 60%), ' +
      'radial-gradient(360px 260px at 15% 30%, #c94f3a20 0%, transparent 70%), ' +
      '#0c0b0a',
    hero: { kind: 'spotlight', glyph: '\u25b2', label: "Self Improvement · Don't Sugarcoat It" },
    grain: 0.08,
  },
  'selfimprovement/encouragement': {
    label: 'Daily Encouragement',
    subtitle: 'A short, honest message and one thing to sit with today.',
    mode: 'light',
    accent:    '#d98a3d',       // warm honey/amber
    accent2:   '#2a9d8f',       // soft green-teal — fresh morning air against honey/amber
    surface:   '#fdf3e4',       // buttery morning light
    text:      '#331f0c',
    muted:     '#9c7a52',
    border:    '#f2dfc0',
    studioFamily: 'writing',
    bg:
      'radial-gradient(900px 600px at 80% -10%, #fbe3b855 0%, transparent 60%), ' +
      'radial-gradient(700px 400px at 10% 110%, #dcecd455 0%, transparent 60%), ' +
      'radial-gradient(420px 300px at 50% 50%, #f7d69a40 0%, transparent 70%), ' +
      '#fdf3e4',
    hero: { kind: 'meditative', glyph: '☼', label: 'Self Improvement · Daily' },
    grain: 0.03,
  },
  'selfimprovement/better': {
    label: 'Better Me',
    subtitle: 'Pick a role — communicator, friend, parent, boss — get a guide grounded in your own patterns.',
    mode: 'dark',
    accent:    '#b5794a',       // warm oak / copper
    accent2:   '#1f9aa0',       // balanced teal — "systems + clarity" against dark oak
    surface:   '#140f0b',
    text:      '#f6ede3',
    muted:     '#93796a',
    border:    '#241c15',
    studioFamily: 'writing',
    bg:
      'radial-gradient(900px 700px at 18% -10%, #3f2a1750 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 95% 100%, #2f3a3440 0%, transparent 60%), ' +
      'radial-gradient(400px 320px at 55% 45%, #b5794a20 0%, transparent 70%), ' +
      '#140f0b',
    hero: { kind: 'analytical', glyph: '⚒', label: 'Self Improvement · Better Me' },
    grain: 0.05,
  },
  'selfimprovement/resources': {
    label: 'Resources',
    subtitle: 'Books, hotlines, and tools worth your time — curated, not affiliate links.',
    mode: 'light',
    accent:    '#4f7a63',       // deep sage
    accent2:   '#0e7490',       // teal-blue counter — stops the page reading as "more olive"
    surface:   '#eef2ec',
    text:      '#182019',
    muted:     '#6f8378',
    border:    '#dbe4dc',
    studioFamily: 'writing',
    bg:
      'radial-gradient(900px 600px at 12% -10%, #dbe8dd55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #efe0cc55 0%, transparent 60%), ' +
      '#eef2ec',
    hero: { kind: 'editor', glyph: '§', label: 'Self Improvement · Resources' },
    grain: 0.04,
  },
  'selfimprovement/timeline': {
    label: 'Growth Timeline',
    subtitle: 'How your Overall Perspective has changed as you keep journaling and chatting.',
    mode: 'dark',
    accent:    '#8a6a45',       // aged copper
    accent2:   '#2aa6a1',       // peacock-teal "progress line" pop, ties back to the hub
    surface:   '#14100c',
    text:      '#f4ede4',
    muted:     '#8f7c6a',
    border:    '#251f18',
    studioFamily: 'writing',
    bg:
      'radial-gradient(1000px 700px at 30% -10%, #3a2c1850 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 100% 100%, #22362b50 0%, transparent 60%), ' +
      '#14100c',
    hero: { kind: 'analytical', glyph: '↝', label: 'Self Improvement · Growth Timeline' },
    grain: 0.05,
  },
  'selfimprovement/career': {
    label: 'Career Paths',
    subtitle: 'Directions worth exploring, grounded in your own strengths and patterns.',
    mode: 'light',
    accent:    '#2f5d78',       // steady slate blue (trust/direction)
    accent2:   '#c17a3f',       // warm copper counter (opportunity)
    surface:   '#eff3f5',
    text:      '#16232b',
    muted:     '#5c727d',
    border:    '#dbe6ea',
    studioFamily: 'writing',
    bg:
      'radial-gradient(900px 600px at 88% -10%, #d3e3ea55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 6% 105%, #ecd8bf55 0%, transparent 60%), ' +
      '#eff3f5',
    hero: { kind: 'editorial', glyph: '↗', label: 'Self Improvement · Career Paths' },
    grain: 0.04,
  },
  'selfimprovement/gtky': {
    label: 'Getting to Know You',
    subtitle: 'Compile documents, photos, and past chats about someone into one timeline and memoir.',
    mode: 'dark',
    accent:    '#b5735a',       // faded-photograph sepia rose
    accent2:   '#1b8f9b',       // clearer, bluer teal — avoids competing with sepia nostalgia
    surface:   '#160f0d',
    text:      '#f6ece4',
    muted:     '#9c8175',
    border:    '#291c17',
    studioFamily: 'writing',
    bg:
      'radial-gradient(1000px 700px at 20% -10%, #4a2c2450 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 95% 105%, #2f3a2f45 0%, transparent 60%), ' +
      'radial-gradient(420px 320px at 55% 45%, #b5735a20 0%, transparent 70%), ' +
      '#160f0d',
    hero: { kind: 'analytical', glyph: '❖', label: 'Self Improvement · Getting to Know You' },
    grain: 0.06,
  },

  'selfimprovement/people': {
    label: 'People',
    subtitle: 'A private memory of who you talk about, with honest relationship breakdowns.',
    mode: 'dark',
    accent:    '#9c6a4a',       // warmer, deeper rosewood than GTKY's sepia — a close sibling, not a twin
    accent2:   '#2aa6a1',       // the same ocean-teal pop used across self-improvement's dark rooms
    surface:   '#140e0c',
    text:      '#f5ece3',
    muted:     '#9a7e71',
    border:    '#271b16',
    studioFamily: 'writing',
    bg:
      'radial-gradient(1000px 700px at 80% -10%, #4a2c2450 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 5% 105%, #1b8f9b30 0%, transparent 60%), ' +
      'radial-gradient(420px 320px at 45% 50%, #9c6a4a20 0%, transparent 70%), ' +
      '#140e0c',
    hero: { kind: 'analytical', glyph: '◈', label: 'Self Improvement · People' },
    grain: 0.06,
  },

  // ─── Reminders & Schedule Studio ────────────────────────────────────────
  // A calm, functional "planner desk" — denim blue (trust/focus) against
  // warm marigold (alert/alarm) — deliberately utilitarian, easy to scan.
  'schedule': {
    label: 'Reminders & Schedule',
    subtitle: 'Calendar · One-time & repeating events · Notes · Real alarms.',
    mode: 'light',
    accent:    '#3a5a8c',       // denim / slate blue
    accent2:   '#e08a3c',       // warm marigold (alarm accent)
    surface:   '#f4f6fa',
    text:      '#1b2433',
    muted:     '#647089',
    border:    '#dde3ee',
    studioFamily: 'default',
    bg:
      'radial-gradient(900px 600px at 90% -10%, #d8e2f455 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 5% 105%, #f6ddb955 0%, transparent 60%), ' +
      '#f4f6fa',
    hero: { kind: 'editor', glyph: '⏰', label: 'Reminders & Schedule' },
    grain: 0.03,
  },

  // ─── Financial Studio ────────────────────────────────────────────────
  // A "ledger & vault" world: unexpected pairing — warm brass/copper (the
  // coin, the fixture) against cool graphite slate (the ledger, the
  // safe door) — deliberately avoiding the obvious money-green cliché.
  'financial': {
    label: 'Financial Studio',
    subtitle: 'Bill Breakdown · Budget Helper · Resources — clarity, not judgment.',
    mode: 'dark',
    accent:    '#c08a4e',       // warm brass / coin copper
    accent2:   '#64748b',       // graphite slate
    surface:   '#0d1117',       // deep vault charcoal-navy
    text:      '#f3f1ec',
    muted:     '#8b93a3',
    border:    '#1f2530',
    studioFamily: 'default',
    bg:
      'radial-gradient(1100px 700px at 50% -10%, #2b2416 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 92% 100%, #1e2530 0%, transparent 60%), ' +
      'radial-gradient(500px 380px at 8% 100%, #c08a4e22 0%, transparent 60%), ' +
      '#0d1117',
    hero: { kind: 'spotlight', glyph: '◈', label: 'Financial Studio' },
    grain: 0.05,
  },
  'financial/bills': {
    label: 'The Ledger',
    subtitle: 'Paste a bill or snap a photo — I\u2019ll break it down line by line and flag what looks off.',
    mode: 'light',
    accent:    '#92400e',       // deep copper ledger ink
    accent2:   '#475569',       // slate counter
    surface:   '#f6f4f0',       // warm ledger paper
    text:      '#1c140a',
    muted:     '#7a6d5c',
    border:    '#e6ddd0',
    studioFamily: 'default',
    bg:
      'radial-gradient(900px 600px at 15% -10%, #fde8cf55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #cbd5e155 0%, transparent 60%), ' +
      'radial-gradient(420px 300px at 55% 50%, #92400e18 0%, transparent 70%), ' +
      '#f6f4f0',
    hero: { kind: 'editorial', glyph: '≡', label: 'Financial · Bills' },
    grain: 0.04,
  },
  'financial/budget': {
    label: 'The Vault',
    subtitle: 'Your income, expenses, and goals in — a real, personalized budget plan out.',
    mode: 'dark',
    accent:    '#ca8a04',       // brass-gold vault handle
    accent2:   '#475569',       // slate door
    surface:   '#0a0e14',       // deep vault black
    text:      '#f5f2ea',
    muted:     '#8a8f9c',
    border:    '#1b212c',
    studioFamily: 'default',
    bg:
      'radial-gradient(1000px 650px at 60% -10%, #4a3a1230 0%, transparent 65%), ' +
      'radial-gradient(600px 400px at 5% 100%, #1e293b50 0%, transparent 60%), ' +
      'radial-gradient(380px 280px at 80% 25%, #ca8a0420 0%, transparent 70%), ' +
      '#0a0e14',
    hero: { kind: 'analytical', glyph: '▣', label: 'Financial · Budget' },
    grain: 0.05,
  },
  'financial/resources': {
    label: 'The Directory',
    subtitle: 'Free credit counseling, debt relief, and assistance programs worth your time.',
    mode: 'light',
    accent:    '#334155',       // slate ink
    accent2:   '#b5651d',       // copper counter
    surface:   '#f1f4f6',       // cool directory grey
    text:      '#151a21',
    muted:     '#647089',
    border:    '#dde3ea',
    studioFamily: 'default',
    bg:
      'radial-gradient(900px 600px at 12% -10%, #dbe4ea55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #f2d8b855 0%, transparent 60%), ' +
      '#f1f4f6',
    hero: { kind: 'editor', glyph: '§', label: 'Financial · Resources' },
    grain: 0.04,
  },

  // ─── Face Analysis Studio ─────────────────────────────────────
  // A calm "portrait studio" world — warm clay + deep teal on cream
  // parchment. Evokes measurement/precision (a scanning ring glyph)
  // without ever feeling clinical or cold.
  'faceanalysis': {
    label: 'The Studio Light',
    subtitle: 'A deep, 18-zone AI face report — 227 tests, one sitting. Your photos are analyzed once to build your report, then never stored.',
    mode: 'light',
    accent:    '#c2664e',       // warm terracotta
    accent2:   '#2f6f6a',       // deep measuring-tape teal
    surface:   '#f3ece4',       // warm parchment
    text:      '#241c18',       // warm near-black ink
    muted:     '#8a7b71',
    border:    '#e6dccf',
    studioFamily: 'default',
    bg:
      'radial-gradient(1000px 650px at 85% -10%, #f0c4a840 0%, transparent 60%), ' +
      'radial-gradient(800px 550px at -10% 105%, #2f6f6a22 0%, transparent 60%), ' +
      'radial-gradient(420px 320px at 55% 45%, #c2664e14 0%, transparent 70%), ' +
      '#f6f0e9',
    hero: { kind: 'editorial', glyph: '◎', label: 'Face Analysis · Insights' },
    grain: 0.04,
  },
  'faceanalysis/makeup': {
    label: 'Makeup & Color',
    subtitle: 'A guided color-matching workspace, built from your own Deep Report.',
    mode: 'light',
    accent:    '#b5527a',       // dusty orchid
    accent2:   '#c2664e',       // terracotta (ties back to Face Analysis)
    surface:   '#f6ecf0',
    text:      '#2a1620',
    muted:     '#8a7078',
    border:    '#ecd9e2',
    studioFamily: 'default',
    bg:
      'radial-gradient(1000px 650px at 85% -10%, #f0a8c640 0%, transparent 60%), ' +
      'radial-gradient(800px 550px at -10% 105%, #c2664e22 0%, transparent 60%), ' +
      '#f8eef2',
    hero: { kind: 'editorial', glyph: '✦', label: 'Face Analysis · Makeup & Color' },
    grain: 0.04,
  },

  // ─── Skin Studio (moved out of Shopping, now top-level) ───────────────
  // Warm, clinical-but-soft coral/clay — same family as the old
  // "shopping/skin" sub-theme so returning users feel continuity, now with
  // its own home + sub-pages (Plan, Products, Routine, Face Insights).
  'skinstudio': {
    label: 'Skin Studio',
    subtitle: 'My Skin · My Products · My Routine · Face Insights — your whole skincare world.',
    mode: 'light',
    accent:    '#e11d48',       // rich coral
    accent2:   '#f59e0b',       // amber warmth
    surface:   '#fff6f2',
    text:      '#2a1109',
    muted:     '#8b5c4c',
    border:    '#f4dccf',
    studioFamily: 'default',
    bg:
      'radial-gradient(1000px 650px at 85% -10%, #fecdd355 0%, transparent 60%), ' +
      'radial-gradient(800px 550px at -10% 105%, #fed7aa55 0%, transparent 60%), ' +
      '#fff6f2',
    hero: { kind: 'boutique', glyph: '✿', label: 'Skin Studio' },
    grain: 0.04,
  },
  'skinstudio/plan': {
    label: 'My Skin',
    subtitle: 'Take the quiz, upload a lit photo, get a real routine + dupes.',
    mode: 'light',
    accent:    '#e11d48',
    accent2:   '#f59e0b',
    surface:   '#fff6f2',
    text:      '#2a1109',
    muted:     '#8b5c4c',
    border:    '#f4dccf',
    studioFamily: 'default',
    bg:
      'radial-gradient(900px 600px at 12% -10%, #fecdd355 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 100%, #fed7aa55 0%, transparent 60%), ' +
      '#fff6f2',
    hero: { kind: 'boutique', glyph: '✿', label: 'Skin Studio · My Skin' },
    grain: 0.04,
  },
  'skinstudio/products': {
    label: 'My Products',
    subtitle: 'Everything you actually use, in one shelf.',
    mode: 'light',
    accent:    '#be123c',
    accent2:   '#059669',
    surface:   '#fdf3f5',
    text:      '#280811',
    muted:     '#8a5867',
    border:    '#eecdd5',
    studioFamily: 'default',
    bg:
      'radial-gradient(900px 600px at 15% -10%, #ffd1dc55 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #d1fae555 0%, transparent 60%), ' +
      '#fdf3f5',
    hero: { kind: 'boutique', glyph: '⌾', label: 'Skin Studio · My Products' },
    grain: 0.04,
  },
  'skinstudio/routine': {
    label: 'My Routine',
    subtitle: 'Your AM and PM steps, in order, every day.',
    mode: 'light',
    accent:    '#d97706',
    accent2:   '#e11d48',
    surface:   '#fff8ef',
    text:      '#2b1a08',
    muted:     '#8c7154',
    border:    '#f3e2c7',
    studioFamily: 'default',
    bg:
      'radial-gradient(900px 600px at 12% -10%, #fde6c655 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at 100% 105%, #fecdd355 0%, transparent 60%), ' +
      '#fff8ef',
    hero: { kind: 'boutique', glyph: '◐', label: 'Skin Studio · My Routine' },
    grain: 0.04,
  },
  'skinstudio/results': {
    label: 'Face Insights',
    subtitle: 'Your Face Analysis skin + color findings, linked right here.',
    mode: 'light',
    accent:    '#c2664e',
    accent2:   '#2f6f6a',
    surface:   '#f3ece4',
    text:      '#241c18',
    muted:     '#8a7b71',
    border:    '#e6dccf',
    studioFamily: 'default',
    bg:
      'radial-gradient(900px 600px at 85% -10%, #f0c4a840 0%, transparent 60%), ' +
      'radial-gradient(700px 500px at -10% 105%, #2f6f6a22 0%, transparent 60%), ' +
      '#f6f0e9',
    hero: { kind: 'editorial', glyph: '◎', label: 'Skin Studio · Face Insights' },
    grain: 0.04,
  },

  // ─── Personal Library (top-level, home base above Chat) ───────────────
  // Deliberately brand-neutral: warm ink/ledger tones + the app's primary
  // gold, since this studio surfaces content from every other studio and
  // shouldn't visually compete with any one of them.
  'library': {
    label: 'Personal Library',
    subtitle: 'Everything you\u2019ve ever saved, chronologically, in one place.',
    mode: 'dark',
    accent:    '#d4a954',       // brand gold
    accent2:   '#8a93a6',       // quiet graphite-blue
    surface:   '#15130f',
    text:      '#f7f2e9',
    muted:     '#9b9384',
    border:    '#2b271e',
    studioFamily: 'default',
    bg:
      'radial-gradient(1000px 650px at 50% -10%, #3a2f1a 0%, transparent 65%), ' +
      'radial-gradient(700px 500px at 95% 105%, #2a2d3a30 0%, transparent 60%), ' +
      '#120f0c',
    hero: { kind: 'editorial', glyph: '☰', label: 'Personal Library' },
    grain: 0.05,
  },
};

export function getTheme(slug) {
  return STUDIO_THEMES[slug] || STUDIO_THEMES['tarot/learn'];
}

/**
 * Converts a '#rrggbb' hex color into the raw "H S% L%" triple format
 * Tailwind/shadcn CSS variables expect (consumed as `hsl(var(--x))`).
 * Used by ThemedStudioShell to scope shadcn's semantic color tokens
 * (card/background/foreground/muted/border) to each studio's own theme,
 * instead of leaving them on the site-wide light/dark toggle — which is
 * what previously made text unreadable in dark-mode studios whenever the
 * site-wide preference was set to "light".
 */
export function hexToHslTriple(hex) {
  if (!hex || typeof hex !== 'string') return '0 0% 50%';
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r: h = ((g - b) / d) % 6; break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4; break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/**
 * Resolve which top-level studio (as defined in `studios.js` / STUDIO_BY_KEY)
 * a given theme slug belongs to. Used by the per-studio "Library" feature in
 * ThemedStudioShell to know which conversation `mode`s belong to the studio
 * the user is currently inside.
 */
export function studioKeyForSlug(slug) {
  if (!slug) return null;
  if (slug.startsWith('tarot')) return 'tarot';
  if (slug.startsWith('songwriting') || slug === 'music_video') return 'songwriting';
  if (slug === 'journal' || slug.startsWith('story')) return 'writing';
  if (['analyze', 'vision', 'pdf'].includes(slug)) return 'analysis';
  if (slug.startsWith('animalkingdom')) return 'animalkingdom';
  if (slug.startsWith('shopping')) return 'shopping';
  if (slug.startsWith('skinstudio')) return 'skinstudio';
  if (slug === 'library') return 'library';
  if (slug.startsWith('selfimprovement')) return 'selfimprovement';
  if (slug === 'schedule') return 'schedule';
  if (slug.startsWith('financial')) return 'financial';
  if (slug.startsWith('faceanalysis')) return 'faceanalysis';
  if (slug === 'chat') return 'chat';
  if (slug === 'imagine') return 'imagine';
  if (slug === 'ad') return 'ad';
  if (slug === 'workshop') return 'workshop';
  return null;
}

/**
 * Resolve a theme slug for a given (studio key, sub-mode key).
 *
 * Studios with subModes (writing, analysis) use the sub-mode key (or a
 * "{key}/{sub}" path for "story"). Single-mode studios just use the
 * studio key.  Studios that already have dedicated themed routes
 * (tarot, songwriting) return `null` so callers can skip wrapping.
 */
export function getStudioThemeSlug(studioKey, subModeKey) {
  if (!studioKey) return null;
  if (studioKey === 'tarot' || studioKey === 'songwriting') return null;
  if (studioKey === 'writing') {
    if (subModeKey === 'journal') return 'journal';
    if (subModeKey === 'fiction') return 'story/fiction';
    if (subModeKey === 'memoir')  return 'story/memoir';
    if (subModeKey === 'article') return 'story/article';
    return 'journal';
  }
  if (studioKey === 'analysis') {
    if (subModeKey === 'analyze') return 'analyze';
    if (subModeKey === 'vision')  return 'vision';
    if (subModeKey === 'pdf')     return 'pdf';
    return 'analyze';
  }
  if (studioKey === 'animalkingdom') {
    if (subModeKey === 'pets')      return 'animalkingdom/pets';
    if (subModeKey === 'wildlife')  return 'animalkingdom/wildlife';
    if (subModeKey === 'community') return 'animalkingdom/community';
    return 'animalkingdom';
  }
  if (studioKey === 'shopping') {
    if (subModeKey === 'products') return 'shopping/products';
    if (subModeKey === 'compare')  return 'shopping/compare';
    return 'shopping';
  }
  if (studioKey === 'skinstudio') {
    if (subModeKey === 'plan')     return 'skinstudio/plan';
    if (subModeKey === 'products') return 'skinstudio/products';
    if (subModeKey === 'routine')  return 'skinstudio/routine';
    if (subModeKey === 'results')  return 'skinstudio/results';
    return 'skinstudio';
  }
  if (studioKey === 'selfimprovement') {
    if (subModeKey === 'overview')      return 'selfimprovement/overview';
    if (subModeKey === 'redflags')      return 'selfimprovement/redflags';
    if (subModeKey === 'encouragement') return 'selfimprovement/encouragement';
    if (subModeKey === 'better')        return 'selfimprovement/better';
    if (subModeKey === 'resources')     return 'selfimprovement/resources';
    if (subModeKey === 'timeline')      return 'selfimprovement/timeline';
    if (subModeKey === 'career')        return 'selfimprovement/career';
    return 'selfimprovement';
  }
  if (studioKey === 'schedule') return 'schedule';
  if (studioKey === 'financial') {
    if (subModeKey === 'bills')     return 'financial/bills';
    if (subModeKey === 'budget')    return 'financial/budget';
    if (subModeKey === 'resources') return 'financial/resources';
    return 'financial';
  }
  // Single-mode studios — slug equals the studio key.
  if (STUDIO_THEMES[studioKey]) return studioKey;
  return null;
}
