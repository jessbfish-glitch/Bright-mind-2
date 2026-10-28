/**
 * ContactsPanel — the "People" tab inside Analysis Studio.
 *
 * A private memory of the people you talk/write about: each contact can be
 * linked to one or more Analyze-mode conversations (from ChatPage's
 * ContactLinkPicker), and you can generate an on-demand, AI relationship
 * breakdown from everything linked to them.
 *
 * Phone contacts import uses the browser's native Contact Picker API —
 * only supported on Android Chrome today (iOS Safari blocks it entirely),
 * so we feature-detect and just hide the button everywhere else.
 */
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Users, Plus, Contact as ContactIcon, Smartphone, RefreshCw,
  Trash2, ArrowUpRight, Heart,
} from 'lucide-react';
import { ContactsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { SubjectChat } from '@/components/SubjectChat';

const REL_TYPES = ['Partner', 'Family', 'Friend', 'Coworker', 'Ex', 'Other'];

const supportsContactPicker = () =>
  typeof navigator !== 'undefined' && 'contacts' in navigator && 'ContactsManager' in window;

function formatRel(iso) {
  if (!iso) return '—';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

export default function ContactsPanel({ theme: t }) {
  const nav = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRel, setNewRel] = useState('Other');
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState(null);
  const [breakdownLoading, setBreakdownLoading] = useState(false);

  const load = () => {
    setLoading(true);
    ContactsAPI.list().then(({ data }) => setContacts(data || [])).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  // Deep-link support: a "View {Name}" chip elsewhere in the app (e.g. a
  // chat mention suggestion) can open this person directly via
  // /studio/selfimprovement/people?contact=<id>.
  useEffect(() => {
    const cid = searchParams.get('contact');
    if (!cid) return;
    ContactsAPI.get(cid)
      .then(({ data }) => setDetail(data))
      .catch(() => toast.error('Could not open that person'));
    // Clear the query param so refresh/closing doesn't re-trigger it, while
    // keeping the dialog open via local state.
    const next = new URLSearchParams(searchParams);
    next.delete('contact');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createContact = async () => {
    if (!newName.trim()) { toast.error('Give this person a name first'); return; }
    setSaving(true);
    try {
      await ContactsAPI.create(newName.trim(), newRel, newNotes.trim());
      toast.success(`${newName.trim()} added`);
      setAddOpen(false);
      setNewName(''); setNewRel('Other'); setNewNotes('');
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not add this person');
    } finally {
      setSaving(false);
    }
  };

  const importFromPhone = async () => {
    try {
      const props = ['name', 'tel'];
      const opts = { multiple: true };
      const picked = await navigator.contacts.select(props, opts);
      if (!picked || picked.length === 0) return;
      for (const p of picked) {
        const name = (p.name && p.name[0]) || 'Imported contact';
        const phone = (p.tel && p.tel[0]) || null;
        // eslint-disable-next-line no-await-in-loop
        await ContactsAPI.create(name, 'Other', '', phone);
      }
      toast.success(`Imported ${picked.length} contact${picked.length === 1 ? '' : 's'}`);
      load();
    } catch {
      toast.error('Import was cancelled or not available');
    }
  };

  const openDetail = async (c) => {
    try {
      const { data } = await ContactsAPI.get(c.id);
      setDetail(data);
    } catch {
      toast.error('Could not load this person');
    }
  };

  const regenerateBreakdown = async () => {
    if (!detail) return;
    setBreakdownLoading(true);
    try {
      const { data } = await ContactsAPI.regenerateBreakdown(detail.id);
      setDetail(data);
      toast.success('Breakdown updated');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not generate a breakdown yet');
    } finally {
      setBreakdownLoading(false);
    }
  };

  const removeContact = async (id) => {
    try {
      await ContactsAPI.remove(id);
      setDetail(null);
      toast.success('Removed');
      load();
    } catch {
      toast.error('Could not remove this person');
    }
  };

  return (
    <div className="mt-4" data-testid="contacts-panel">
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4" style={{ color: t?.accent }} />
          <h2 className="text-[11px] tracking-[0.22em] uppercase font-medium" style={{ color: t?.muted }}>
            People you&apos;ve talked about
          </h2>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {supportsContactPicker() && (
            <Button
              onClick={importFromPhone}
              variant="outline"
              className="h-9 gap-1.5 text-xs"
              style={{ borderColor: `${t?.accent}55`, color: t?.accent }}
              data-testid="contacts-import-phone-button"
            >
              <Smartphone className="h-3.5 w-3.5" /> Import from phone
            </Button>
          )}
          <Button
            onClick={() => setAddOpen(true)}
            className="magical-btn h-9 gap-1.5 border-0 text-white text-xs font-semibold"
            data-testid="contacts-add-button"
          >
            <Plus className="h-3.5 w-3.5" /> Add Person
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="text-sm p-8 text-center" style={{ color: t?.muted }}>Loading…</div>
      ) : contacts.length === 0 ? (
        <div
          className="rounded-2xl p-8 text-center text-sm border border-dashed"
          style={{ borderColor: t?.border, color: t?.muted }}
          data-testid="contacts-empty-state"
        >
          No one here yet. Add a person, then link an Analyze conversation to them —
          BrightMind will build a private relationship breakdown over time.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="contacts-grid">
          {contacts.map((c) => (
            <button
              key={c.id}
              onClick={() => openDetail(c)}
              className="magical-card group text-left rounded-2xl p-4"
              style={{
                background: t?.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.6)',
                border: `1px solid ${t?.border}`,
                borderLeft: `4px solid ${t?.accent}`,
                color: t?.text,
              }}
              data-testid="contact-card"
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <span className="font-semibold text-sm">{c.name}</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-50 group-hover:opacity-100 shrink-0" style={{ color: t?.accent }} />
              </div>
              <span
                className="inline-block text-[10px] uppercase tracking-wider rounded-full px-2 py-0.5 mb-2"
                style={{ background: `${t?.accent}18`, color: t?.accent }}
              >
                {c.relationship_type}
              </span>
              <p className="text-[11px]" style={{ color: t?.muted }}>
                {c.linked_conversations_count || 0} linked conversation{c.linked_conversations_count === 1 ? '' : 's'}
                {c.breakdown_text ? ` · breakdown ready` : ''}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Add person */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent data-testid="contacts-add-dialog">
          <DialogHeader>
            <DialogTitle>Add a person</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label htmlFor="contacts-add-name-input" className="sr-only">First name</label>
            <Input
              id="contacts-add-name-input"
              placeholder="First name"
              aria-label="First name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              data-testid="contacts-add-name-input"
            />
            <Select value={newRel} onValueChange={setNewRel}>
              <SelectTrigger data-testid="contacts-add-relationship-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {REL_TYPES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
            <label htmlFor="contacts-add-notes-input" className="sr-only">Notes (optional)</label>
            <Textarea
              id="contacts-add-notes-input"
              placeholder="Notes (optional) — how you know them, anything worth remembering"
              aria-label="Notes (optional)"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              rows={3}
              data-testid="contacts-add-notes-input"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={createContact} disabled={saving} data-testid="contacts-add-save-button">
              {saving ? 'Adding…' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail */}
      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-w-lg" data-testid="contact-detail-dialog">
          {detail && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle className="flex items-center gap-2" data-testid="contact-detail-name">
                    <ContactIcon className="h-4 w-4" /> {detail.name}
                  </DialogTitle>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="text-destructive" data-testid="contact-delete-button">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove {detail.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This removes the person and their breakdown. Linked conversations stay, just unlinked.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => removeContact(detail.id)} className="bg-destructive hover:bg-destructive/90">
                          Remove
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </DialogHeader>

              <div className="space-y-4">
                <span className="inline-block text-[10px] uppercase tracking-wider rounded-full px-2 py-0.5 bg-secondary">
                  {detail.relationship_type}
                </span>

                {detail.notes && <p className="text-sm text-muted-foreground">{detail.notes}</p>}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Heart className="h-3 w-3" /> Relationship breakdown
                    </span>
                    <Button
                      size="sm" variant="ghost"
                      onClick={regenerateBreakdown}
                      disabled={breakdownLoading}
                      className="h-7 text-xs gap-1"
                      data-testid="contact-regenerate-breakdown-button"
                    >
                      <RefreshCw className={`h-3 w-3 ${breakdownLoading ? 'animate-spin' : ''}`} />
                      {detail.breakdown_text ? 'Regenerate' : 'Generate'}
                    </Button>
                  </div>
                  {detail.breakdown_text ? (
                    <p className="text-sm leading-relaxed whitespace-pre-line rounded-xl bg-secondary/60 p-3" data-testid="contact-breakdown-text">
                      {detail.breakdown_text}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">
                      {detail.linked_conversations?.length
                        ? 'Not generated yet — click Generate above.'
                        : 'Link an Analyze conversation to this person first, then generate a breakdown.'}
                    </p>
                  )}
                </div>

                <div>
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Linked conversations ({detail.linked_conversations?.length || 0})
                  </span>
                  <div className="mt-1.5 space-y-1 max-h-40 overflow-y-auto">
                    {(detail.linked_conversations || []).map((c) => (
                      <button
                        key={c.id}
                        onClick={() => nav(`/c/${c.id}`)}
                        className="w-full text-left text-sm rounded-lg px-2.5 py-1.5 hover:bg-secondary flex items-center justify-between gap-2"
                        data-testid="contact-linked-conversation"
                      >
                        <span className="truncate">{c.title || 'Untitled'}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">{formatRel(c.updated_at)}</span>
                      </button>
                    ))}
                    {(!detail.linked_conversations || detail.linked_conversations.length === 0) && (
                      <p className="text-xs text-muted-foreground">
                        None yet — open an Analyze conversation and use &ldquo;Link to a person&rdquo; there.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <SubjectChat
                subjectType="person"
                subjectLabel={detail.name}
                subjectContext={[
                  `Relationship: ${detail.relationship_type || 'Other'}`,
                  detail.notes ? `Notes: ${detail.notes}` : '',
                  detail.breakdown_text ? `Existing relationship breakdown: ${detail.breakdown_text}` : '',
                ].filter(Boolean).join('\n')}
                storageKey={detail.id}
                accent="var(--studio-accent)"
                className="-mx-6 -mb-6 mt-2 rounded-b-lg overflow-hidden"
                testId="contact-subject-chat"
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
