/**
 * Fixed per-studio environmental backgrounds — "Deep Jewel Tones + Crisp
 * White/Cream Negative Space" (final direction, confirmed by the user
 * after an earlier white/cream-only pass): the CANVAS itself is a rich,
 * deep, moving jewel-toned gradient (one shared system across the Hub +
 * every studio, not per-studio dark/brown environments — browns are
 * still forbidden), while actual content sits inside crisp white/cream
 * frosted-glass panels (see components/system/GlassPanel.js and the
 * "workspace frame" in ThemedStudioShell) for clean, legible breathing
 * room against the dramatic backdrop.
 *
 * `accent`/`accent2` are the two jewel hex values used for this studio's
 * glow blobs + any light accent chrome; one glow blob reads the
 * `--bm-px`/`--bm-py` CSS vars (see lib/interactiveGradient.js) so it
 * drifts toward the cursor — "reacts to user action".
 */

// Jewel reference palette (see design_guidelines.md hex_palette_reference).
// Deepened + widened for variety per user direction: no more blue/green-
// only — burnt orange, deep crimson, and a rich magenta-purple are now
// full first-class jewel tones alongside sapphire/emerald/teal.
const SAPPHIRE = '#1D4ED8';
const EMERALD = '#047857';
const AMETHYST = '#86198F'; // deep magenta-purple
const RUBY = '#9F1239';     // deep crimson
const TOPAZ = '#C2410C';    // burnt orange
const TEAL = '#0F766E';

// Mixes a jewel hex toward a near-black base (never pure gray/black, so
// the canvas always reads as "deep jewel", never flat charcoal).
function darkTint(hex, amt) {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  const mix = (c) => Math.round(c * (1 - amt) + 9 * amt);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

function wash(hexA, hexB) {
  const baseA = darkTint(hexA, 0.85);
  const baseB = darkTint(hexB, 0.9);
  return [
    // Cursor/autonomous-drift glow blob — the brightest, most saturated layer.
    `radial-gradient(58% 58% at var(--bm-px, 22%) var(--bm-py, 16%), ${hexA}59 0%, ${hexA}20 42%, transparent 68%)`,
    `radial-gradient(52% 52% at 14% 10%, ${hexA}4d 0%, transparent 62%)`,
    `radial-gradient(56% 50% at 87% 20%, ${hexB}47 0%, transparent 64%)`,
    `radial-gradient(60% 46% at 50% 106%, ${hexA}30 0%, transparent 66%)`,
    `linear-gradient(165deg, ${baseA} 0%, ${baseB} 55%, #06070D 100%)`,
  ].join(', ');
}

export const STUDIO_ENVIRONMENTS = {
  tarot:           { accent: AMETHYST, accent2: RUBY,     css: wash(AMETHYST, RUBY) },
  faceanalysis:    { accent: TEAL,     accent2: SAPPHIRE, css: wash(TEAL, SAPPHIRE) },
  skinstudio:      { accent: TOPAZ,    accent2: RUBY,     css: wash(TOPAZ, RUBY) },
  analysis:        { accent: SAPPHIRE, accent2: TEAL,     css: wash(SAPPHIRE, TEAL) },
  library:         { accent: RUBY,     accent2: TOPAZ,    css: wash(RUBY, TOPAZ) },
  chat:            { accent: SAPPHIRE, accent2: AMETHYST, css: wash(SAPPHIRE, AMETHYST) },
  writing:         { accent: AMETHYST, accent2: RUBY,     css: wash(AMETHYST, RUBY) },
  ad:              { accent: TOPAZ,    accent2: RUBY,     css: wash(TOPAZ, RUBY) },
  imagine:         { accent: AMETHYST, accent2: TEAL,     css: wash(AMETHYST, TEAL) },
  songwriting:     { accent: RUBY,     accent2: AMETHYST, css: wash(RUBY, AMETHYST) },
  animalkingdom:   { accent: EMERALD,  accent2: TOPAZ,    css: wash(EMERALD, TOPAZ) },
  shopping:        { accent: RUBY,     accent2: TOPAZ,    css: wash(RUBY, TOPAZ) },
  selfimprovement: { accent: EMERALD,  accent2: SAPPHIRE, css: wash(EMERALD, SAPPHIRE) },
  schedule:        { accent: SAPPHIRE, accent2: EMERALD,  css: wash(SAPPHIRE, EMERALD) },
  financial:       { accent: EMERALD,  accent2: SAPPHIRE, css: wash(EMERALD, SAPPHIRE) },
  workshop:        { accent: TOPAZ,    accent2: SAPPHIRE, css: wash(TOPAZ, SAPPHIRE) },
};

export function getStudioEnvironment(studioKey) {
  return STUDIO_ENVIRONMENTS[studioKey] || STUDIO_ENVIRONMENTS.chat;
}

// The Hub's own calm home-base wash — sapphire + teal, matching
// design_guidelines.md background_system.studio_environment_mapping.Hub.
export const HUB_ENVIRONMENT = {
  accent: SAPPHIRE,
  accent2: TEAL,
  css: wash(SAPPHIRE, TEAL),
};

export const JEWELS = { SAPPHIRE, EMERALD, AMETHYST, RUBY, TOPAZ, TEAL };
