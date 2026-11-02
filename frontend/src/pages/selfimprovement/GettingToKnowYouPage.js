/**
 * GettingToKnowYouPage — Self Improvement / Writing sub-studio.
 *
 * Compile everything you know about a specific person — old documents,
 * photos, screenshots of past chats, or pasted notes — into one running
 * profile, then ask the AI to weave it into an analytical TIMELINE and a
 * narrative MEMOIR.
 *
 * Two views in one component (mirrors BookBuilderPage's pattern):
 *   - No :profileId → list of saved people + "New Person"
 *   - :profileId set → that person's workspace (sources + synthesis)
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Plus, Loader2, Trash2, Sparkles, StickyNote, MessageSquareText, Image as ImageIcon,
  MoreVertical,
  FileText, Users, Clock, BookOpen, Pencil, ChevronDown, ChevronUp, X,
  Link2, Eye, AlertTriangle, HeartHandshake,
} from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Markdown } from '@/components/Markdown';
import { WhyThisButton } from './SelfImprovementReportCard';
import { getTheme } from '@/lib/studio-themes';
import { GTKYAPI, ContactsAPI } from '@/lib/api';
import { SubjectChat } from '@/components/SubjectChat';

const UNLINKED = '__none__';

const THEME_SLUG = 'selfimprovement/gtky';

// ---- Client-side image compression (mirrors Composer.js) -----------------
// Keeps phone-camera photos small before upload so batches don't time out.
const MAX_DIM = 1600;
const JPEG_QUALITY = 0.82;
const SKIP_COMPRESS_UNDER = 350 * 1024;

async function compressImage(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) return file;
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
  if (file.size <= SKIP_COMPRESS_UNDER) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    const newName = file.name.replace(/\.\w+$/, '') + '.jpg';
    return new File([blob], newName, { type: 'image/jpeg', lastModified: file.lastModified || Date.now() });
  } catch {
    return file;
  }
}

function timeAgo(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

const KIND_ICON = { note: StickyNote, chat_paste: MessageSquareText, photo: ImageIcon, document: FileText };
const KIND_LABEL = { note: 'Note', chat_paste: 'Past conversation', photo: 'Photo', document: 'Document' };

// ---------------------------------------------------------------- List view --

function ProfileListView({ theme }) {
  const nav = useNavigate();
  const [profiles, setProfiles] = useState(null);
  const [creating, setCreating] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRelationship, setNewRelationship] = useState('');

  useEffect(() => {
    GTKYAPI.list().then(({ data }) => setProfiles(data)).catch(() => setProfiles([]));
  }, []);

  const createProfile = async () => {
    if (creating) return;
    if (!newName.trim()) {
      toast.error('Give this person a name first');
      return;
    }
    setCreating(true);
    try {
      const { data } = await GTKYAPI.create(newName.trim(), newRelationship.trim());
      setShowNew(false);
      setNewName('');
      setNewRelationship('');
      nav(`/people/gtky/${data.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start a new profile');
    } finally {
      setCreating(false);
    }
  };

  return (
    <ThemedStudioShell
      slug={THEME_SLUG} backTo="/people" backLabel="People" testId="gtky-home"
      subnav={(
        <Button
          variant="outline" size="sm"
          className="h-7 rounded-full px-3 text-[11px] uppercase tracking-[0.18em] gap-1.5"
          onClick={() => nav('/people')}
          data-testid="gtky-switch-to-people"
        >
          <Users className="h-3.5 w-3.5" /> Contacts
        </Button>
      )}
    >
      <div className="mt-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold" style={{ color: theme.text }}>People you're getting to know</h2>
          <p className="text-sm mt-1" style={{ color: theme.muted }}>
            Gather documents, photos, and notes about someone — we'll help you build their timeline and memoir.
          </p>
        </div>
        <Button data-testid="gtky-new-person-btn" onClick={() => setShowNew(true)} style={{ background: theme.accent, color: '#160f0d' }}>
          <Plus className="h-4 w-4 mr-1.5" /> New Person
        </Button>
      </div>

      {profiles === null && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="gtky-loading">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      )}

      {profiles !== null && profiles.length === 0 && (
        <div className="mt-10 text-center py-12" data-testid="gtky-empty-state">
          <Users className="h-8 w-8 mx-auto mb-3" style={{ color: theme.accent }} />
          <p className="text-sm" style={{ color: theme.muted }}>No one yet — start by adding a person you want to get to know better.</p>
          <Button className="mt-4" variant="outline" onClick={() => setShowNew(true)} data-testid="gtky-empty-new-btn">
            <Plus className="h-4 w-4 mr-1.5" /> Add someone
          </Button>
        </div>
      )}

          {profiles !== null && profiles.length > 0 && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="gtky-profile-list">
              {profiles.map((p) => (
                <Card
                  key={p.id}
                  data-testid={`gtky-profile-card-${p.id}`}
                  className="p-5 transition-shadow hover:shadow-lg magical-card"
                  style={{ background: theme.mode === 'dark' ? '#1c1310' : '#fff', borderColor: theme.border }}
                >
                  <button
                    type="button"
                    className="text-left w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg"
                    onClick={() => nav(`/people/gtky/${p.id}`)}
                    aria-label={`Open ${p.subject_name}'s profile`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="h-9 w-9 rounded-full flex items-center justify-center" style={{ background: `${theme.accent}20`, color: theme.accent }}>
                        <Users className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-display font-bold text-base" style={{ color: theme.text }}>{p.subject_name}</div>
                        {p.relationship && <div className="text-xs" style={{ color: theme.muted }}>{p.relationship}</div>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      <Badge variant="outline" style={{ borderColor: theme.border, color: theme.muted }}>
                        {p.entries_count} source{p.entries_count === 1 ? '' : 's'}
                      </Badge>
                      {p.has_synthesis && (
                        <Badge style={{ background: `${theme.accent2}25`, color: theme.accent2, border: 'none' }}>
                          <Sparkles className="h-3 w-3 mr-1" /> Synthesized
                        </Badge>
                      )}
                      {p.contact_name && (
                        <Badge variant="outline" style={{ borderColor: theme.border, color: theme.muted }} data-testid={`gtky-profile-linked-badge-${p.id}`}>
                          <Link2 className="h-3 w-3 mr-1" /> {p.contact_name}
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] mt-3" style={{ color: theme.muted }}>Updated {timeAgo(p.updated_at)}</div>
                  </button>
                </Card>
              ))}
            </div>
          )}

      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent data-testid="gtky-new-person-dialog">
          <DialogHeader>
            <DialogTitle>Who do you want to get to know?</DialogTitle>
            <DialogDescription>Give them a name and, optionally, your relationship to them.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label htmlFor="gtky-name">Name or nickname</Label>
              <Input id="gtky-name" data-testid="gtky-name-input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Grandma Rose" autoFocus />
            </div>
            <div>
              <Label htmlFor="gtky-relationship">Relationship (optional)</Label>
              <Input id="gtky-relationship" data-testid="gtky-relationship-input" value={newRelationship} onChange={(e) => setNewRelationship(e.target.value)} placeholder="e.g. My grandmother" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNew(false)} data-testid="gtky-new-person-cancel">Cancel</Button>
            <Button onClick={createProfile} disabled={creating} data-testid="gtky-new-person-confirm">
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Start'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ThemedStudioShell>
  );
}

// ------------------------------------------------------------- Entry card --

function EntryCard({ entry, theme, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = KIND_ICON[entry.kind] || StickyNote;
  const text = entry.extracted_text || '';
  const isLong = text.length > 220;

  return (
    <div
      className="rounded-xl border p-3.5"
      style={{ borderColor: theme.border, background: theme.mode === 'dark' ? '#1c1310' : '#fff' }}
      data-testid={`gtky-entry-${entry.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7 w-7 rounded-full flex items-center justify-center shrink-0" style={{ background: `${theme.accent}20`, color: theme.accent }}>
            <Icon className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium truncate" style={{ color: theme.text }}>
              {entry.label || KIND_LABEL[entry.kind] || 'Note'}
            </div>
            <div className="text-[11px]" style={{ color: theme.muted }}>
              {KIND_LABEL[entry.kind]}{entry.source_name ? ` · ${entry.source_name}` : ''} · {timeAgo(entry.created_at)}
            </div>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="p-1.5 rounded-md hover:opacity-70 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{ color: theme.muted }}
              data-testid={`gtky-entry-menu-${entry.id}`}
              aria-label="More actions for this entry"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => onDelete(entry.id)}
              className="text-destructive focus:text-destructive"
              data-testid={`gtky-entry-delete-${entry.id}`}
            >
              <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete this entry
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <p className="text-sm mt-2 whitespace-pre-wrap" style={{ color: theme.muted }}>
        {isLong && !expanded ? text.slice(0, 220) + '…' : text}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-xs mt-1.5 flex items-center gap-1 hover:opacity-80"
          style={{ color: theme.accent }}
          data-testid={`gtky-entry-expand-${entry.id}`}
        >
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

// --------------------------------------------------------- Workspace view --

function ProfileWorkspaceView({ theme, profileId }) {
  const nav = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingNote, setAddingNote] = useState(false);
  const [noteLabel, setNoteLabel] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteKind, setNoteKind] = useState('note');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editName, setEditName] = useState('');
  const [editRelationship, setEditRelationship] = useState('');
  const [editContactId, setEditContactId] = useState(UNLINKED);
  const [contacts, setContacts] = useState([]);
  const photoInputRef = useRef(null);
  const pdfInputRef = useRef(null);

  const load = useCallback(() => {
    GTKYAPI.get(profileId)
      .then(({ data }) => setProfile(data))
      .catch(() => {
        toast.error('Could not load this profile');
        nav('/people/gtky');
      })
      .finally(() => setLoading(false));
  }, [profileId, nav]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    ContactsAPI.list().then(({ data }) => setContacts(data || [])).catch(() => setContacts([]));
  }, []);

  const addNote = async () => {
    if (!noteText.trim()) {
      toast.error('Write something first');
      return;
    }
    setAddingNote(true);
    try {
      const fd = new FormData();
      fd.append('kind', noteKind);
      fd.append('label', noteLabel);
      fd.append('text', noteText);
      const { data } = await GTKYAPI.addEntry(profileId, fd);
      setProfile((p) => ({ ...p, entries: [...(p.entries || []), data] }));
      setNoteLabel('');
      setNoteText('');
      toast.success('Added');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not add that');
    } finally {
      setAddingNote(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (photoInputRef.current) photoInputRef.current.value = '';
    if (!files.length) return;
    if (files.length > 10) {
      toast.error('Max 10 photos at once');
      return;
    }
    setUploadingPhoto(true);
    try {
      const compressed = await Promise.all(files.map(compressImage));
      const fd = new FormData();
      fd.append('kind', 'photo');
      fd.append('label', '');
      compressed.forEach((f) => fd.append('images', f));
      const { data } = await GTKYAPI.addEntry(profileId, fd);
      setProfile((p) => ({ ...p, entries: [...(p.entries || []), data] }));
      toast.success('Photo added — extracted what we could see');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not read that photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (pdfInputRef.current) pdfInputRef.current.value = '';
    if (!file) return;
    setUploadingPdf(true);
    try {
      const fd = new FormData();
      fd.append('kind', 'document');
      fd.append('label', '');
      fd.append('pdf', file);
      const { data } = await GTKYAPI.addEntry(profileId, fd);
      setProfile((p) => ({ ...p, entries: [...(p.entries || []), data] }));
      toast.success('Document added — extracted the key facts');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not read that document');
    } finally {
      setUploadingPdf(false);
    }
  };

  // Optimistic delete with an 8s undo window — the row disappears right
  // away, but the actual API call is delayed so "Undo" can restore it
  // without ever hitting the server.
  const deleteEntry = (entryId) => {
    const entry = (profile?.entries || []).find((e) => e.id === entryId);
    setDeleteConfirmId(null);
    if (!entry) return;
    setProfile((p) => ({ ...p, entries: (p.entries || []).filter((e) => e.id !== entryId) }));
    let undone = false;
    const timer = setTimeout(async () => {
      if (undone) return;
      try { await GTKYAPI.removeEntry(profileId, entryId); }
      catch { toast.error('Could not delete that entry'); }
    }, 8000);
    toast.success(`Deleted "${entry.label || KIND_LABEL[entry.kind] || 'entry'}"`, {
      duration: 8000,
      action: {
        label: 'Undo',
        onClick: () => {
          undone = true;
          clearTimeout(timer);
          setProfile((p) => {
            const entries = [...(p.entries || []), entry]
              .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
            return { ...p, entries };
          });
        },
      },
    });
  };

  const synthesize = async () => {
    setSynthesizing(true);
    try {
      const { data } = await GTKYAPI.synthesize(profileId);
      setProfile((p) => ({ ...p, ...data }));
      toast.success('Timeline and memoir are ready');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not generate the timeline/memoir');
    } finally {
      setSynthesizing(false);
    }
  };

  const openEdit = () => {
    setEditName(profile.subject_name || '');
    setEditRelationship(profile.relationship || '');
    setEditContactId(profile.contact_id || UNLINKED);
    setShowEdit(true);
  };

  const saveEdit = async () => {
    if (!editName.trim()) {
      toast.error('Name can\u2019t be empty');
      return;
    }
    try {
      const { data } = await GTKYAPI.update(profileId, {
        subject_name: editName.trim(),
        relationship: editRelationship.trim(),
        contact_id: editContactId === UNLINKED ? '' : editContactId,
      });
      setProfile((p) => ({ ...p, ...data }));
      setShowEdit(false);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not save changes');
    }
  };

  if (loading || !profile) {
    return (
      <ThemedStudioShell slug={THEME_SLUG} backTo="/people/gtky" backLabel="Getting to Know You" testId="gtky-workspace-loading">
        <div className="mt-6 space-y-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      </ThemedStudioShell>
    );
  }

  const entries = profile.entries || [];

  return (
    <ThemedStudioShell slug={THEME_SLUG} backTo="/people/gtky" backLabel="Getting to Know You" testId="gtky-workspace">
      <div className="mt-4 flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-2xl font-bold" style={{ color: theme.text }} data-testid="gtky-subject-name">{profile.subject_name}</h2>
            <button onClick={openEdit} className="p-1 rounded-md hover:opacity-70" style={{ color: theme.muted }} data-testid="gtky-edit-person-btn" aria-label="Edit person">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            {profile.contact_name && (
              <Badge variant="outline" style={{ borderColor: theme.border, color: theme.muted }} data-testid="gtky-linked-contact-badge">
                <Link2 className="h-3 w-3 mr-1" /> Linked to People: {profile.contact_name}
              </Badge>
            )}
          </div>
          {profile.relationship && <p className="text-sm mt-0.5" style={{ color: theme.muted }}>{profile.relationship}</p>}
        </div>
      </div>

      <Tabs defaultValue="sources" className="mt-5">
        <TabsList data-testid="gtky-tabs">
          <TabsTrigger value="sources" data-testid="gtky-tab-sources">Sources ({entries.length})</TabsTrigger>
          <TabsTrigger value="synthesis" data-testid="gtky-tab-synthesis">Timeline &amp; Memoir</TabsTrigger>
        </TabsList>

        <TabsContent value="sources" className="mt-4 space-y-5">
          <Card className="p-4" style={{ background: theme.mode === 'dark' ? '#1c1310' : '#fff', borderColor: theme.border }}>
            <div className="text-sm font-medium mb-2.5" style={{ color: theme.text }}>Add what you know</div>
            <div className="flex flex-wrap gap-2 mb-3">
              <input ref={photoInputRef} type="file" accept="image/*" multiple hidden onChange={handlePhotoUpload} aria-label="Upload photos of this person" data-testid="gtky-photo-input" />
              <Button variant="outline" size="sm" disabled={uploadingPhoto} onClick={() => photoInputRef.current?.click()} data-testid="gtky-add-photo-btn">
                {uploadingPhoto ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5 mr-1.5" />}
                Add Photo(s)
              </Button>
              <input ref={pdfInputRef} type="file" accept="application/pdf" hidden onChange={handlePdfUpload} aria-label="Upload a PDF document about this person" data-testid="gtky-pdf-input" />
              <Button variant="outline" size="sm" disabled={uploadingPdf} onClick={() => pdfInputRef.current?.click()} data-testid="gtky-add-pdf-btn">
                {uploadingPdf ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <FileText className="h-3.5 w-3.5 mr-1.5" />}
                Add Document (PDF)
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2">
              <label htmlFor="gtky-note-label-input" className="sr-only">Label (optional)</label>
              <Input
                id="gtky-note-label-input"
                placeholder="Label (optional)"
                aria-label="Label (optional)"
                value={noteLabel}
                onChange={(e) => setNoteLabel(e.target.value)}
                data-testid="gtky-note-label-input"
              />
              <label htmlFor="gtky-note-text-input" className="sr-only">Note, memory, or pasted conversation</label>
              <Textarea
                id="gtky-note-text-input"
                placeholder="Paste a note, memory, or an old chat/text conversation…"
                aria-label="Note, memory, or pasted conversation"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={3}
                data-testid="gtky-note-text-input"
                className="sm:col-span-1"
              />
            </div>
            <div className="flex items-center justify-between mt-2.5 flex-wrap gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setNoteKind('note')}
                  className="text-xs px-2.5 py-1 rounded-full border"
                  style={noteKind === 'note' ? { background: theme.accent, color: '#160f0d', borderColor: theme.accent } : { borderColor: theme.border, color: theme.muted }}
                  data-testid="gtky-kind-note-btn"
                >
                  Note
                </button>
                <button
                  type="button"
                  onClick={() => setNoteKind('chat_paste')}
                  className="text-xs px-2.5 py-1 rounded-full border"
                  style={noteKind === 'chat_paste' ? { background: theme.accent, color: '#160f0d', borderColor: theme.accent } : { borderColor: theme.border, color: theme.muted }}
                  data-testid="gtky-kind-chat-btn"
                >
                  Past conversation
                </button>
              </div>
              <Button size="sm" onClick={addNote} disabled={addingNote} data-testid="gtky-add-note-btn">
                {addingNote ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Plus className="h-3.5 w-3.5 mr-1.5" />}
                Add
              </Button>
            </div>
          </Card>

          {entries.length === 0 && (
            <div className="text-center py-8" data-testid="gtky-no-entries">
              <StickyNote className="h-6 w-6 mx-auto mb-2" style={{ color: theme.accent }} />
              <p className="text-sm" style={{ color: theme.muted }}>Nothing added yet — start with a note, photo, or document above.</p>
            </div>
          )}

          {entries.length > 0 && (
            <div className="space-y-2.5" data-testid="gtky-entries-list">
              {entries.map((e) => (
                <EntryCard key={e.id} entry={e} theme={theme} onDelete={setDeleteConfirmId} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="synthesis" className="mt-4">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm" style={{ color: theme.muted }}>
                {profile.generated_at ? `Last generated ${timeAgo(profile.generated_at)}` : 'Not generated yet.'}
              </p>
              <WhyThisButton sources={profile.sources} testId="gtky-synthesis" />
            </div>
            <Button onClick={synthesize} disabled={synthesizing || entries.length === 0} data-testid="gtky-synthesize-btn" style={{ background: theme.accent, color: '#160f0d' }}>
              {synthesizing ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1.5" />}
              {profile.generated_at ? 'Regenerate' : 'Generate Insights'}
            </Button>
          </div>

          {!profile.generated_at && (
            <div className="text-center py-10" data-testid="gtky-synthesis-empty">
              <Clock className="h-7 w-7 mx-auto mb-2" style={{ color: theme.accent }} />
              <p className="text-sm" style={{ color: theme.muted }}>
                {entries.length === 0 ? 'Add at least one source first, then generate.' : 'Ready when you are — hit Generate above.'}
              </p>
            </div>
          )}

          {profile.generated_at && (
            <Tabs defaultValue="perspective">
              <TabsList className="flex-wrap h-auto" data-testid="gtky-synthesis-subtabs">
                <TabsTrigger value="perspective" data-testid="gtky-subtab-perspective"><Eye className="h-3.5 w-3.5 mr-1.5" />Overall Perspective</TabsTrigger>
                <TabsTrigger value="sugarcoat" data-testid="gtky-subtab-sugarcoat"><AlertTriangle className="h-3.5 w-3.5 mr-1.5" />Don't Sugarcoat It</TabsTrigger>
                <TabsTrigger value="improve" data-testid="gtky-subtab-improve"><HeartHandshake className="h-3.5 w-3.5 mr-1.5" />Improve This Relationship</TabsTrigger>
                <TabsTrigger value="timeline" data-testid="gtky-subtab-timeline"><Clock className="h-3.5 w-3.5 mr-1.5" />Timeline</TabsTrigger>
                <TabsTrigger value="memoir" data-testid="gtky-subtab-memoir"><BookOpen className="h-3.5 w-3.5 mr-1.5" />Memoir</TabsTrigger>
              </TabsList>
              <TabsContent value="perspective" className="mt-3">
                <Card className="p-5" style={{ background: theme.mode === 'dark' ? '#1c1310' : '#fff', borderColor: theme.border }} data-testid="gtky-perspective-output">
                  <Markdown content={profile.overall_perspective || '_Nothing yet._'} />
                </Card>
              </TabsContent>
              <TabsContent value="sugarcoat" className="mt-3 space-y-3">
                <Alert className="border-none" style={{ background: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', borderColor: theme.border }} data-testid="gtky-sugarcoat-notice">
                  <AlertTriangle className="h-4 w-4" style={{ color: theme.accent }} />
                  <AlertTitle style={{ color: theme.text }}>Blunt by design</AlertTitle>
                  <AlertDescription style={{ color: theme.muted }}>
                    This read skips the cushioning on purpose — it's for your eyes only. It's <strong>not</strong> a
                    crisis resource. If you're in danger or thinking about harming yourself, please stop and reach
                    out for real help now — call or text <strong>988</strong> (US) or your local emergency line.
                  </AlertDescription>
                </Alert>
                <Card className="p-5" style={{ background: theme.mode === 'dark' ? '#1c1310' : '#fff', borderColor: theme.border }} data-testid="gtky-sugarcoat-output">
                  <Markdown content={profile.dont_sugarcoat || '_Nothing yet._'} />
                </Card>
              </TabsContent>
              <TabsContent value="improve" className="mt-3">
                <Card className="p-5" style={{ background: theme.mode === 'dark' ? '#1c1310' : '#fff', borderColor: theme.border }} data-testid="gtky-improve-output">
                  <Markdown content={profile.relationship_self_improvement || '_Nothing yet._'} />
                </Card>
              </TabsContent>
              <TabsContent value="timeline" className="mt-3">
                <Card className="p-5" style={{ background: theme.mode === 'dark' ? '#1c1310' : '#fff', borderColor: theme.border }} data-testid="gtky-timeline-output">
                  <Markdown content={profile.timeline_markdown || '_Nothing yet._'} />
                </Card>
              </TabsContent>
              <TabsContent value="memoir" className="mt-3">
                <Card className="p-5" style={{ background: theme.mode === 'dark' ? '#1c1310' : '#fff', borderColor: theme.border }} data-testid="gtky-memoir-output">
                  <Markdown content={profile.memoir_markdown || '_Nothing yet._'} />
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </TabsContent>
      </Tabs>

      {profile.generated_at && (
        <SubjectChat
          subjectType="gtky_profile"
          subjectLabel={profile.subject_name}
          subjectContext={[
            profile.relationship ? `Relationship to user: ${profile.relationship}` : null,
            profile.overall_perspective ? `Overall Perspective:\n${profile.overall_perspective}` : null,
            profile.dont_sugarcoat ? `Don't Sugarcoat It:\n${profile.dont_sugarcoat}` : null,
            profile.relationship_self_improvement ? `Improve This Relationship:\n${profile.relationship_self_improvement}` : null,
          ].filter(Boolean).join('\n\n')}
          storageKey={`gtky-${profileId}`}
          accent={theme.accent}
          testId="gtky-subject-chat"
        />
      )}

      <AlertDialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <AlertDialogContent data-testid="gtky-delete-entry-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete "{(profile?.entries || []).find((e) => e.id === deleteConfirmId)?.label
                || KIND_LABEL[(profile?.entries || []).find((e) => e.id === deleteConfirmId)?.kind] || 'this entry'}"?
            </AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone once the undo window closes. Your timeline/memoir won't update until you regenerate.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="gtky-delete-entry-cancel">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteEntry(deleteConfirmId)} data-testid="gtky-delete-entry-confirm">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent data-testid="gtky-edit-person-dialog">
          <DialogHeader>
            <DialogTitle>Edit person</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label htmlFor="gtky-edit-name">Name or nickname</Label>
              <Input id="gtky-edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} data-testid="gtky-edit-name-input" />
            </div>
            <div>
              <Label htmlFor="gtky-edit-relationship">Relationship</Label>
              <Input id="gtky-edit-relationship" value={editRelationship} onChange={(e) => setEditRelationship(e.target.value)} data-testid="gtky-edit-relationship-input" />
            </div>
            <div>
              <Label htmlFor="gtky-edit-contact-link">Link to a person in People</Label>
              <Select value={editContactId} onValueChange={setEditContactId}>
                <SelectTrigger id="gtky-edit-contact-link" data-testid="gtky-edit-contact-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNLINKED}>Not linked</SelectItem>
                  {contacts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] mt-1" style={{ color: theme.muted }}>
                Linking pulls in that person's chat history from People too, for a fuller relationship read.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEdit(false)} data-testid="gtky-edit-cancel">Cancel</Button>
            <Button onClick={saveEdit} data-testid="gtky-edit-save">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ThemedStudioShell>
  );
}

// --------------------------------------------------------------------- root --

export default function GettingToKnowYouPage() {
  const { profileId } = useParams();
  const theme = getTheme(THEME_SLUG);
  return profileId
    ? <ProfileWorkspaceView theme={theme} profileId={profileId} />
    : <ProfileListView theme={theme} />;
}
