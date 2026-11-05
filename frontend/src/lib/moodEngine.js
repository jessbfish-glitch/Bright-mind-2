/**
 * Mood Engine — "The Living AI Hub" sentiment-driven palette.
 *
 * Source of truth for the palette values: /app/design_guidelines.md ->
 * design_tokens.mood_palettes_hsl. Values are HSL triples "H S% L%".
 *
 * How it behaves (per explicit product direction):
 *   - Mirrors a human conversation partner's expression: most replies only
 *     nudge the mood a little (an "even flow"); only a genuinely intense
 *     moment (classifier intensity >= INTENSE_THRESHOLD) causes a real,
 *     noticeable shift. A mild signal repeated twice, or sustained for
 *     20s+, is treated as a real (if gentle) mood drift rather than noise.
 *   - The actual CSS values are a continuous blend between the "neutral"
 *     palette and the target mood's palette, scaled by intensity — never a
 *     hard swap — so small changes genuinely look small.
 */

export const MOODS = ['neutral', 'joyful', 'calm', 'melancholy', 'tense'];

export const MOOD_META = {
  neutral: { label: 'Even keel', icon: 'Minus' },
  joyful: { label: 'Joyful', icon: 'Sparkles' },
  calm: { label: 'Calm', icon: 'Waves' },
  melancholy: { label: 'Tender', icon: 'CloudDrizzle' },
  tense: { label: 'Alert', icon: 'TriangleAlert' },
};

const PALETTES = {
  light: {
    neutral: {
      '--background': '38 35% 98%', '--foreground': '222 22% 12%',
      '--card': '0 0% 100%', '--card-foreground': '222 22% 12%',
      '--bm-surface-2': '36 30% 96%', '--muted': '36 22% 95%',
      '--muted-foreground': '222 10% 42%', '--border': '35 18% 88%',
      '--input': '35 18% 86%', '--primary': '43 78% 50%',
      '--primary-foreground': '222 22% 12%', '--ring': '43 78% 50%',
      '--accent': '36 26% 93%', '--accent-foreground': '222 22% 12%',
      '--bm-accent': '45 92% 60%', '--bm-accent-2': '185 45% 40%',
      '--bm-shadow': '222 20% 10%', '--bm-glow': '45 92% 60%',
      '--bm-chat-user': '43 70% 92%', '--bm-chat-ai': '0 0% 100%',
      '--bm-chat-border': '35 18% 88%',
    },
    joyful: {
      '--background': '34 55% 97%', '--foreground': '222 22% 12%',
      '--card': '0 0% 100%', '--card-foreground': '222 22% 12%',
      '--bm-surface-2': '33 45% 95%', '--muted': '33 35% 94%',
      '--muted-foreground': '222 10% 42%', '--border': '32 22% 86%',
      '--input': '32 22% 84%', '--primary': '41 92% 52%',
      '--primary-foreground': '222 22% 12%', '--ring': '41 92% 52%',
      '--accent': '33 40% 92%', '--accent-foreground': '222 22% 12%',
      '--bm-accent': '41 96% 58%', '--bm-accent-2': '165 55% 38%',
      '--bm-shadow': '222 20% 10%', '--bm-glow': '41 96% 58%',
      '--bm-chat-user': '41 85% 92%', '--bm-chat-ai': '0 0% 100%',
      '--bm-chat-border': '32 22% 86%',
    },
    calm: {
      '--background': '200 35% 97%', '--foreground': '222 22% 12%',
      '--card': '0 0% 100%', '--card-foreground': '222 22% 12%',
      '--bm-surface-2': '198 28% 95%', '--muted': '198 22% 94%',
      '--muted-foreground': '222 10% 42%', '--border': '200 18% 86%',
      '--input': '200 18% 84%', '--primary': '44 78% 50%',
      '--primary-foreground': '222 22% 12%', '--ring': '44 78% 50%',
      '--accent': '198 24% 92%', '--accent-foreground': '222 22% 12%',
      '--bm-accent': '44 88% 58%', '--bm-accent-2': '190 55% 36%',
      '--bm-shadow': '222 20% 10%', '--bm-glow': '190 55% 36%',
      '--bm-chat-user': '44 70% 92%', '--bm-chat-ai': '0 0% 100%',
      '--bm-chat-border': '200 18% 86%',
    },
    melancholy: {
      '--background': '220 22% 96%', '--foreground': '224 28% 14%',
      '--card': '0 0% 100%', '--card-foreground': '224 28% 14%',
      '--bm-surface-2': '220 18% 94%', '--muted': '220 14% 93%',
      '--muted-foreground': '224 10% 44%', '--border': '220 14% 86%',
      '--input': '220 14% 84%', '--primary': '42 70% 48%',
      '--primary-foreground': '224 28% 14%', '--ring': '42 70% 48%',
      '--accent': '220 16% 92%', '--accent-foreground': '224 28% 14%',
      '--bm-accent': '42 78% 56%', '--bm-accent-2': '215 35% 42%',
      '--bm-shadow': '224 22% 12%', '--bm-glow': '215 35% 42%',
      '--bm-chat-user': '42 55% 92%', '--bm-chat-ai': '0 0% 100%',
      '--bm-chat-border': '220 14% 86%',
    },
    tense: {
      '--background': '28 45% 96%', '--foreground': '222 22% 12%',
      '--card': '0 0% 100%', '--card-foreground': '222 22% 12%',
      '--bm-surface-2': '28 35% 94%', '--muted': '28 28% 93%',
      '--muted-foreground': '222 10% 42%', '--border': '28 18% 85%',
      '--input': '28 18% 83%', '--primary': '40 92% 50%',
      '--primary-foreground': '222 22% 12%', '--ring': '40 92% 50%',
      '--accent': '28 30% 91%', '--accent-foreground': '222 22% 12%',
      '--bm-accent': '40 96% 56%', '--bm-accent-2': '358 68% 42%',
      '--bm-shadow': '222 20% 10%', '--bm-glow': '40 96% 56%',
      '--bm-chat-user': '40 80% 92%', '--bm-chat-ai': '0 0% 100%',
      '--bm-chat-border': '28 18% 85%',
    },
  },
  dark: {
    neutral: {
      '--background': '225 22% 6%', '--foreground': '40 20% 96%',
      '--card': '225 18% 9%', '--card-foreground': '40 20% 96%',
      '--bm-surface-2': '225 16% 11%', '--muted': '225 14% 13%',
      '--muted-foreground': '40 10% 70%', '--border': '225 14% 18%',
      '--input': '225 14% 18%', '--primary': '45 92% 60%',
      '--primary-foreground': '225 22% 6%', '--ring': '45 92% 60%',
      '--accent': '225 14% 15%', '--accent-foreground': '40 20% 96%',
      '--bm-accent': '45 100% 70%', '--bm-accent-2': '185 55% 48%',
      '--bm-shadow': '225 30% 2%', '--bm-glow': '45 100% 70%',
      '--bm-chat-user': '45 35% 16%', '--bm-chat-ai': '225 18% 10%',
      '--bm-chat-border': '225 14% 18%',
    },
    joyful: {
      '--background': '228 22% 6%', '--foreground': '40 20% 96%',
      '--card': '228 18% 9%', '--card-foreground': '40 20% 96%',
      '--bm-surface-2': '228 16% 11%', '--muted': '228 14% 13%',
      '--muted-foreground': '40 10% 70%', '--border': '228 14% 18%',
      '--input': '228 14% 18%', '--primary': '43 100% 66%',
      '--primary-foreground': '228 22% 6%', '--ring': '43 100% 66%',
      '--accent': '228 14% 15%', '--accent-foreground': '40 20% 96%',
      '--bm-accent': '43 100% 72%', '--bm-accent-2': '165 55% 48%',
      '--bm-shadow': '228 30% 2%', '--bm-glow': '43 100% 72%',
      '--bm-chat-user': '43 40% 16%', '--bm-chat-ai': '228 18% 10%',
      '--bm-chat-border': '228 14% 18%',
    },
    calm: {
      '--background': '220 26% 6%', '--foreground': '40 20% 96%',
      '--card': '220 20% 9%', '--card-foreground': '40 20% 96%',
      '--bm-surface-2': '220 18% 11%', '--muted': '220 16% 13%',
      '--muted-foreground': '40 10% 70%', '--border': '220 16% 18%',
      '--input': '220 16% 18%', '--primary': '45 92% 60%',
      '--primary-foreground': '220 26% 6%', '--ring': '45 92% 60%',
      '--accent': '220 16% 15%', '--accent-foreground': '40 20% 96%',
      '--bm-accent': '45 100% 70%', '--bm-accent-2': '190 55% 48%',
      '--bm-shadow': '220 30% 2%', '--bm-glow': '190 55% 48%',
      '--bm-chat-user': '45 35% 16%', '--bm-chat-ai': '220 20% 10%',
      '--bm-chat-border': '220 16% 18%',
    },
    melancholy: {
      '--background': '230 28% 6%', '--foreground': '40 20% 96%',
      '--card': '230 22% 9%', '--card-foreground': '40 20% 96%',
      '--bm-surface-2': '230 20% 11%', '--muted': '230 18% 13%',
      '--muted-foreground': '40 10% 70%', '--border': '230 18% 18%',
      '--input': '230 18% 18%', '--primary': '44 85% 58%',
      '--primary-foreground': '230 28% 6%', '--ring': '44 85% 58%',
      '--accent': '230 18% 15%', '--accent-foreground': '40 20% 96%',
      '--bm-accent': '44 92% 66%', '--bm-accent-2': '215 35% 52%',
      '--bm-shadow': '230 30% 2%', '--bm-glow': '215 35% 52%',
      '--bm-chat-user': '44 30% 16%', '--bm-chat-ai': '230 22% 10%',
      '--bm-chat-border': '230 18% 18%',
    },
    tense: {
      '--background': '226 22% 6%', '--foreground': '40 20% 96%',
      '--card': '226 18% 9%', '--card-foreground': '40 20% 96%',
      '--bm-surface-2': '226 16% 11%', '--muted': '226 14% 13%',
      '--muted-foreground': '40 10% 70%', '--border': '226 14% 18%',
      '--input': '226 14% 18%', '--primary': '43 100% 64%',
      '--primary-foreground': '226 22% 6%', '--ring': '43 100% 64%',
      '--accent': '226 14% 15%', '--accent-foreground': '40 20% 96%',
      '--bm-accent': '43 100% 70%', '--bm-accent-2': '358 72% 58%',
      '--bm-shadow': '226 30% 2%', '--bm-glow': '43 100% 70%',
      '--bm-chat-user': '43 40% 16%', '--bm-chat-ai': '226 18% 10%',
      '--bm-chat-border': '226 14% 18%',
    },
  },
};

function parseHsl(str) {
  const [h, s, l] = str.split(' ').map((p) => parseFloat(p));
  return { h, s, l };
}

function lerp(a, b, t) { return a + (b - a) * t; }

function lerpHue(a, b, t) {
  let diff = ((b - a + 540) % 360) - 180; // shortest path, handles wraparound
  return (a + diff * t + 360) % 360;
}

function blendToken(neutralStr, targetStr, t) {
  if (t <= 0) return neutralStr;
  if (t >= 1) return targetStr;
  const n = parseHsl(neutralStr);
  const x = parseHsl(targetStr);
  const h = lerpHue(n.h, x.h, t);
  const s = lerp(n.s, x.s, t);
  const l = lerp(n.l, x.l, t);
  return `${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%`;
}

function isDarkMode() {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
}

// ---------------------------------------------------------------------
// Lux Autumnal & Cinematic Glass redesign — the Mood Engine used to call
// applyBlend() on every update, overwriting --background/--card/--muted/
// etc. directly on <html>, which is what made studio (and hub) page
// backgrounds visibly shift with conversational mood. Per the explicit
// product pivot, backgrounds are now FIXED per studio (see
// lib/studioEnvironments.js) and mood must ONLY drive the floating 3D
// companion's glow/motion. applyBlend/PALETTES are kept below (unused by
// the DOM) only because MOOD_COLOR_HEX derives from the same palette
// language; nothing here writes to document.documentElement anymore.
// ---------------------------------------------------------------------

// Discrete, hand-picked companion tint per mood lane — simpler and more
// predictable for a 3D material's emissive/rim-light color than
// continuously blended HSL, and keeps the companion visually calm rather
// than flickering between hues on every reply.
const MOOD_COLOR_HEX = {
  neutral: '#2563EB',     // sapphire — the resting glow
  joyful: '#F59E0B',      // topaz
  calm: '#0EA5A4',        // deep teal
  melancholy: '#8B5CF6',  // amethyst
  tense: '#E11D48',       // ruby (never a harsh pure red)
};

export function getMoodColorHex(mood) {
  return MOOD_COLOR_HEX[mood] || MOOD_COLOR_HEX.neutral;
}

function applyBlend(mood, intensity) {
  if (typeof document === 'undefined') return;
  const mode = isDarkMode() ? 'dark' : 'light';
  const neutral = PALETTES[mode].neutral;
  const target = PALETTES[mode][mood] || neutral;
  const root = document.documentElement;
  // Only the companion-facing tokens are written now — never the shared
  // --background/--card/--muted/--accent tokens that page/body chrome
  // reads from (those stay FIXED, per the design pivot).
  const companionOnlyKeys = ['--bm-accent', '--bm-accent-2', '--bm-glow'];
  for (const key of companionOnlyKeys) {
    root.style.setProperty(key, blendToken(neutral[key], target[key], intensity));
  }
  root.setAttribute('data-mood', mood);
}

// ---- Smoothing / debounce store -------------------------------------
const INTENSE_THRESHOLD = 0.72;
const CONFIRM_WINDOW_MS = 20000;

const listeners = new Set();
let state = {
  mood: 'neutral',
  intensity: 0,
  reducedMotion: false,
};
let _pendingMood = null;
let _pendingCount = 0;
let _lastSwitchTs = 0;

function notify() {
  for (const fn of listeners) fn(state);
  if (!state.reducedMotion) {
    applyBlend(state.mood, state.intensity);
  } else {
    // Reduced motion: snap instead of smoothly transition, and keep the
    // palette shift modest so it never reads as flashing.
    applyBlend(state.mood, Math.min(state.intensity, 0.5));
  }
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

export const moodStore = {
  getState() { return state; },

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  setReducedMotion(v) {
    state = { ...state, reducedMotion: !!v };
    notify();
  },

  /** Call with the (mood, intensity) a reply was classified as. */
  reportMood(rawMood, rawIntensity) {
    const mood = MOODS.includes(rawMood) ? rawMood : 'neutral';
    const intensity = clamp01(Number(rawIntensity) || 0);
    const now = Date.now();

    if (mood === 'neutral' || mood === state.mood) {
      // Same lane — just ease the intensity toward the new reading so a
      // conversation that's consistently calm/joyful slowly deepens, and
      // one that cools off slowly fades back toward even-keel.
      const nextIntensity = state.intensity * 0.45 + intensity * 0.55;
      state = { ...state, intensity: clamp01(nextIntensity) };
      _pendingMood = null;
      _pendingCount = 0;
      notify();
      return;
    }

    if (intensity >= INTENSE_THRESHOLD) {
      // A genuinely intense moment — react for real, right away.
      state = { ...state, mood, intensity: Math.max(intensity, 0.65) };
      _lastSwitchTs = now;
      _pendingMood = null;
      _pendingCount = 0;
      notify();
      return;
    }

    // A mild signal in a *different* direction than the current mood.
    const sinceSwitch = now - _lastSwitchTs;
    if (_pendingMood === mood) {
      _pendingCount += 1;
    } else {
      _pendingMood = mood;
      _pendingCount = 1;
    }
    if (_pendingCount >= 2 || sinceSwitch > CONFIRM_WINDOW_MS) {
      // The drift repeated or persisted — treat it as real, but gentle.
      state = { ...state, mood, intensity: Math.max(intensity, 0.3) };
      _lastSwitchTs = now;
      _pendingMood = null;
      _pendingCount = 0;
    } else {
      // Just a light touch — a slightly more serious/brighter line in an
      // otherwise even conversation. Nudge intensity a little without
      // actually changing the mood lane.
      state = { ...state, intensity: clamp01(state.intensity + intensity * 0.1) };
    }
    notify();
  },

  /** Called once on mount to paint the initial (neutral) palette. */
  init() {
    applyBlend(state.mood, state.intensity);
  },

  /** Re-applies the current mood/intensity — used when light/dark mode
   * flips, since the underlying HSL values differ per mode. */
  repaint() {
    notify();
  },
};
