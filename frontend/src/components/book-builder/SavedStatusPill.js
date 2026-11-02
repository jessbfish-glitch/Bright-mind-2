import { Check, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Visible autosave indicator — per design_guidelines.md "top_bar_and_saved_state".
 * Reads theme tokens only (no new hues). `status` is one of:
 * 'idle' | 'saving' | 'saved' | 'error'.
 */
export function SavedStatusPill({ status, theme, onRetry }) {
  if (status === 'idle') return null;

  if (status === 'saving') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs border"
        style={{ borderColor: theme.border, background: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', color: theme.muted }}
        role="status" aria-live="polite"
        data-testid="book-builder-save-status"
      >
        <Loader2 className="h-3 w-3 animate-spin" /> Saving…
      </span>
    );
  }

  if (status === 'error') {
    return (
      <Button
        size="sm" variant="ghost"
        className="h-7 gap-1.5 text-xs text-destructive hover:text-destructive px-2.5"
        onClick={onRetry}
        role="status" aria-live="polite"
        data-testid="book-builder-save-retry-button"
      >
        <AlertCircle className="h-3 w-3" /> Save failed · Retry
      </Button>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs border transition-colors duration-200"
      style={{ borderColor: `${theme.accent}48`, background: `${theme.accent}1a`, color: theme.text }}
      role="status" aria-live="polite"
      data-testid="book-builder-save-status"
    >
      <Check className="h-3 w-3" style={{ color: theme.accent }} /> Saved
    </span>
  );
}

export default SavedStatusPill;
