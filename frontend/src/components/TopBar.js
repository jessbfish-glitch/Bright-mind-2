import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Eye, EyeOff, MoreVertical, Download, FileDown, Printer, Link2, FileText, LayoutGrid, BookOpen, BrainCircuit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import TagsEditor from '@/components/TagsEditor';
import ContactLinkBar from '@/components/ContactLinkBar';
import WhatIRememberRail from '@/components/WhatIRememberRail';
import { MoodChip } from '@/components/MoodChip';
import BrandBorderSparkles from '@/components/BrandBorderSparkles';
import { ConvAPI } from '@/lib/api';

const MODE_LABEL = {
  chat: 'Chat',
  journal: 'Journal',
  story: 'Story',
  vision: 'Vision',
  pdf: 'PDF',
  image: 'Image',
  analyze: 'Analyze',
};

const MODE_COLOR = {
  chat:        'bg-[hsl(var(--gold))]/12 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] border-[hsl(var(--gold))]/40',
  journal:     'bg-[hsl(var(--pop-lime))]/15 text-[hsl(var(--pop-lime))] border-[hsl(var(--pop-lime))]/45',
  story:       'bg-[hsl(var(--pop-red))]/15 text-[hsl(var(--pop-red))] border-[hsl(var(--pop-red))]/45',
  analyze:     'bg-[hsl(var(--pop-teal))]/15 text-[hsl(var(--pop-teal))] border-[hsl(var(--pop-teal))]/45',
  ad:          'bg-[hsl(var(--pop-red))]/15 text-[hsl(var(--pop-red))] border-[hsl(var(--pop-red))]/45',
  music_video: 'bg-[hsl(var(--pop-red))]/15 text-[hsl(var(--pop-red))] border-[hsl(var(--pop-red))]/45',
  vision:      'bg-[hsl(var(--pop-lime))]/15 text-[hsl(var(--pop-lime))] border-[hsl(var(--pop-lime))]/45',
  pdf:         'bg-[hsl(var(--pop-teal))]/15 text-[hsl(var(--pop-teal))] border-[hsl(var(--pop-teal))]/45',
  image:       'bg-[hsl(var(--gold-bright))]/15 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] border-[hsl(var(--gold-bright))]/40',
};

export default function TopBar({
  conv, model, onChangeModel, models, mode,
  focusMode, onToggleFocus, onOpenMobileSidebar, onRename,
  onChangeTags, allTags, onExportPdf, onExportAnalysisPdf, onOpenShare,
  hasAnalysis, onIllustrateBook, onContactLinked,
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(conv?.title || '');
  const [rememberOpen, setRememberOpen] = useState(false);
  useEffect(() => { setTitle(conv?.title || ''); }, [conv?.id, conv?.title]);

  const commit = () => {
    setEditing(false);
    if (title && title !== conv?.title) onRename(title);
  };

  const downloadMarkdown = () => {
    if (!conv) return;
    _downloadAuthed(ConvAPI.exportUrl(conv.id), `${_safe(conv.title)}.md`);
  };

  const downloadAnalysisMarkdown = () => {
    if (!conv) return;
    _downloadAuthed(ConvAPI.exportAnalysisUrl(conv.id), `${_safe(conv.title)}-analysis.md`);
  };

  return (
    <div className="sticky top-0 z-20 bg-background/85 backdrop-blur bm-brand-border">
      <BrandBorderSparkles />
      <div className="flex items-center gap-2 px-3 sm:px-4 py-2.5">
        <Button
          variant="ghost" size="icon"
          className="md:hidden"
          onClick={onOpenMobileSidebar}
          aria-label="Open menu"
          data-testid="open-mobile-sidebar-button"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <Link
          to="/"
          className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium border border-border hover:bg-secondary hover:border-foreground/30 hover:-translate-y-[1px] hover:shadow-sm active:translate-y-0 active:scale-[0.97] transition-[background-color,border-color,transform,box-shadow] duration-200 shrink-0"
          title="Back to Studios"
          data-testid="topbar-back-to-studios"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Studios</span>
        </Link>

        <div className="flex-1 min-w-0 flex items-center gap-2">
          {editing && conv ? (
            <Input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setEditing(false); setTitle(conv.title); } }}
              className="h-9 text-sm max-w-md"
              data-testid="conversation-title-input"
            />
          ) : (
            <button
              onClick={() => conv && setEditing(true)}
              className="font-display text-base sm:text-lg font-semibold truncate hover:underline underline-offset-4 decoration-dotted"
              title={conv?.title || 'New chat'}
              data-testid="conversation-title-display"
            >
              {conv?.title || 'New chat'}
            </button>
          )}
          <Badge
            variant="outline"
            className={`shrink-0 hidden sm:inline-flex rounded-full px-2.5 py-0.5 text-xs ${MODE_COLOR[mode] || ''}`}
            data-testid="mode-badge"
          >
            {MODE_LABEL[mode]}
          </Badge>
        </div>

        <Select value={model} onValueChange={onChangeModel}>
          <SelectTrigger
            className="h-9 rounded-xl w-[150px] sm:w-[200px] text-sm"
            data-testid="model-picker"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {models.map((m) => (
              <SelectItem key={m.key} value={m.key} data-testid={`model-option-${m.key}`}>
                <div className="flex flex-col">
                  <span className="font-medium">{m.label}</span>
                  <span className="text-[11px] text-muted-foreground">{m.provider}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <MoodChip className="hidden sm:inline-flex" />

        <Button
          variant="ghost" size="icon"
          onClick={() => setRememberOpen(true)}
          aria-label="What I remember about you"
          title="What I remember about you"
          data-testid="topbar-remember-button"
        >
          <BrainCircuit className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost" size="icon"
          onClick={onToggleFocus}
          aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
          title={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
          data-testid="focus-mode-toggle"
        >
          {focusMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>

        {conv && (
          <>
            <Button
              variant="outline" size="sm"
              onClick={onOpenShare}
              className="h-9 gap-1.5 hidden sm:inline-flex"
              data-testid="topbar-share-button"
            >
              <Link2 className="h-3.5 w-3.5" /> Share
              {conv.share_token && <span className="text-[10px] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] font-medium">ON</span>}
            </Button>
            <Button
              variant="outline" size="sm"
              onClick={onExportPdf}
              className="h-9 gap-1.5 hidden sm:inline-flex"
              data-testid="topbar-pdf-button"
            >
              <Printer className="h-3.5 w-3.5" /> PDF
            </Button>
          </>
        )}

        {conv && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="More" data-testid="topbar-more-button">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={onOpenShare} className="sm:hidden" data-testid="topbar-share-button-mobile">
                <Link2 className="h-4 w-4 mr-2" /> Share public link
                {conv.share_token && <span className="ml-auto text-[10px] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] font-medium">ON</span>}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onExportPdf} className="sm:hidden" data-testid="export-pdf-button-mobile">
                <Printer className="h-4 w-4 mr-2" /> Print / Save as PDF
              </DropdownMenuItem>
              <DropdownMenuSeparator className="sm:hidden" />
              <DropdownMenuItem onClick={downloadMarkdown} data-testid="export-markdown-button">
                <FileDown className="h-4 w-4 mr-2" /> Export as Markdown
              </DropdownMenuItem>
              {onIllustrateBook && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onIllustrateBook} data-testid="illustrate-picture-book-button">
                    <BookOpen className="h-4 w-4 mr-2" /> Illustrate as Picture Book
                  </DropdownMenuItem>
                </>
              )}
              {hasAnalysis && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={downloadAnalysisMarkdown} data-testid="export-analysis-md-button">
                    <FileText className="h-4 w-4 mr-2" /> Export analysis only (.md)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onExportAnalysisPdf} data-testid="export-analysis-pdf-button">
                    <Printer className="h-4 w-4 mr-2" /> Print analysis as PDF
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {conv && onChangeTags && (
        <div className="px-3 sm:px-4 pb-2 -mt-1 flex items-center gap-2 flex-wrap">
          <TagsEditor tags={conv.tags || []} onChange={onChangeTags} allTags={allTags} compact={false} />
          {mode === 'analyze' && (
            <ContactLinkBar
              conversationId={conv.id}
              contactId={conv.contact_id}
              onLinked={onContactLinked}
            />
          )}
        </div>
      )}

      <Sheet open={rememberOpen} onOpenChange={setRememberOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col" data-testid="topbar-remember-sheet">
          <SheetHeader>
            <SheetTitle className="font-display text-2xl">What I remember</SheetTitle>
          </SheetHeader>
          <div className="flex-1 min-h-0 mt-4">
            <WhatIRememberRail onNavigate={() => setRememberOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function _safe(s) {
  return (s || 'conversation').replace(/[^\w-]+/g, '_').slice(0, 60) || 'conversation';
}

function _downloadAuthed(url, filename) {
  // Auth happens via the httpOnly session cookie (credentials:'include').
  fetch(url, { credentials: 'include' })
    .then(async (r) => {
      if (!r.ok) {
        const t = await r.text().catch(() => '');
        throw new Error(t || `Download failed (${r.status})`);
      }
      return r.blob();
    })
    .then((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    })
    .catch((e) => {
      import('sonner').then(({ toast }) => toast.error(e.message || 'Download failed'));
    });
}
