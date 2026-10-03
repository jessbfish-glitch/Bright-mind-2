/**
 * Tiny shared logger for intentionally-swallowed, non-critical client-side
 * errors (storage write failures, offline API calls we deliberately fall
 * back from, optional browser API unavailability, etc).
 *
 * These are NOT real bugs — the calling code already has a graceful
 * fallback — but silent `catch {}` blocks make debugging genuinely broken
 * cases much harder to tell apart from expected ones. This gives visibility
 * in development (console.debug, not console.error — these are expected,
 * not alarming) without changing any behavior or adding user-facing noise.
 *
 * Mirrors the pattern already used in AuthContext.js.
 */
export function logSwallowed(where, err) {
  if (err && process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.debug(`[swallowed] ${where}`, err);
  }
}
