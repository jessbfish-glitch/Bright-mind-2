import { Sparkles, Plus, MessageSquare, Settings, MoreVertical, Pencil, Trash2, LogOut } from 'lucide-react';
import { useState } from 'react';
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
import { useAuth } from '@/contexts/AuthContext';

export default function Sidebar({
  user, conversations, activeId, onNewChat, onSelect, onRename, onDelete, onOpenSettings,
  variant = 'desktop',
}) {
  const { logout } = useAuth();
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  const commitRename = (id) => {
    if (renameValue.trim()) onRename(id, renameValue.trim());
    setRenamingId(null);
    setRenameValue('');
  };

  const newChatTestId = variant === 'mobile' ? 'new-chat-button-mobile' : 'new-chat-button';

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <div className="font-display text-base font-semibold leading-tight">BrightMind</div>
            <div className="text-xs text-muted-foreground">Calm AI for busy minds</div>
          </div>
        </div>
        <Button
          onClick={onNewChat}
          className="w-full h-11 rounded-xl gap-2"
          data-testid={newChatTestId}
        >
          <Plus className="h-4 w-4" /> New chat
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2">
          <div className="px-2 py-2 text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
            Conversations
          </div>
          {conversations.length === 0 && (
            <div className="px-3 py-6 text-sm text-muted-foreground text-center">
              No chats yet.<br />Start one above!
            </div>
          )}
          {conversations.map((c) => {
            const isActive = activeId === c.id;
            const isRenaming = renamingId === c.id;
            return (
              <div
                key={c.id}
                className={`group flex items-center gap-1 rounded-xl px-2 py-1.5 cursor-pointer ${
                  isActive ? 'bg-secondary' : 'hover:bg-muted'
                }`}
                data-testid="conversation-list-item"
              >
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
                            This will permanently remove all messages in “{c.title}”. This can't be undone.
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
