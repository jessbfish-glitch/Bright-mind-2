/**
 * faceReferenceImages — generic, celebrity-free stock-photo references used
 * purely as "what a tone/color/texture in this general family commonly
 * looks like" visual aids. These are NEVER tied to the user's own photo —
 * they are bucketed, illustrative comparisons only, picked from stock
 * libraries (Unsplash/Pexels), matched loosely from the AI's text/hex
 * output so the Color Guide and Deep Report feel concrete rather than
 * abstract hex chips alone.
 */

export const SKIN_TONE_REFERENCES = [
  {
    key: 'fair',
    label: 'Fair / light',
    url: 'https://images.unsplash.com/photo-1752245818739-890854ca3b81?crop=entropy&cs=srgb&fm=jpg&q=80&w=160&h=160&fit=crop',
    caption: 'A commonly seen fair / light tone',
  },
  {
    key: 'olive',
    label: 'Olive / medium',
    url: 'https://images.pexels.com/photos/7588356/pexels-photo-7588356.jpeg?auto=compress&cs=tinysrgb&w=160&h=160&fit=crop',
    caption: 'A commonly seen olive / medium tone',
  },
  {
    key: 'deep',
    label: 'Deep / rich',
    url: 'https://images.pexels.com/photos/31282938/pexels-photo-31282938.jpeg?auto=compress&cs=tinysrgb&w=160&h=160&fit=crop',
    caption: 'A commonly seen deep / rich tone',
  },
];

export const EYE_COLOR_REFERENCES = [
  {
    key: 'blue',
    label: 'Blue',
    url: 'https://images.unsplash.com/photo-1501621667575-af81f1f0bacc?crop=entropy&cs=srgb&fm=jpg&q=80&w=160&h=160&fit=crop',
    caption: 'A commonly seen blue eye color',
  },
  {
    key: 'green',
    label: 'Green',
    url: 'https://images.unsplash.com/photo-1591571285398-5336622cff10?crop=entropy&cs=srgb&fm=jpg&q=80&w=160&h=160&fit=crop',
    caption: 'A commonly seen green eye color',
  },
  {
    key: 'hazel',
    label: 'Hazel',
    url: 'https://images.pexels.com/photos/5997827/pexels-photo-5997827.jpeg?auto=compress&cs=tinysrgb&w=160&h=160&fit=crop',
    caption: 'A commonly seen hazel eye color',
  },
  {
    key: 'brown',
    label: 'Brown',
    url: 'https://images.unsplash.com/photo-1668337969181-8594075b4a9e?crop=entropy&cs=srgb&fm=jpg&q=80&w=160&h=160&fit=crop',
    caption: 'A commonly seen brown eye color',
  },
];

export const HAIR_TEXTURE_REFERENCES = [
  {
    key: 'straight',
    label: 'Straight',
    url: 'https://images.pexels.com/photos/7440067/pexels-photo-7440067.jpeg?auto=compress&cs=tinysrgb&w=160&h=160&fit=crop',
    caption: 'A commonly seen straight texture',
  },
  {
    key: 'wavy',
    label: 'Wavy',
    url: 'https://images.pexels.com/photos/29718696/pexels-photo-29718696.jpeg?auto=compress&cs=tinysrgb&w=160&h=160&fit=crop',
    caption: 'A commonly seen wavy texture',
  },
  {
    key: 'curly',
    label: 'Curly',
    url: 'https://images.pexels.com/photos/34244331/pexels-photo-34244331.jpeg?auto=compress&cs=tinysrgb&w=160&h=160&fit=crop',
    caption: 'A commonly seen curly texture',
  },
  {
    key: 'coily',
    label: 'Coily',
    url: 'https://images.pexels.com/photos/38552575/pexels-photo-38552575.jpeg?auto=compress&cs=tinysrgb&w=160&h=160&fit=crop',
    caption: 'A commonly seen coily / tightly-coiled texture',
  },
];

/** Relative luminance (0-255ish) from a hex color, used to bucket skin tone. */
function hexLuminance(hex) {
  if (!hex || typeof hex !== 'string') return null;
  const m = hex.replace('#', '');
  if (m.length !== 6) return null;
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return null;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Picks a generic skin-tone reference bucket from a hex (lightness) + name text. */
export function bucketSkinReference(hex, name) {
  const text = (name || '').toLowerCase();
  if (text.includes('deep') || text.includes('dark') || text.includes('rich espresso') || text.includes('deep espresso')) {
    return SKIN_TONE_REFERENCES.find((r) => r.key === 'deep');
  }
  if (text.includes('fair') || text.includes('porcelain') || text.includes('light')) {
    return SKIN_TONE_REFERENCES.find((r) => r.key === 'fair');
  }
  if (text.includes('olive') || text.includes('tan') || text.includes('medium') || text.includes('caramel')) {
    return SKIN_TONE_REFERENCES.find((r) => r.key === 'olive');
  }
  const lum = hexLuminance(hex);
  if (lum === null) return SKIN_TONE_REFERENCES.find((r) => r.key === 'olive');
  if (lum >= 190) return SKIN_TONE_REFERENCES.find((r) => r.key === 'fair');
  if (lum <= 110) return SKIN_TONE_REFERENCES.find((r) => r.key === 'deep');
  return SKIN_TONE_REFERENCES.find((r) => r.key === 'olive');
}

/** Picks a generic eye-color reference bucket from the AI's name/comparison text. */
export function bucketEyeReference(name, comparison) {
  const text = `${name || ''} ${comparison || ''}`.toLowerCase();
  if (text.includes('blue')) return EYE_COLOR_REFERENCES.find((r) => r.key === 'blue');
  if (text.includes('green')) return EYE_COLOR_REFERENCES.find((r) => r.key === 'green');
  if (text.includes('hazel') || text.includes('amber') || text.includes('gold-flecked')) {
    return EYE_COLOR_REFERENCES.find((r) => r.key === 'hazel');
  }
  return EYE_COLOR_REFERENCES.find((r) => r.key === 'brown');
}

/** Picks a generic hair-texture reference bucket from descriptive text (name + description). */
export function bucketHairTextureReference(text) {
  const t = (text || '').toLowerCase();
  if (t.includes('coil') || t.includes('kinky') || t.includes('4c') || t.includes('tightly coiled')) {
    return HAIR_TEXTURE_REFERENCES.find((r) => r.key === 'coily');
  }
  if (t.includes('curl') || t.includes('ringlet') || t.includes('afro')) {
    return HAIR_TEXTURE_REFERENCES.find((r) => r.key === 'curly');
  }
  if (t.includes('wave') || t.includes('wavy') || t.includes('beach')) {
    return HAIR_TEXTURE_REFERENCES.find((r) => r.key === 'wavy');
  }
  if (t.includes('straight') || t.includes('sleek') || t.includes('fringe') || t.includes('bob')) {
    return HAIR_TEXTURE_REFERENCES.find((r) => r.key === 'straight');
  }
  return null;
}
