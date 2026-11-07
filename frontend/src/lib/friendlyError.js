// Turns raw network/server/mic errors into warm, plain-language messages.
export function friendlyError(e, fallback = 'Something went sideways. Please try again.') {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return "Looks like you're offline. Check your connection and I'll be right here when you're back.";
  }
  const status = e?.response?.status;
  const detail = e?.response?.data?.detail;
  if (e?.code === 'ECONNABORTED') return 'That took longer than expected. Please give it another try in a moment.';
  if (!e?.response && (e?.code === 'ERR_NETWORK' || e?.message === 'Network Error')) {
    return "I couldn't reach the server just now. Please check your connection and try again.";
  }
  if (status === 401) return 'Your session has ended. Please sign in again and we can pick up where you left off.';
  if (status === 429) return "You're going a little fast! Give it a few seconds and try again.";
  if (status === 413) return "That file is a bit too big for me. Try a smaller one, or split it into parts.";
  if (status >= 500) return 'Something hiccuped on our side. Please try again in a moment.';
  if (typeof detail === 'string' && detail.length < 220) return detail;
  return fallback;
}

export function friendlyMicError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return "I can't hear you yet. Please allow microphone access (tap the lock icon next to the web address), then try again.";
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return "I couldn't find a microphone. Plug one in or check your device's sound settings.";
  }
  if (name === 'NotReadableError') {
    return 'Your microphone seems busy with another app. Close it there and try again.';
  }
  return "I couldn't start your microphone. Please try again.";
}
