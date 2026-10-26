/**
 * secureStorage — encrypts-at-rest the handful of localStorage values that
 * carry actual personal CONTENT (saved chat threads), so they aren't sitting
 * in the browser's storage as plain, grep-able text.
 *
 * THREAT MODEL (be honest about what this does and doesn't do):
 *   - Auth was already moved to an httpOnly cookie (see AuthContext.js) — no
 *     token/session secret has lived in localStorage for a while. This util
 *     is about the REMAINING risk: saved conversation content (Studio Canvas
 *     Refine threads, Subject Chat threads) sitting as plaintext JSON.
 *   - Defends against: casual inspection of localStorage (devtools/disk),
 *     browser extensions or basic scripts that read `localStorage` directly,
 *     and a simple XSS payload that just dumps storage contents.
 *   - Does NOT defend against a fully-capable XSS that can execute arbitrary
 *     JS in-page (it could call these same functions to decrypt) — no
 *     client-side-only scheme can fully prevent that; this is standard,
 *     accepted practice for "at rest" protection, not a replacement for XSS
 *     prevention itself.
 *
 * HOW: a non-extractable AES-GCM CryptoKey is generated once per browser and
 * persisted as a CryptoKey object directly in IndexedDB (never as exportable
 * key bytes, never in localStorage). Values are encrypted with that key
 * before being written to localStorage, and decrypted transparently on read.
 * Legacy plaintext values already in localStorage are read through
 * transparently and re-saved encrypted on next write (silent migration).
 */

const DB_NAME = 'bm_secure_kv';
const STORE = 'keys';
const KEY_ID = 'local-enc-key-v1';

function supported() {
  return typeof indexedDB !== 'undefined' && typeof crypto !== 'undefined' && !!crypto.subtle;
}

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getOrCreateKey() {
  const db = await openDb();
  const existing = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(KEY_ID);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(key, KEY_ID);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return key;
}

let keyPromise = null;
function ensureKey() {
  if (!keyPromise) keyPromise = getOrCreateKey();
  return keyPromise;
}

function toB64(buf) {
  let binary = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
function fromB64(str) {
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const ENC_MARKER = '__bm_enc_v1__';

/** Encrypts `value` (a string) and writes it to localStorage under `key`. */
export async function secureSet(key, value) {
  if (!supported()) {
    try { localStorage.setItem(key, value); } catch { /* storage unavailable — nothing more we can do */ }
    return;
  }
  try {
    const cryptoKey = await ensureKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(value);
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, encoded);
    localStorage.setItem(key, JSON.stringify({ [ENC_MARKER]: 1, iv: toB64(iv), data: toB64(cipher) }));
  } catch {
    // Web Crypto failed for some reason — fall back to plaintext rather than
    // silently losing the feature (e.g. chat history would just vanish).
    try { localStorage.setItem(key, value); } catch { /* ignore */ }
  }
}

/** Reads + decrypts a value written by `secureSet`. Transparently returns
 * legacy plaintext values as-is (caller should re-save via secureSet to
 * migrate them going forward). Returns null if missing/undecryptable. */
export async function secureGet(key) {
  let raw;
  try { raw = localStorage.getItem(key); } catch { return null; }
  if (raw == null) return null;

  let parsed;
  try { parsed = JSON.parse(raw); } catch { return raw; } // legacy plaintext, not JSON at all
  if (!parsed || typeof parsed !== 'object' || !parsed[ENC_MARKER]) return raw; // legacy plaintext that happened to be valid JSON

  if (!supported()) return null; // encrypted but this browser can't decrypt — treat as unavailable, not a crash
  try {
    const cryptoKey = await ensureKey();
    const iv = fromB64(parsed.iv);
    const data = fromB64(parsed.data);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, cryptoKey, data);
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

export function secureRemove(key) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}
