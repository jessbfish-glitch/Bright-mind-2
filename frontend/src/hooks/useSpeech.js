/**
 * useSpeech — thin wrapper around window.speechSynthesis.
 *
 * Why a custom hook?  The browser API is event-driven and has subtle pitfalls:
 *   - getVoices() is empty on first call in Chrome; voices arrive async.
 *   - Long text (>32k chars) silently fails in some browsers, so we chunk.
 *   - There's no global "is speaking" reactive state — we have to derive it.
 *   - markdown text needs stripping before TTS otherwise the synth reads "asterisk asterisk".
 *
 * Persists the user's chosen voice + rate in localStorage so settings stick.
 *
 * SECURITY NOTE: The two values stored (`bm_tts_voice` = a voice URI string,
 * `bm_tts_rate` = a float 0.5..2) are non-sensitive UI preferences. No auth
 * tokens, PII, or user content are ever written here. Auth uses httpOnly
 * cookies (see AuthContext).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const VOICE_KEY = 'bm_tts_voice';
const RATE_KEY  = 'bm_tts_rate';
const MAX_CHUNK = 240; // characters per utterance (keep utterances short for responsiveness)

function stripMarkdown(md) {
  if (!md) return '';
  return md
    // code fences (drop entire block)
    .replace(/```[\s\S]*?```/g, ' ')
    // inline code
    .replace(/`([^`]+)`/g, '$1')
    // images ![alt](url) -> alt
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    // links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // headings, bold, italic, strikethrough, blockquote markers
    .replace(/^[#>\s]+/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    // horizontal rules
    .replace(/^-{3,}$/gm, '')
    // list bullets
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    // tables → just keep content separated by spaces
    .replace(/\|/g, ' ')
    // misc
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Split a long string into ~MAX_CHUNK-sized pieces that end on sentence-ish boundaries. */
function chunkText(s) {
  if (!s) return [];
  const chunks = [];
  let i = 0;
  while (i < s.length) {
    let end = Math.min(i + MAX_CHUNK, s.length);
    if (end < s.length) {
      // try to break on sentence end
      const slice = s.slice(i, end);
      const lastStop = Math.max(
        slice.lastIndexOf('. '),
        slice.lastIndexOf('! '),
        slice.lastIndexOf('? '),
        slice.lastIndexOf('\n'),
      );
      if (lastStop > MAX_CHUNK * 0.4) end = i + lastStop + 1;
    }
    const piece = s.slice(i, end).trim();
    if (piece) chunks.push(piece);
    i = end;
  }
  return chunks;
}

// Tiny helper for non-fatal failures (rare browser quirks, quota errors).
function _logTTS(where, err) {
  if (err && process.env.NODE_ENV !== 'production') {
    console.warn(`[tts] ${where}:`, err);
  }
}

export function useSpeech() {
  const synthAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices]   = useState([]);
  const [voiceURI, setVoiceURI] = useState(() => {
    try { return localStorage.getItem(VOICE_KEY) || ''; }
    catch (err) { _logTTS('read voice pref', err); return ''; }
  });
  const [rate, setRate] = useState(() => {
    try { return parseFloat(localStorage.getItem(RATE_KEY) || '1') || 1; }
    catch (err) { _logTTS('read rate pref', err); return 1; }
  });
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused]   = useState(false);

  // Track all queued utterances so we can cancel cleanly.
  const queueRef = useRef([]);
  const cancelledRef = useRef(false);

  // Load voices (async in Chromium)
  useEffect(() => {
    if (!synthAvailable) return;
    const load = () => {
      const list = window.speechSynthesis.getVoices() || [];
      setVoices(list);
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = null;
    };
  }, [synthAvailable]);

  // Persist voice / rate (best-effort — Safari private mode can throw)
  useEffect(() => {
    if (!voiceURI) return;
    try { localStorage.setItem(VOICE_KEY, voiceURI); }
    catch (err) { _logTTS('persist voice pref', err); }
  }, [voiceURI]);
  useEffect(() => {
    try { localStorage.setItem(RATE_KEY, String(rate)); }
    catch (err) { _logTTS('persist rate pref', err); }
  }, [rate]);

  // Try to default to an English natural voice if user hasn't picked one yet
  const defaultVoice = useMemo(() => {
    if (!voices.length) return null;
    if (voiceURI) {
      const found = voices.find(v => v.voiceURI === voiceURI);
      if (found) return found;
    }
    // Heuristic: prefer en-US, then en-*, then any voice tagged 'natural' / 'neural'
    const prio = [
      v => v.lang === 'en-US' && /natural|neural|enhanced|premium/i.test(v.name),
      v => v.lang === 'en-US',
      v => v.lang?.startsWith('en'),
      v => true,
    ];
    for (const pred of prio) {
      const found = voices.find(pred);
      if (found) return found;
    }
    return voices[0];
  }, [voices, voiceURI]);

  // Stop and clear queue
  const stop = useCallback(() => {
    if (!synthAvailable) return;
    cancelledRef.current = true;
    try { window.speechSynthesis.cancel(); }
    catch (err) { _logTTS('cancel()', err); }
    queueRef.current = [];
    setPlaying(false);
    setPaused(false);
  }, [synthAvailable]);

  // Speak a piece of text. Markdown is stripped automatically.
  const speak = useCallback((rawText) => {
    if (!synthAvailable) return;
    const clean = stripMarkdown(rawText || '');
    if (!clean) return;
    stop(); // cancel anything already speaking
    cancelledRef.current = false;
    const chunks = chunkText(clean);
    queueRef.current = chunks;
    setPlaying(true);
    setPaused(false);

    const voice = defaultVoice;
    let idx = 0;

    const next = () => {
      if (cancelledRef.current) { setPlaying(false); return; }
      if (idx >= chunks.length) { setPlaying(false); setPaused(false); return; }
      const u = new SpeechSynthesisUtterance(chunks[idx]);
      if (voice) u.voice = voice;
      u.rate  = rate;
      u.pitch = 1;
      u.onend = () => { idx += 1; next(); };
      u.onerror = (e) => {
        // 'interrupted' / 'canceled' are expected when we stop manually
        if (e?.error && !['interrupted', 'canceled'].includes(e.error)) {
          console.warn('TTS error:', e.error);
        }
        idx += 1;
        next();
      };
      try { window.speechSynthesis.speak(u); } catch (err) {
        console.warn('speak() failed:', err);
        idx += 1; next();
      }
    };
    next();
  }, [synthAvailable, defaultVoice, rate, stop]);

  const pause = useCallback(() => {
    if (!synthAvailable) return;
    try { window.speechSynthesis.pause(); setPaused(true); }
    catch (err) { _logTTS('pause()', err); }
  }, [synthAvailable]);

  const resume = useCallback(() => {
    if (!synthAvailable) return;
    try { window.speechSynthesis.resume(); setPaused(false); }
    catch (err) { _logTTS('resume()', err); }
  }, [synthAvailable]);

  // Stop on unmount so audio doesn't keep playing after page nav
  useEffect(() => () => { stop(); }, [stop]);

  return {
    supported: synthAvailable,
    voices,
    voice: defaultVoice,
    setVoiceURI,
    rate,
    setRate,
    playing,
    paused,
    speak,
    pause,
    resume,
    stop,
  };
}
