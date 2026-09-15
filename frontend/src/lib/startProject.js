/**
 * startProject — creates a fresh conversation for a studio sub-mode and
 * lands the user directly inside it (ChatPage), skipping the old
 * "prompt library" landing page that used to sit between a studio door and
 * an actual blank chat.
 *
 * Curated prompts + past projects for that studio are still one tap away
 * inside the chat itself (the "Library" and "History" buttons in the mode
 * switcher open them as closable drawers), so nothing is lost — the extra
 * click-through gate is just gone.
 */
import { ConvAPI } from '@/lib/api';

export async function startProject(nav, subMode, studioLabel, prompt = '') {
  if (!subMode) return null;
  const titleSeed = (subMode.label || studioLabel || 'New project').slice(0, 60);
  const { data: conv } = await ConvAPI.create(titleSeed, subMode.mode);
  // `genre` (fiction/memoir/article) isn't persisted on the conversation
  // document itself — ChatPage reads it once from this seed on first mount.
  sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({
    mode: subMode.mode,
    genre: subMode.genre || null,
    prompt: prompt || '',
  }));
  nav(`/c/${conv.id}`, { replace: true });
  return conv;
}
