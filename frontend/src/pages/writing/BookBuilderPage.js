/**
 * BookBuilderPage — the Writing Studio's manuscript-assembly workspace.
 *
 * Combine journal entries, fiction chapters, memoir pieces, or articles you
 * already wrote (or paste something fresh) into ONE ordered manuscript, get
 * AI help arranging/bridging/rewriting it, illustrate any section — one at a
 * time or automatically — and turn the whole thing into a finished,
 * flip-through illustrated book (reusing the existing PictureBookViewer).
 *
 * Two views in one component:
 *   - No :projectId  → list of your book projects + "New Book"
 *   - :projectId set → the workspace itself
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Plus, GripVertical, Loader2, Trash2, Sparkles, Wand2, ArrowUpDown,
  Link2, BookOpen, Feather, ScrollText, Newspaper, PenLine, Image as ImageIcon,
  Check, ChevronDown, ChevronUp, Star,
} from 'lucide-react';
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  SortableContext, arrayMove, verticalListSortingStrategy,
  sortableKeyboardCoordinates, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import ThemedStudioShell from '@/components/ThemedStudioShell';
import PictureBookViewer from '@/components/PictureBookViewer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { getTheme } from '@/lib/studio-themes';
import { BookBuilderAPI, StudioAPI, BACKEND_URL } from '@/lib/api';

const THEME_SLUG = 'journal';

const resolveImageSrc = (obj) => {
  if (!obj) return '';
  if (obj.image_url) return obj.image_url.startsWith('http') ? obj.image_url : `${BACKEND_URL}${obj.image_url}`;
  return obj.image_data_uri || '';
};

const SOURCE_ICON = {
  journal: BookOpen, fiction: Feather, memoir: ScrollText, article: Newspaper,
  freeform: PenLine, transition: Link2,
};
const SOURCE_LABEL = {
  journal: 'Journal', fiction: 'Fiction', memoir: 'Memoir', article: 'Article',
  freeform: 'Written here', transition: 'Transition',
};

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

// ---------------------------------------------------------------- List view --

function ProjectListView({ theme }) {
  const nav = useNavigate();
  const [projects, setProjects] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    BookBuilderAPI.list().then(({ data }) => setProjects(data)).catch(() => setProjects([]));
  }, []);

  const createBook = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const { data } = await BookBuilderAPI.create('Untitled Book');
      nav(`/studio/writing/book-builder/${data.id}`);
    } catch {
      toast.error('Could not start a new book');
      setCreating(false);
    }
  };

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm" style={{ color: theme.muted }}>
          Combine journal entries, chapters, and articles into one illustrated book.
        </p>
        <Button
          onClick={createBook}
          disabled={creating}
          data-testid="book-builder-new-btn"
          style={{ background: theme.accent, color: '#fff' }}
          className="gap-1.5 shrink-0"
        >
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          New Book
        </Button>
      </div>

      {projects === null && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      )}

      {projects && projects.length === 0 && (
        <div
          className="rounded-2xl border-2 border-dashed p-10 text-center"
          style={{ borderColor: theme.border }}
          data-testid="book-builder-empty-state"
        >
          <BookOpen className="h-8 w-8 mx-auto mb-3" style={{ color: theme.muted }} />
          <p className="font-display text-lg font-semibold" style={{ color: theme.text }}>No books yet</p>
          <p className="text-sm mt-1 mb-4" style={{ color: theme.muted }}>
            Start one and pull in anything you've already written.
          </p>
          <Button onClick={createBook} disabled={creating} style={{ background: theme.accent, color: '#fff' }}>
            <Plus className="h-4 w-4 mr-1.5" /> New Book
          </Button>
        </div>
      )}

      {projects && projects.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="book-builder-project-list">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => nav(`/studio/writing/book-builder/${p.id}`)}
              data-testid={`book-project-card-${p.id}`}
              className="text-left rounded-2xl border p-4 hover:shadow-md transition-shadow"
              style={{ borderColor: theme.border, background: '#fff' }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="h-8 w-8 rounded-full flex items-center justify-center" style={{ background: `${theme.accent}18`, color: theme.accent }}>
                  <BookOpen className="h-4 w-4" />
                </div>
                <span className="font-display font-semibold truncate" style={{ color: theme.text }}>{p.title}</span>
              </div>
              <p className="text-xs" style={{ color: theme.muted }}>
                {p.sections_count} section{p.sections_count === 1 ? '' : 's'} · updated {timeAgo(p.updated_at)}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------- Section card --

function SectionCard({
  section, theme, onEdit, onDelete, onIllustrate, onRewrite, isCover, onSetCover,
}) {
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: section.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState(section.title || '');
  const [text, setText] = useState(section.text || '');
  const [dirty, setDirty] = useState(false);
  const Icon = SOURCE_ICON[section.source_type] || PenLine;

  useEffect(() => { setTitle(section.title || ''); setText(section.text || ''); setDirty(false); }, [section.id, section.updated_at, section.title, section.text]);

  const save = () => { if (dirty) { onEdit(section.id, { title, text }); setDirty(false); } };

  return (
    <div ref={setNodeRef} style={style} data-testid={`book-section-${section.id}`}>
      <Card className="p-4" style={{ borderColor: theme.border }}>
        <div className="flex items-start gap-3">
          <button
            {...attributes} {...listeners}
            className="mt-1 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground shrink-0"
            aria-label="Drag to reorder"
            data-testid={`book-section-drag-${section.id}`}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <Badge variant="secondary" className="gap-1 text-[10px] uppercase tracking-wide" style={{ color: theme.accent2 }}>
                <Icon className="h-3 w-3" /> {SOURCE_LABEL[section.source_type] || 'Section'}
              </Badge>
              <Input
                value={title}
                onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
                onBlur={save}
                placeholder="Untitled section"
                className="h-7 text-sm font-medium border-none shadow-none px-1 flex-1 min-w-[120px]"
                data-testid={`book-section-title-${section.id}`}
              />
              <button
                onClick={() => setExpanded((v) => !v)}
                className="text-muted-foreground hover:text-foreground p-1"
                data-testid={`book-section-toggle-${section.id}`}
              >
                {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            </div>

            {expanded ? (
              <Textarea
                value={text}
                onChange={(e) => { setText(e.target.value); setDirty(true); }}
                onBlur={save}
                rows={6}
                className="text-sm resize-y"
                data-testid={`book-section-text-${section.id}`}
              />
            ) : (
              <p className="text-sm text-muted-foreground line-clamp-2">{text || 'Empty section.'}</p>
            )}

            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => onRewrite(section)} data-testid={`book-section-rewrite-${section.id}`}>
                <Wand2 className="h-3.5 w-3.5" /> Rewrite with AI
              </Button>
              <Button
                size="sm" variant="outline" className="h-8 gap-1.5 text-xs"
                onClick={() => onIllustrate(section.id)}
                disabled={section.illustration_status === 'generating'}
                data-testid={`book-section-illustrate-${section.id}`}
              >
                {section.illustration_status === 'generating'
                  ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Illustrating…</>
                  : section.illustration_status === 'failed'
                  ? <><ImageIcon className="h-3.5 w-3.5 text-destructive" /> Failed — tap to retry</>
                  : <><ImageIcon className="h-3.5 w-3.5" /> {resolveImageSrc(section) ? 'Re-illustrate' : 'Illustrate this section'}</>}
              </Button>
              <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs text-destructive hover:text-destructive ml-auto" onClick={() => onDelete(section.id)} data-testid={`book-section-delete-${section.id}`}>
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </Button>
            </div>
          </div>

          <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden border relative flex items-center justify-center bg-muted" style={{ borderColor: section.illustration_status === 'failed' ? 'hsl(var(--destructive))' : theme.border }} data-testid={`book-section-thumb-${section.id}`}>
            {resolveImageSrc(section) && (
              <button
                onClick={() => onSetCover(isCover ? null : section.id)}
                title={isCover ? 'Cover image' : 'Set as cover'}
                data-testid={`book-section-cover-${section.id}`}
                className="absolute top-0.5 right-0.5 z-10 h-5 w-5 rounded-full flex items-center justify-center"
                style={{ background: isCover ? theme.accent : 'rgba(0,0,0,0.45)' }}
              >
                <Star className="h-3 w-3" style={{ color: isCover ? '#fff' : 'rgba(255,255,255,0.85)' }} fill={isCover ? '#fff' : 'none'} />
              </button>
            )}
            {section.illustration_status === 'generating' ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : resolveImageSrc(section) ? (
              <img src={resolveImageSrc(section)} alt="" className="w-full h-full object-cover" />
            ) : section.illustration_status === 'failed' ? (
              <ImageIcon className="h-4 w-4 text-destructive" />
            ) : (
              <ImageIcon className="h-4 w-4 text-muted-foreground/50" />
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

// --------------------------------------------------------------- Editor view --

function EditorView({ projectId, theme }) {
  const [project, setProject] = useState(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [styleDraft, setStyleDraft] = useState('');
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [sources, setSources] = useState(null);
  const [freeformOpen, setFreeformOpen] = useState(false);
  const [freeformTitle, setFreeformTitle] = useState('');
  const [freeformText, setFreeformText] = useState('');
  const [busy, setBusy] = useState('');
  const [rewriteSection, setRewriteSection] = useState(null);
  const [rewriteInstruction, setRewriteInstruction] = useState('');
  const [rewritePreview, setRewritePreview] = useState('');
  const [rewriteBusy, setRewriteBusy] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const pollRef = useRef(null);

  const load = useCallback(() => {
    return BookBuilderAPI.get(projectId).then(({ data }) => {
      setProject(data);
      setTitleDraft(data.title || '');
      setStyleDraft(data.style_hint || '');
      return data;
    });
  }, [projectId]);

  useEffect(() => { load().catch(() => toast.error('Could not load this book')); }, [load]);

  // Poll while any section is still illustrating.
  useEffect(() => {
    const hasPending = project?.sections?.some((s) => s.illustration_status === 'generating');
    if (hasPending && !pollRef.current) {
      pollRef.current = setInterval(() => { load().catch(() => {}); }, 3000);
    } else if (!hasPending && pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => { if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; } };
  }, [project, load]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const saveTitle = () => {
    if (titleDraft.trim() && titleDraft !== project.title) {
      BookBuilderAPI.update(projectId, { title: titleDraft.trim() }).catch(() => {});
    }
  };
  const saveStyle = () => {
    if (styleDraft !== project.style_hint) {
      BookBuilderAPI.update(projectId, { style_hint: styleDraft }).catch(() => {});
    }
  };
  const toggleAuto = (v) => {
    setProject((p) => ({ ...p, auto_illustrate: v }));
    BookBuilderAPI.update(projectId, { auto_illustrate: v }).catch(() => {});
  };

  const openSources = () => {
    setSourcesOpen(true);
    if (!sources) BookBuilderAPI.sources().then(({ data }) => setSources(data)).catch(() => setSources([]));
  };

  const addFromSource = async (src) => {
    try {
      const { data } = await BookBuilderAPI.addSection(projectId, {
        source_type: src.mode === 'journal' ? 'journal' : undefined,
        source_conversation_id: src.conversation_id,
        title: src.title,
      });
      setProject((p) => ({ ...p, sections: [...(p.sections || []), data] }));
      toast.success(`Added "${src.title}"`);
    } catch {
      toast.error('Could not add that piece');
    }
  };

  const addFreeform = async () => {
    if (!freeformText.trim()) { toast.error('Write or paste something first'); return; }
    try {
      const { data } = await BookBuilderAPI.addSection(projectId, {
        source_type: 'freeform', title: freeformTitle.trim() || 'New section', text: freeformText.trim(),
      });
      setProject((p) => ({ ...p, sections: [...(p.sections || []), data] }));
      setFreeformOpen(false); setFreeformTitle(''); setFreeformText('');
      toast.success('Section added');
    } catch {
      toast.error('Could not add that section');
    }
  };

  const editSection = (id, patch) => {
    BookBuilderAPI.updateSection(projectId, id, patch).catch(() => toast.error('Could not save your edit'));
    setProject((p) => ({ ...p, sections: p.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  };

  const setCover = (sectionId) => {
    BookBuilderAPI.update(projectId, { cover_section_id: sectionId }).catch(() => toast.error('Could not set cover'));
    setProject((p) => ({ ...p, cover_section_id: sectionId }));
    toast.success(sectionId ? 'Cover set' : 'Cover cleared');
  };

  const deleteSection = () => {
    const id = deleteId;
    setDeleteId(null);
    setProject((p) => ({ ...p, sections: p.sections.filter((s) => s.id !== id) }));
    BookBuilderAPI.removeSection(projectId, id).catch(() => toast.error('Could not remove that section'));
  };

  const illustrateSection = (id) => {
    setProject((p) => ({ ...p, sections: p.sections.map((s) => (s.id === id ? { ...s, illustration_status: 'generating' } : s)) }));
    BookBuilderAPI.illustrateSection(projectId, id).catch(() => toast.error('Could not start illustrating'));
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const sections = project.sections;
    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(sections, oldIndex, newIndex);
    setProject((p) => ({ ...p, sections: reordered }));
    BookBuilderAPI.reorderSections(projectId, reordered.map((s) => s.id)).catch(() => toast.error('Could not save the new order'));
  };

  const suggestOrder = async () => {
    if ((project.sections || []).length < 2) { toast.error('Add at least 2 sections first'); return; }
    setBusy('order');
    try {
      const { data } = await BookBuilderAPI.suggestOrder(projectId);
      setProject((p) => ({ ...p, sections: data.sections }));
      toast.success('Reordered for a better read — drag to fine-tune');
    } catch {
      toast.error('Could not suggest an order right now');
    } finally { setBusy(''); }
  };

  const writeTransitions = async () => {
    if ((project.sections || []).length < 2) { toast.error('Add at least 2 sections first'); return; }
    setBusy('transitions');
    try {
      const { data } = await BookBuilderAPI.writeTransitions(projectId);
      setProject((p) => ({ ...p, sections: data.sections }));
      toast.success('Added bridging passages between your sections');
    } catch {
      toast.error('Could not write transitions right now');
    } finally { setBusy(''); }
  };

  const openRewrite = (section) => {
    setRewriteSection(section);
    setRewriteInstruction('');
    setRewritePreview('');
  };

  const runRewrite = async () => {
    if (!rewriteInstruction.trim()) { toast.error('Tell it what to change'); return; }
    setRewriteBusy(true);
    try {
      const { data } = await StudioAPI.refine({
        kind: 'book_section', canvas_text: rewriteSection.text, user_message: rewriteInstruction.trim(),
      });
      setRewritePreview(data.updated_canvas || '');
    } catch {
      toast.error('Rewrite failed — try again');
    } finally { setRewriteBusy(false); }
  };

  const applyRewrite = () => {
    editSection(rewriteSection.id, { text: rewritePreview });
    setRewriteSection(null);
    toast.success('Section updated');
  };

  const generateBook = async () => {
    if (!project.sections?.length) { toast.error('Add at least one section first'); return; }
    setBusy('generate');
    try {
      const { data } = await BookBuilderAPI.generateBook(projectId);
      setProject((p) => ({ ...p, linked_picture_book_id: data.id }));
      setViewerOpen(true);
      toast.success('Building your book — illustrating any pages that still need it…');
    } catch {
      toast.error('Could not generate the book right now');
    } finally { setBusy(''); }
  };

  if (!project) {
    return (
      <div className="mt-6 space-y-3">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  const sections = project.sections || [];

  return (
    <div className="mt-4" data-testid="book-builder-editor">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between mb-5">
        <Input
          value={titleDraft}
          onChange={(e) => setTitleDraft(e.target.value)}
          onBlur={saveTitle}
          className="text-xl font-display font-bold border-none shadow-none px-0 h-auto max-w-md"
          data-testid="book-builder-title-input"
        />
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-muted-foreground">Auto-illustrate</span>
          <Switch checked={!!project.auto_illustrate} onCheckedChange={toggleAuto} data-testid="book-builder-auto-illustrate-toggle" />
        </div>
      </div>

      <Input
        value={styleDraft}
        onChange={(e) => setStyleDraft(e.target.value)}
        onBlur={saveStyle}
        placeholder="Illustration style (e.g. warm watercolor storybook)"
        className="text-xs mb-5 h-8"
        data-testid="book-builder-style-input"
      />

      <div className="flex items-center gap-2 mb-5 flex-wrap">
        <Button size="sm" variant="outline" className="gap-1.5" onClick={openSources} data-testid="book-builder-add-from-writing-btn">
          <BookOpen className="h-3.5 w-3.5" /> Add from your writing
        </Button>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setFreeformOpen(true)} data-testid="book-builder-write-new-btn">
          <Plus className="h-3.5 w-3.5" /> Write a new section
        </Button>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={suggestOrder} disabled={!!busy} data-testid="book-builder-suggest-order-btn">
          {busy === 'order' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUpDown className="h-3.5 w-3.5" />} Suggest order
        </Button>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={writeTransitions} disabled={!!busy} data-testid="book-builder-transitions-btn">
          {busy === 'transitions' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />} Write transitions
        </Button>
        <div className="ml-auto flex items-center gap-2">
          {project.linked_picture_book_id && (
            <Button size="sm" variant="secondary" className="gap-1.5" onClick={() => setViewerOpen(true)} data-testid="book-builder-view-book-btn">
              <BookOpen className="h-3.5 w-3.5" /> View book
            </Button>
          )}
          <Button
            size="sm" className="gap-1.5" onClick={generateBook} disabled={!!busy}
            style={{ background: theme.accent, color: '#fff' }}
            data-testid="book-builder-generate-btn"
          >
            {busy === 'generate' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {project.linked_picture_book_id ? 'Update book' : 'Generate book'}
          </Button>
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed p-10 text-center" style={{ borderColor: theme.border }} data-testid="book-builder-no-sections">
          <Feather className="h-7 w-7 mx-auto mb-3" style={{ color: theme.muted }} />
          <p className="text-sm" style={{ color: theme.muted }}>No sections yet — add from your writing or write something new.</p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {sections.map((s) => (
                <SectionCard
                  key={s.id}
                  section={s}
                  theme={theme}
                  onEdit={editSection}
                  onDelete={setDeleteId}
                  onIllustrate={illustrateSection}
                  onRewrite={openRewrite}
                  isCover={project.cover_section_id === s.id}
                  onSetCover={setCover}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Add from existing writing */}
      <Dialog open={sourcesOpen} onOpenChange={setSourcesOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto" data-testid="book-builder-sources-dialog">
          <DialogHeader>
            <DialogTitle>Add from your writing</DialogTitle>
            <DialogDescription>Journal entries, fiction, memoir, and articles you've already written.</DialogDescription>
          </DialogHeader>
          {sources === null ? (
            <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-lg" />)}</div>
          ) : sources.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Nothing written yet in Journal, Fiction, Memoir, or Article.</p>
          ) : (
            <div className="space-y-2">
              {sources.map((src) => (
                <button
                  key={src.conversation_id}
                  onClick={() => addFromSource(src)}
                  className="w-full text-left rounded-lg border p-3 hover:bg-secondary/60 transition-colors"
                  data-testid={`book-source-${src.conversation_id}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium truncate">{src.title}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-2">{src.word_count} words</span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{src.preview}</p>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Write a fresh section */}
      <Dialog open={freeformOpen} onOpenChange={setFreeformOpen}>
        <DialogContent data-testid="book-builder-freeform-dialog">
          <DialogHeader>
            <DialogTitle>Write a new section</DialogTitle>
            <DialogDescription>Paste or write directly — it'll be added as its own section.</DialogDescription>
          </DialogHeader>
          <Input placeholder="Section title" value={freeformTitle} onChange={(e) => setFreeformTitle(e.target.value)} data-testid="book-builder-freeform-title" />
          <Textarea placeholder="Start writing…" value={freeformText} onChange={(e) => setFreeformText(e.target.value)} rows={8} data-testid="book-builder-freeform-text" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setFreeformOpen(false)}>Cancel</Button>
            <Button onClick={addFreeform} style={{ background: theme.accent, color: '#fff' }} data-testid="book-builder-freeform-add">Add section</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rewrite with AI */}
      <Dialog open={!!rewriteSection} onOpenChange={(v) => !v && setRewriteSection(null)}>
        <DialogContent className="max-w-lg" data-testid="book-builder-rewrite-dialog">
          <DialogHeader>
            <DialogTitle>Rewrite with AI</DialogTitle>
            <DialogDescription>Tell it what to change — tone, length, vividness, anything.</DialogDescription>
          </DialogHeader>
          <Input
            placeholder="e.g. Make this more vivid and add a sound detail"
            value={rewriteInstruction}
            onChange={(e) => setRewriteInstruction(e.target.value)}
            data-testid="book-builder-rewrite-instruction"
          />
          <Button onClick={runRewrite} disabled={rewriteBusy} className="gap-1.5" data-testid="book-builder-rewrite-run">
            {rewriteBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />} Rewrite
          </Button>
          {rewritePreview && (
            <div className="rounded-lg border p-3 bg-secondary/40 text-sm max-h-56 overflow-y-auto" data-testid="book-builder-rewrite-preview">
              {rewritePreview}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRewriteSection(null)}>Cancel</Button>
            <Button onClick={applyRewrite} disabled={!rewritePreview} className="gap-1.5" data-testid="book-builder-rewrite-apply">
              <Check className="h-3.5 w-3.5" /> Apply to section
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent data-testid="book-builder-delete-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this section?</AlertDialogTitle>
            <AlertDialogDescription>This only removes it from the book — the original entry it came from is untouched.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteSection} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PictureBookViewer bookId={project.linked_picture_book_id} open={viewerOpen} onOpenChange={setViewerOpen} />
    </div>
  );
}

// -------------------------------------------------------------------- Page --

export default function BookBuilderPage() {
  const { projectId } = useParams();
  const theme = getTheme(THEME_SLUG);

  return (
    <ThemedStudioShell slug={THEME_SLUG} backTo="/studio/writing" backLabel="Writing Studio" testId="book-builder-page">
      {projectId ? <EditorView projectId={projectId} theme={theme} /> : <ProjectListView theme={theme} />}
    </ThemedStudioShell>
  );
}
