import { Plus, MessageSquare, Settings, MoreVertical, Pencil, Trash2, Search, X, Tag, Filter, LayoutGrid, HelpCircle } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { tagColor } from '@/components/TagsEditor';
import ShareAppButton from '@/components/ShareAppButton';
import BrandBorderSparkles from '@/components/BrandBorderSparkles';

export default function Sidebar({
  user, conversations, activeId, onNewChat, onSelect, onRename, onDelete, onOpenSettings,
  variant = 'desktop',
}) {
  const { logout } = useAuth();
  const { settings } = useAppSettings();
  const nav = useNavigate();
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState(null);

  const commitRename = (id) => {
    if (renameValue.trim()) onRename(id, renameValue.trim());
    setRenamingId(null);
    setRenameValue('');
  };

  const newChatTestId = variant === 'mobile' ? 'new-chat-button-mobile' : 'new-chat-button';
  const backTestId = variant === 'mobile' ? 'back-to-studios-button-mobile' : 'back-to-studios-button';

  const allTags = useMemo(() => {
    const s = new Set();
    conversations.forEach((c) => (c.tags || []).forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [conversations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter((c) => {
      if (activeTag && !(c.tags || []).includes(activeTag)) return false;
      if (!q) return true;
      const title = (c.title || '').toLowerCase();
      const tags = (c.tags || []).join(' ');
      return title.includes(q) || tags.includes(q);
    });
  }, [conversations, query, activeTag]);

  return (
    <div className="flex flex-col h-full">
      <div className="relative p-4 bm-brand-border">
        <BrandBorderSparkles />
        <div className="flex items-center gap-2.5 mb-4">
          <div className="h-9 w-9 rounded-xl flex items-center justify-center ring-1 ring-black/10 shadow-md bg-white/95 overflow-hidden">
            <img loading="lazy" decoding="async" src="/logo-icon.png" alt="" className="h-7 w-7 object-contain" data-testid="sidebar-logo" />
          </div>
          <div>
            <div className="font-display text-base font-semibold leading-tight" data-testid="sidebar-app-name">{settings?.app_name || 'BrightMind'}</div>
            <div className="text-[10px] text-muted-foreground tracking-[0.14em] uppercase" data-testid="sidebar-app-tagline">{settings?.tagline || 'Uniquely You'}</div>
          </div>
        </div>

        {/* Primary global nav — always visible, takes you back to the studio picker. */}
        <Button
          onClick={() => nav('/')}
          className="w-full h-11 rounded-xl gap-2 font-semibold"
          data-testid={backTestId}
        >
          <LayoutGrid className="h-4 w-4" /> Back to Studios
        </Button>

        {/* Secondary action — starts a fresh conversation inside the current context. */}
        <Button
          onClick={onNewChat}
          variant="outline"
          className="w-full h-9 rounded-xl gap-2 mt-2 text-xs"
          data-testid={newChatTestId}
        >
          <Plus className="h-3.5 w-3.5" /> New chat
        </Button>
      </div>

      {/* Search */}
      <div className="px-3 pt-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations…"
            aria-label="Search conversations"
            className="pl-8 pr-8 h-9 rounded-xl text-sm"
            data-testid="conversation-search-input"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-muted"
              data-testid="conversation-search-clear"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        {allTags.length > 0 && (
          <div className="flex items-center flex-wrap gap-1 mt-2">
            <Filter className="h-3 w-3 text-muted-foreground" />
            <button
              onClick={() => setActiveTag(null)}
              className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                activeTag === null ? 'bg-secondary border-border text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
              data-testid="filter-all-tag"
            >
              All
            </button>
            {allTags.map((t) => (
              <button
                key={t}
                onClick={() => setActiveTag(activeTag === t ? null : t)}
                className={`text-[10px] px-2 py-0.5 rounded-full border ${
                  activeTag === t ? tagColor(t) : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
                data-testid={`filter-tag-${t}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2">
          <div className="px-2 py-2 text-[11px] uppercase tracking-wider text-muted-foreground font-medium flex items-center justify-between">
            <span>Conversations</span>
            <span className="text-[10px] normal-case tracking-normal">
              {filtered.length}{filtered.length !== conversations.length ? ` / ${conversations.length}` : ''}
            </span>
          </div>
          {conversations.length === 0 && (
            <div className="px-3 py-6 text-sm text-muted-foreground text-center">
              No chats yet.<br />Start one above!
            </div>
          )}
          {conversations.length > 0 && filtered.length === 0 && (
            <div className="px-3 py-6 text-sm text-muted-foreground text-center">
              Nothing matches &ldquo;<span className="text-foreground">{query || activeTag}</span>&rdquo;.
            </div>
          )}
          {filtered.map((c) => {
            const isActive = activeId === c.id;
            const isRenaming = renamingId === c.id;
            return (
              <div
                key={c.id}
                className={`group flex flex-col gap-0.5 rounded-xl px-2 py-1.5 cursor-pointer ${
                  isActive ? 'bg-secondary' : 'hover:bg-muted'
                }`}
                data-testid="conversation-list-item"
              >
                <div className="flex items-center gap-1">
                  <MessageSquare className="h-4 w-4 text-muted-foreground shrink-0" />
                  {isRenaming ? (
                    <Input
                      autoFocus
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={() => commitRename(c.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(c.id);
                        if (e.key === 'Escape') { setRenamingId(null); setRenameValue(''); }
                      }}
                      className="h-8 text-sm flex-1"
                      data-testid="conversation-rename-input"
                    />
                  ) : (
                    <button
                      onClick={() => onSelect(c.id)}
                      className="flex-1 text-left text-sm truncate py-1"
                      title={c.title}
                    >
                      {c.title || 'Untitled'}
                    </button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 opacity-40 hover:opacity-100 group-hover:opacity-100 focus:opacity-100 data-[state=open]:opacity-100 shrink-0"
                        aria-label="More"
                        data-testid="conversation-menu-button"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => { setRenamingId(c.id); setRenameValue(c.title || ''); }}
                        data-testid="conversation-rename-button"
                      >
                        <Pencil className="h-4 w-4 mr-2" /> Rename
                      </DropdownMenuItem>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem
                            onSelect={(e) => e.preventDefault()}
                            className="text-destructive focus:text-destructive"
                            data-testid="conversation-delete-button"
                          >
                            <Trash2 className="h-4 w-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent data-testid="delete-conversation-dialog">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently remove all messages in &ldquo;{c.title}&rdquo;. This can&apos;t be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => onDelete(c.id)}
                              className="bg-destructive hover:bg-destructive/90"
                              data-testid="confirm-delete-button"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {(c.tags && c.tags.length > 0) && (
                  <div className="flex flex-wrap gap-1 pl-6">
                    {c.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className={`text-[9.5px] px-1.5 py-0.5 rounded-full border ${tagColor(t)}`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <div className="p-3 border-t border-border flex items-center gap-2">
        <div className="h-9 w-9 rounded-full bg-secondary border border-border flex items-center justify-center font-medium">
          {(user?.name || user?.email || '?').slice(0, 1).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{user?.name || 'You'}</div>
          <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
        </div>
        <Button
          variant="ghost" size="icon"
          onClick={() => nav('/help')}
          aria-label="Help & Guide"
          title="Help & Guide"
          data-testid="open-help-button"
        >
          <HelpCircle className="h-4 w-4" />
        </Button>
        <ShareAppButton testId={`sidebar-share-app-${variant}`} />
        <Button
          variant="ghost" size="icon"
          onClick={onOpenSettings}
          aria-label="Settings"
          data-testid="open-settings-button"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
