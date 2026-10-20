/**
 * ContactLinkBar — lets the user link the current Analyze conversation to a
 * person in their Contacts memory. The AI can suggest a name from the
 * conversation text, but the user always has to click to confirm before
 * anything actually links (per the "suggest, don't auto-link" requirement).
 */
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { UserPlus, X, Sparkles, Check, Loader2 } from 'lucide-react';
import { ContactsAPI, ConvAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { Input } from '@/components/ui/input';

export default function ContactLinkBar({ conversationId, contactId, onLinked }) {
  const [open, setOpen] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [linkedName, setLinkedName] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [manualName, setManualName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ContactsAPI.list().then(({ data }) => setContacts(data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!contactId) { setLinkedName(null); return; }
    const c = contacts.find((x) => x.id === contactId);
    if (c) setLinkedName(c.name);
    else ContactsAPI.get(contactId).then(({ data }) => setLinkedName(data.name)).catch(() => {});
  }, [contactId, contacts]);

  const runSuggest = useCallback(async () => {
    setSuggesting(true);
    setSuggestions([]);
    try {
      const { data } = await ContactsAPI.suggest(conversationId);
      setSuggestions(data.names || []);
    } catch {
      /* silent — manual entry still works */
    } finally {
      setSuggesting(false);
    }
  }, [conversationId]);

  useEffect(() => {
    if (open && !contactId) runSuggest();
  }, [open, contactId, runSuggest]);

  const linkByName = async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      const existing = contacts.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
      let cid = existing?.id;
      if (!cid) {
        const { data } = await ContactsAPI.create(trimmed, 'Other', '');
        cid = data.id;
      }
      await ConvAPI.update(conversationId, { contact_id: cid });
      toast.success(`Linked to ${trimmed}`);
      setOpen(false);
      setManualName('');
      onLinked?.(cid);
    } catch {
      toast.error('Could not link this conversation');
    } finally {
      setBusy(false);
    }
  };

  const unlink = async () => {
    try {
      await ConvAPI.update(conversationId, { unlink_contact: true });
      onLinked?.(null);
      toast.success('Unlinked');
    } catch {
      toast.error('Could not unlink');
    }
  };

  if (contactId) {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs rounded-full pl-2.5 pr-1.5 py-1 bg-secondary"
        data-testid="contact-link-badge"
      >
        <UserPlus className="h-3 w-3" /> About: <span className="font-medium">{linkedName || '…'}</span>
        <button onClick={unlink} className="hover:bg-muted rounded-full p-0.5" aria-label="Unlink" data-testid="contact-unlink-button">
          <X className="h-3 w-3" />
        </button>
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" data-testid="contact-link-open-button">
          <UserPlus className="h-3.5 w-3.5" /> Link to a person
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72" data-testid="contact-link-popover">
        <div className="space-y-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">
              <Sparkles className="h-3 w-3" /> AI suggestions
            </div>
            {suggesting ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> Reading conversation…</div>
            ) : suggestions.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((name) => (
                  <button
                    key={name}
                    onClick={() => linkByName(name)}
                    disabled={busy}
                    className="inline-flex items-center gap-1 text-xs rounded-full px-2.5 py-1 border border-border hover:bg-secondary"
                    data-testid="contact-suggestion-chip"
                  >
                    <Check className="h-3 w-3" /> {name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No clear suggestion — add below.</p>
            )}
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Or choose / add a name</div>
            <div className="flex gap-1.5">
              <Input
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Name"
                className="h-8 text-sm"
                list="contact-names-list"
                data-testid="contact-manual-input"
              />
              <datalist id="contact-names-list">
                {contacts.map((c) => <option key={c.id} value={c.name} />)}
              </datalist>
              <Button size="sm" className="h-8 text-xs" onClick={() => linkByName(manualName)} disabled={busy || !manualName.trim()} data-testid="contact-manual-confirm-button">
                Link
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
