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
  Check, ChevronLeft, ChevronRight, Star, PanelTop, PanelBottom, Columns2, AlignLeft, RectangleHorizontal,
  Upload, Images, Printer,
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
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { getTheme } from '@/lib/studio-themes';
import { BookBuilderAPI, StudioAPI, BACKEND_URL } from '@/lib/api';
import { resolveImageSrc } from '@/lib/bookBuilderUtils';
import { PhotosTray } from '@/components/book-builder/PhotosTray';
import { BookSpreadCanvas } from '@/components/book-builder/BookSpreadCanvas';
import { SavedStatusPill } from '@/components/book-builder/SavedStatusPill';
import { PrintPreview } from '@/components/book-builder/PrintPreview';

const THEME_SLUG = 'journal';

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

// ------------------------------------------------------------- Page layouts --
// Preset page compositions — cheap to render (CSS only, no extra AI calls),
// swapping between them never triggers new illustration generation.
const LAYOUTS = [
  { key: 'image-top', label: 'Image top', Icon: PanelTop },
  { key: 'image-left', label: 'Side by side', Icon: Columns2 },
  { key: 'image-bottom', label: 'Image bottom', Icon: PanelBottom },
  { key: 'full-bleed', label: 'Full image', Icon: RectangleHorizontal },
  { key: 'text-only', label: 'Text only', Icon: AlignLeft },
];

// ------------------------------------------------------------- Page thumb --

function PageThumb({ section, index, isActive, isCover, theme, onSelect }) {
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: section.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  const img = resolveImageSrc(section);

  return (
    <div ref={setNodeRef} style={style} className="relative shrink-0 group" data-testid={`book-page-thumb-${section.id}`}>
      <button
        onClick={onSelect}
        className="block w-16 sm:w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 relative"
        style={{ borderColor: isActive ? theme.accent : theme.border }}
        data-testid={`book-page-thumb-select-${section.id}`}
      >
        {img ? (
          <img loading="lazy" decoding="async" src={img} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ background: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}>
            {section.illustration_status === 'generating'
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: theme.muted }} />
              : <ImageIcon className="h-3.5 w-3.5" style={{ color: theme.muted }} />}
          </div>
        )}
        <span
          className="absolute bottom-0 inset-x-0 text-[9px] font-medium text-center py-0.5 truncate px-1"
          style={{ background: 'rgba(0,0,0,0.55)', color: '#fff' }}
        >
          Page {index + 1}
        </span>
        {isCover && (
          <span className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full flex items-center justify-center" style={{ background: theme.accent }}>
            <Star className="h-2.5 w-2.5" style={{ color: '#fff' }} fill="#fff" />
          </span>
        )}
      </button>
      <button
        {...attributes} {...listeners}
        className="absolute -top-1.5 -left-1.5 h-4 w-4 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 cursor-grab active:cursor-grabbing bg-background border"
        style={{ borderColor: theme.border }}
        aria-label="Drag to reorder this page"
        data-testid={`book-page-drag-${section.id}`}
      >
        <GripVertical className="h-2.5 w-2.5" style={{ color: theme.muted }} />
      </button>
    </div>
  );
}

// ------------------------------------------------------------ Page canvas --
// The big, visual "page" editor for whichever section is active — composed
// per its chosen preset layout. No freeform drag/resize (by design, keeps
// this fast, cheap, and reliable on phones); the AI-illustrated image and
// editable title/text just get arranged differently per layout.

function PageCanvas({
  section, theme, pageNumber, totalPages, isCover,
  onEdit, onDelete, onIllustrate, onRewrite, onSetCover, onSetLayout, onPrev, onNext,
  onUploadImage, uploadingImage, onDropPhoto,
}) {
  const [title, setTitle] = useState(section.title || '');
  const [text, setText] = useState(section.text || '');
  const [dirty, setDirty] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const Icon = SOURCE_ICON[section.source_type] || PenLine;
  const layout = section.layout || 'image-top';
  const img = resolveImageSrc(section);
  const generating = section.illustration_status === 'generating';
  const failed = section.illustration_status === 'failed';
  const imageSourceLabel = section.image_source === 'upload' ? 'Your photo' : section.image_source === 'ai' ? 'AI illustrated' : null;

  useEffect(() => {
    setTitle(section.title || ''); setText(section.text || ''); setDirty(false);
  }, [section.id, section.updated_at, section.title, section.text]);

  const save = () => { if (dirty) { onEdit(section.id, { title, text }); setDirty(false); } };

  const handleDragOver = (e) => {
    if (!e.dataTransfer.types.includes('application/x-bm-book-photo')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDragOver(true);
  };
  const handleDragLeave = () => setDragOver(false);
  const handleDrop = (e) => {
    const raw = e.dataTransfer.getData('application/x-bm-book-photo');
    if (!raw) return;
    e.preventDefault();
    setDragOver(false);
    try {
      const photo = JSON.parse(raw);
      onDropPhoto?.(photo);
    } catch { /* ignore malformed payload */ }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onUploadImage(section.id, file);
  };

  const ImageBlock = ({ className }) => (
    <div
      className={`relative shrink-0 overflow-hidden group/img transition-shadow duration-150 ${className}`}
      style={{
        background: theme.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
        boxShadow: dragOver ? `inset 0 0 0 3px ${theme.accent}` : 'none',
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-testid={`book-page-image-${section.id}`}
    >
      <input
        ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden
        onChange={handleFileChange} aria-label="Upload a photo for this page"
        data-testid={`book-page-upload-input-${section.id}`}
      />
      {dragOver && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center text-xs font-medium pointer-events-none"
          style={{ background: `${theme.accent}26`, color: theme.text }}
          data-testid={`book-page-drop-target-${section.id}`}
        >
          Drop photo here
        </div>
      )}
      {img ? (
        <>
          <img loading="lazy" decoding="async" src={img} alt="" className="w-full h-full object-cover" />
          {imageSourceLabel && (
            <span
              className="absolute top-1.5 left-1.5 text-[9px] font-medium px-1.5 py-0.5 rounded-full"
              style={{ background: 'rgba(0,0,0,0.55)', color: '#fff' }}
              data-testid={`book-page-image-source-${section.id}`}
            >
              {imageSourceLabel}
            </span>
          )}
          <div
            className="absolute inset-0 flex items-end justify-center pb-2 opacity-0 group-hover/img:opacity-100 focus-within:opacity-100 transition-opacity duration-150"
            style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.5), transparent 55%)' }}
          >
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-white/95 text-black hover:bg-white transition-colors duration-150"
              data-testid={`book-page-replace-upload-${section.id}`}
            >
              Replace with your photo
            </button>
          </div>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 text-xs text-center px-3" style={{ color: theme.muted }}>
          {generating ? (
            <><Loader2 className="h-5 w-5 animate-spin" /> Illustrating…</>
          ) : (
            <>
              {failed && <span className="text-destructive text-[11px]">Illustration failed — try again</span>}
              <ImageIcon className="h-5 w-5" />
              <div className="flex items-center gap-1.5">
                <Button
                  type="button" size="sm" variant="outline" className="h-7 text-[11px] gap-1 px-2.5"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid={`book-page-upload-empty-${section.id}`}
                >
                  <Upload className="h-3 w-3" /> Upload a photo
                </Button>
                <Button
                  type="button" size="sm" variant="outline" className="h-7 text-[11px] gap-1 px-2.5"
                  onClick={() => onIllustrate(section.id)} disabled={generating}
                  data-testid={`book-page-illustrate-empty-${section.id}`}
                >
                  <Sparkles className="h-3 w-3" /> AI illustrate
                </Button>
              </div>
            </>
          )}
        </div>
      )}
      {(generating || uploadingImage) && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.35)' }}>
          <Loader2 className="h-5 w-5 animate-spin text-white" />
        </div>
      )}
    </div>
  );

  const titleField = (
    <Input
      value={title}
      onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
      onBlur={save}
      placeholder="Untitled page"
      className="h-9 font-display text-lg font-semibold border-none shadow-none px-0 bg-transparent"
      style={{ color: layout === 'full-bleed' ? '#fff' : theme.text }}
      data-testid={`book-section-title-${section.id}`}
    />
  );
  const textField = (growClass) => (
    <Textarea
      value={text}
      onChange={(e) => { setText(e.target.value); setDirty(true); }}
      onBlur={save}
      placeholder="Write this page\u2026"
      className={`text-sm resize-none border-none shadow-none px-0 bg-transparent focus-visible:ring-0 ${growClass}`}
      style={{ color: layout === 'full-bleed' ? 'rgba(255,255,255,0.9)' : theme.text }}
      data-testid={`book-section-text-${section.id}`}
    />
  );

  let body;
  if (layout === 'image-left') {
    body = (
      <div className="flex flex-col sm:flex-row gap-4 flex-1 min-h-0">
        <ImageBlock className="rounded-xl w-full sm:w-[42%] h-40 sm:h-auto" />
        <div className="flex-1 min-w-0 flex flex-col">
          {titleField}
          {textField('flex-1 min-h-[160px] mt-1')}
        </div>
      </div>
    );
  } else if (layout === 'image-bottom') {
    body = (
      <div className="flex flex-col flex-1 min-h-0 gap-3">
        <div className="flex flex-col min-h-[120px]">
          {titleField}
          {textField('flex-1 mt-1')}
        </div>
        <ImageBlock className="rounded-xl w-full h-44 sm:h-52" />
      </div>
    );
  } else if (layout === 'full-bleed') {
    body = (
      <div className="relative flex-1 min-h-[360px] rounded-xl overflow-hidden">
        <ImageBlock className="absolute inset-0 w-full h-full" />
        <div
          className="absolute inset-x-0 bottom-0 p-4 pt-10"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)' }}
        >
          {titleField}
          {textField('mt-1 max-h-28 overflow-y-auto')}
        </div>
      </div>
    );
  } else if (layout === 'text-only') {
    body = (
      <div className="flex-1 min-h-[280px] flex flex-col max-w-2xl mx-auto w-full pt-4">
        <Input
          value={title}
          onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
          onBlur={save}
          placeholder="Untitled page"
          className="h-10 font-display text-2xl font-semibold border-none shadow-none px-0 bg-transparent text-center"
          style={{ color: theme.text }}
          data-testid={`book-section-title-${section.id}`}
        />
        {textField('flex-1 min-h-[220px] mt-2 text-center')}
      </div>
    );
  } else {
    // image-top (default)
    body = (
      <div className="flex flex-col flex-1 min-h-0 gap-3">
        <ImageBlock className="rounded-xl w-full h-52 sm:h-64" />
        <div className="flex flex-col flex-1 min-h-[140px]">
          {titleField}
          {textField('flex-1 mt-1')}
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl border flex flex-col p-4 sm:p-6 flex-1 min-w-0"
      style={{ borderColor: theme.border, background: theme.mode === 'dark' ? 'rgba(255,255,255,0.02)' : '#fff', boxShadow: '0 8px 30px rgba(0,0,0,0.08)' }}
      data-testid={`book-page-canvas-${section.id}`}
    >
      {/* Canvas header: nav + page count + source badge */}
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onPrev} disabled={pageNumber <= 1} data-testid="book-page-prev-btn" aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs tabular-nums" style={{ color: theme.muted }}>Page {pageNumber} of {totalPages}</span>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onNext} disabled={pageNumber >= totalPages} data-testid="book-page-next-btn" aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <Badge variant="secondary" className="gap-1 text-[10px] uppercase tracking-wide" style={{ color: theme.accent2 }}>
          <Icon className="h-3 w-3" /> {SOURCE_LABEL[section.source_type] || 'Section'}
        </Badge>
      </div>

      {/* Layout picker */}
      <div className="flex items-center gap-1.5 mb-4 flex-wrap" data-testid={`book-page-layout-picker-${section.id}`}>
        {LAYOUTS.map((l) => (
          <button
            key={l.key}
            onClick={() => onSetLayout(section.id, l.key)}
            title={l.label}
            aria-pressed={layout === l.key}
            className="h-7 w-7 rounded-md flex items-center justify-center border transition-colors"
            style={{
              borderColor: layout === l.key ? theme.accent : theme.border,
              background: layout === l.key ? `${theme.accent}1f` : 'transparent',
              color: layout === l.key ? theme.accent : theme.muted,
            }}
            data-testid={`book-page-layout-${l.key}-${section.id}`}
          >
            <l.Icon className="h-3.5 w-3.5" />
          </button>
        ))}
      </div>

      {body}

      {/* Action row */}
      <div className="flex items-center gap-2 mt-4 pt-3 border-t flex-wrap" style={{ borderColor: theme.border }}>
        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => onRewrite(section)} data-testid={`book-section-rewrite-${section.id}`}>
          <Wand2 className="h-3.5 w-3.5" /> Rewrite with AI
        </Button>
        {img && (
          <Button
            size="sm" variant="outline" className="h-8 gap-1.5 text-xs"
            onClick={() => onIllustrate(section.id)}
            disabled={generating}
            data-testid={`book-section-illustrate-${section.id}`}
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5" />}
            Re-illustrate
          </Button>
        )}
        <Button
          size="sm" variant="outline" className="h-8 gap-1.5 text-xs"
          onClick={() => onSetCover(isCover ? null : section.id)}
          data-testid={`book-section-cover-${section.id}`}
        >
          <Star className="h-3.5 w-3.5" fill={isCover ? theme.accent : 'none'} style={{ color: isCover ? theme.accent : undefined }} />
          {isCover ? 'Cover page' : 'Set as cover'}
        </Button>
        <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs text-destructive hover:text-destructive ml-auto" onClick={() => onDelete(section.id)} data-testid={`book-section-delete-${section.id}`}>
          <Trash2 className="h-3.5 w-3.5" /> Remove page
        </Button>
      </div>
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
  const [activeId, setActiveId] = useState(null);
  const [trayOpen, setTrayOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  useEffect(() => {
    const open = () => setPrintOpen(true);
    window.addEventListener('bm-book-print', open);
    return () => window.removeEventListener('bm-book-print', open);
  }, []);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingImageFor, setUploadingImageFor] = useState(null);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | saved | error
  const [lastFailedSave, setLastFailedSave] = useState(null); // () => Promise, for Retry
  const pollRef = useRef(null);
  const savedResetRef = useRef(null);

  // Visible autosave feedback — wraps any mutating call so the title bar
  // always reflects Saving… / Saved / Save failed (design_guidelines.md).
  const withSaveStatus = useCallback((promise, retryFn) => {
    setSaveStatus('saving');
    if (savedResetRef.current) { clearTimeout(savedResetRef.current); savedResetRef.current = null; }
    promise.then(() => {
      setSaveStatus('saved');
      setLastFailedSave(null);
      savedResetRef.current = setTimeout(() => setSaveStatus('idle'), 2200);
    }).catch((err) => {
      setSaveStatus('error');
      setLastFailedSave(() => retryFn);
      throw err;
    });
    return promise;
  }, []);

  const retrySave = () => { if (lastFailedSave) lastFailedSave(); };

  const load = useCallback(() => {
    return BookBuilderAPI.get(projectId).then(({ data }) => {
      setProject(data);
      setTitleDraft(data.title || '');
      setStyleDraft(data.style_hint || '');
      return data;
    });
  }, [projectId]);

  useEffect(() => { load().catch(() => toast.error('Could not load this book')); }, [load]);

  // Keep `activeId` pointing at a real section — default to the first page
  // on load, and fall back sensibly if the active one gets removed.
  useEffect(() => {
    const sections = project?.sections || [];
    if (sections.length === 0) { setActiveId(null); return; }
    if (!activeId || !sections.some((s) => s.id === activeId)) {
      setActiveId(sections[0].id);
    }
  }, [project, activeId]);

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
      withSaveStatus(
        BookBuilderAPI.update(projectId, { title: titleDraft.trim() }),
        saveTitle,
      ).catch(() => {});
    }
  };
  const saveStyle = () => {
    if (styleDraft !== project.style_hint) {
      withSaveStatus(
        BookBuilderAPI.update(projectId, { style_hint: styleDraft }),
        saveStyle,
      ).catch(() => {});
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
      setActiveId(data.id);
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
      setActiveId(data.id);
      setFreeformOpen(false); setFreeformTitle(''); setFreeformText('');
      toast.success('Section added');
    } catch {
      toast.error('Could not add that section');
    }
  };

  const editSection = (id, patch) => {
    withSaveStatus(
      BookBuilderAPI.updateSection(projectId, id, patch),
      () => editSection(id, patch),
    ).catch(() => toast.error('Could not save your edit'));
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

  // Swapping a page's layout is a pure presentation change — it never
  // triggers a new illustration call, so it's free to tap around freely.
  const setLayout = (id, layout) => {
    setProject((p) => ({ ...p, sections: p.sections.map((s) => (s.id === id ? { ...s, layout } : s)) }));
    withSaveStatus(
      BookBuilderAPI.updateSection(projectId, id, { layout }),
      () => setLayout(id, layout),
    ).catch(() => toast.error('Could not save that layout'));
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

  // -------------------------------------------------- Photos tray --
  const photoTray = project?.photo_tray || [];

  const uploadPhotos = async (fileList) => {
    setUploadingPhotos(true);
    try {
      const { data } = await BookBuilderAPI.uploadPhotos(projectId, fileList);
      setProject((p) => ({ ...p, photo_tray: data.photo_tray }));
      toast.success(data.added.length > 1 ? `Added ${data.added.length} photos` : 'Photo added');
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Couldn't upload those photos — try JPG, PNG, or WEBP");
    } finally {
      setUploadingPhotos(false);
    }
  };

  const removePhoto = async (photoId) => {
    setProject((p) => ({ ...p, photo_tray: (p.photo_tray || []).filter((ph) => ph.id !== photoId) }));
    try {
      await BookBuilderAPI.removePhoto(projectId, photoId);
    } catch {
      toast.error('Could not remove that photo');
      load().catch(() => {});
    }
  };

  const requestApplyPhoto = (photo) => {
    if (!activeId || !project) return;
    const section = (project.sections || []).find((s) => s.id === activeId);
    if (section && resolveImageSrc(section)) {
      setPendingPhoto(photo);
    } else {
      applyPhotoNow(photo);
    }
  };

  const applyPhotoNow = (photo) => {
    if (!activeId) return;
    editSection(activeId, { image_url: photo.url, image_source: 'upload' });
    toast.success('Photo placed on this page');
    setPendingPhoto(null);
  };

  const uploadAndApplyToPage = async (sectionId, file) => {
    setUploadingImageFor(sectionId);
    try {
      const { data } = await BookBuilderAPI.uploadPhotos(projectId, [file]);
      setProject((p) => ({ ...p, photo_tray: data.photo_tray }));
      const added = data.added?.[0];
      if (added) editSection(sectionId, { image_url: added.url, image_source: 'upload' });
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Couldn't upload that photo — try JPG, PNG, or WEBP");
    } finally {
      setUploadingImageFor(null);
    }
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
  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === activeId));
  const activeSection = sections[activeIndex] || null;

  return (
    <div className="mt-4" data-testid="book-builder-editor">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between mb-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Input
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={saveTitle}
            className="text-xl font-display font-bold border-none shadow-none px-0 h-auto max-w-md"
            data-testid="book-builder-title-input"
          />
          <SavedStatusPill status={saveStatus} theme={theme} onRetry={retrySave} />
        </div>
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
        <Button
          size="sm" variant="outline" className="gap-1.5 relative" onClick={() => setTrayOpen(true)}
          data-testid="book-builder-photos-tray-btn"
        >
          <Images className="h-3.5 w-3.5" /> Photos
          {photoTray.length > 0 && (
            <Badge variant="secondary" className="h-4 min-w-4 px-1 text-[9px] ml-0.5">{photoTray.length}</Badge>
          )}
        </Button>
        <div className="w-full sm:w-auto sm:ml-auto flex items-center gap-2 flex-wrap">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setPrintOpen(true)} disabled={!sections.length} data-testid="book-builder-print-preview-btn">
            <Printer className="h-3.5 w-3.5" /> Print preview
          </Button>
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
            <div className="flex flex-col lg:flex-row gap-4" data-testid="book-builder-spread">
              {/* Page thumbnail filmstrip — horizontal scroll on mobile, vertical rail on desktop */}
              <div
                className="flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-y-auto lg:max-h-[70vh] lg:w-24 shrink-0 pb-2 lg:pb-0 lg:pr-1"
                data-testid="book-builder-filmstrip"
              >
                {sections.map((s, i) => (
                  <PageThumb
                    key={s.id}
                    section={s}
                    index={i}
                    theme={theme}
                    isActive={s.id === activeId}
                    isCover={project.cover_section_id === s.id}
                    onSelect={() => setActiveId(s.id)}
                  />
                ))}
              </div>

              {/* Active page canvas — wrapped in the open-book spread illusion */}
              {activeSection && (
                <BookSpreadCanvas theme={theme} facingSection={sections[activeIndex + 1] || null}>
                  <PageCanvas
                    key={activeSection.id}
                    section={activeSection}
                    theme={theme}
                    pageNumber={activeIndex + 1}
                    totalPages={sections.length}
                    isCover={project.cover_section_id === activeSection.id}
                    onEdit={editSection}
                    onDelete={setDeleteId}
                    onIllustrate={illustrateSection}
                    onRewrite={openRewrite}
                    onSetCover={setCover}
                    onSetLayout={setLayout}
                    onUploadImage={uploadAndApplyToPage}
                    uploadingImage={uploadingImageFor === activeSection.id}
                    onDropPhoto={requestApplyPhoto}
                    onPrev={() => setActiveId(sections[Math.max(0, activeIndex - 1)].id)}
                    onNext={() => setActiveId(sections[Math.min(sections.length - 1, activeIndex + 1)].id)}
                  />
                </BookSpreadCanvas>
              )}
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

      {/* Replace-confirm — shared by both click-to-apply (tray) and drag-onto-page */}
      <AlertDialog open={!!pendingPhoto} onOpenChange={(v) => !v && setPendingPhoto(null)}>
        <AlertDialogContent data-testid="photos-tray-replace-confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Replace current image?</AlertDialogTitle>
            <AlertDialogDescription>This page already has an image — placing this photo will replace it.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => applyPhotoNow(pendingPhoto)} data-testid="photos-tray-replace-confirm-button">
              Replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PictureBookViewer bookId={project.linked_picture_book_id} open={viewerOpen} onOpenChange={setViewerOpen} />
      <PrintPreview
        project={project}
        onSaveBlurb={(blurb) => { if (blurb !== project.cover_blurb) { setProject((p) => ({ ...p, cover_blurb: blurb })); BookBuilderAPI.update(projectId, { cover_blurb: blurb }).catch(() => toast.error('Could not save the blurb')); } }}
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        onSaveLayout={(id, patch) => {
          editSection(id, {
            ...(patch.frame ? { frame: patch.frame } : { frame: null, clear_frame: true }),
            ...(patch.font_scale == null ? { font_scale: null, auto_font: true } : { font_scale: patch.font_scale }),
          });
          toast.success('Page layout saved');
        }}
        onEditPage={(id) => { setPrintOpen(false); setActiveId(id); setTimeout(() => document.querySelector(`[data-testid="book-page-canvas-${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); }}
      />

      {/* Photos tray — Shutterfly-style reusable bin of the user's own uploads */}
      <Sheet open={trayOpen} onOpenChange={setTrayOpen}>
        <SheetContent side="right" className="w-full sm:max-w-sm flex flex-col" data-testid="book-builder-photos-sheet">
          <SheetHeader className="mb-1">
            <SheetTitle>Photos</SheetTitle>
          </SheetHeader>
          <PhotosTray
            theme={theme}
            photos={photoTray}
            uploading={uploadingPhotos}
            onUploadFiles={uploadPhotos}
            onApply={requestApplyPhoto}
            onRemove={removePhoto}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}

// -------------------------------------------------------------------- Page --

export default function BookBuilderPage() {
  const { projectId } = useParams();
  const theme = getTheme(THEME_SLUG);

  return (
    <ThemedStudioShell slug={THEME_SLUG} backTo="/studio/writing" backLabel="Writing Studio" testId="book-builder-page"
      onPrint={projectId ? () => window.dispatchEvent(new Event('bm-book-print')) : undefined}>
      {projectId ? <EditorView projectId={projectId} theme={theme} /> : <ProjectListView theme={theme} />}
    </ThemedStudioShell>
  );
}
