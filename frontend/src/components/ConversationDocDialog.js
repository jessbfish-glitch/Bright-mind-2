/**
 * ConversationDocDialog — "Document / PDF" view for any saved conversation,
 * opened from Personal Library. Compiles the conversation's replies into
 * one editable document (same idea as Book Builder's section editor), lets
 * you tweak the wording right on the site, and downloads/prints it as a PDF
 * via the browser's native print-to-PDF — the exact same zero-infra pattern
 * already used by the Picture Book viewer and the chat's own "Export PDF"
 * menu item. Edits are saved on the conversation as `doc_text`, separate
 * from the original message history, so editing the document never touches
 * the real chat thread.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { Loader2, Printer, Save, FileText } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ConvAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';

export const ConversationDocDialog = ({ conversationId, initialTitle, initialDocText, open, onOpenChange, onSaved }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    if (!open || !conversationId) return;
    setTitle(initialTitle || 'Untitled');
    (async () => {
      setLoading(true);
      try {
        if (initialDocText) {
          setText(initialDocText);
        } else {
          const { data } = await ConvAPI.messages(conversationId);
          const compiled = (data || [])
            .filter((m) => m.role === 'assistant' && m.text)
            .map((m) => m.text.trim())
            .join('\n\n');
          setText(compiled || '');
        }
      } catch (e) {
        logSwallowed('ConversationDocDialog: load', e);
        setText('');
      } finally {
        setLoading(false);
      }
    })();
  }, [open, conversationId, initialDocText, initialTitle]);

  const save = async () => {
    setSaving(true);
    try {
      await ConvAPI.update(conversationId, { title, doc_text: text });
      onSaved?.({ title, doc_text: text });
      return true;
    } catch {
      toast.error('Could not save — try again');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = async () => {
    if (await save()) toast.success('Saved');
  };

  const downloadPdf = async () => {
    const ok = await save();
    if (!ok) return;
    document.body.classList.add('bm-print-doc');
    window.print();
    setTimeout(() => document.body.classList.remove('bm-print-doc'), 600);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl w-[94vw] max-h-[85vh] flex flex-col" data-testid="conversation-doc-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><FileText className="h-4.5 w-4.5" /> Document / PDF</DialogTitle>
            <DialogDescription>Edit the text, then download it — saved separately from your original chat.</DialogDescription>
          </DialogHeader>
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground" data-testid="conversation-doc-loading">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 -mr-1">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Document title"
                data-testid="conversation-doc-title-input"
              />
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="min-h-[320px] text-sm leading-relaxed"
                placeholder="Nothing written here yet — start typing."
                data-testid="conversation-doc-textarea"
              />
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={handleSaveClick} disabled={saving || loading} className="gap-2" data-testid="conversation-doc-save-button">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save
            </Button>
            <Button onClick={downloadPdf} disabled={loading || saving} className="gap-2" data-testid="conversation-doc-download-button">
              <Printer className="h-4 w-4" /> Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Printable version — portaled to <body>, same pattern as PictureBookViewer */}
      {createPortal(
        <div className="bm-doc-print-root">
          <div className="bm-doc-print-page">
            <h1 className="bm-doc-print-title">{title}</h1>
            <div className="bm-doc-print-body">
              {(text || '').split('\n').map((line, i) => <p key={i}>{line || '\u00A0'}</p>)}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};

export default ConversationDocDialog;
