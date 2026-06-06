import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ConvAPI } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { usePrefs } from '@/contexts/PrefsContext';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MessageList from '@/components/MessageList';
import Composer from '@/components/Composer';
import EmptyState from '@/components/EmptyState';
import SettingsDrawer from '@/components/SettingsDrawer';
import AnalyzeContextDialog from '@/components/AnalyzeContextDialog';
import AudioRecorderDialog from '@/components/AudioRecorderDialog';
import ShareDialog from '@/components/ShareDialog';
import { Sheet, SheetContent } from '@/components/ui/sheet';

const MODELS = [
  { key: 'gpt-5.1', label: 'GPT-5.1', provider: 'OpenAI' },
  { key: 'gpt-5.2', label: 'GPT-5.2', provider: 'OpenAI' },
  { key: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', provider: 'Anthropic' },
  { key: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', provider: 'Google' },
  { key: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', provider: 'Google' },
];

export default function ChatPage() {
  const { convId } = useParams();
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const { focusMode, setFocusMode } = usePrefs();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(convId || null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState('chat'); // chat | vision | pdf | image | analyze
  const [model, setModel] = useState('gpt-5.1');
  const [imageProvider, setImageProvider] = useState('openai');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [contextDialogOpen, setContextDialogOpen] = useState(false);
  const [audioDialogOpen, setAudioDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [pendingAnalyze, setPendingAnalyze] = useState(null);
  const [analyzeContext, setAnalyzeContext] = useState(null);
  const listRef = useRef(null);
  const skipNextFetchRef = useRef(false);

  // Load conversations
  const refreshConvs = useCallback(async () => {
    try {
      const { data } = await ConvAPI.list();
      setConversations(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => { refreshConvs(); }, [refreshConvs]);

  // Sync route -> activeId
  useEffect(() => {
    setActiveId(convId || null);
  }, [convId]);

  // Load messages
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    if (skipNextFetchRef.current) {
      // We just created this conversation locally - skip auto-fetch to avoid
      // overwriting the optimistic user message while the chat API is pending.
      skipNextFetchRef.current = false;
      return;
    }
    let cancel = false;
    setLoadingMsgs(true);
    ConvAPI.messages(activeId)
      .then(({ data }) => { if (!cancel) setMessages(data); })
      .catch(() => { if (!cancel) setMessages([]); })
      .finally(() => { if (!cancel) setLoadingMsgs(false); });
    return () => { cancel = true; };
  }, [activeId]);

  // Scroll to bottom when new message arrives
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, sending]);

  const ensureConv = async () => {
    if (activeId) return activeId;
    const { data } = await ConvAPI.create('New chat');
    setConversations((prev) => [data, ...prev]);
    skipNextFetchRef.current = true; // we know it's empty
    setActiveId(data.id);
    nav(`/c/${data.id}`);
    return data.id;
  };

  const handleNewChat = async () => {
    setActiveId(null);
    setMessages([]);
    setMode('chat');
    nav('/');
    setMobileSidebarOpen(false);
  };

  const handleSelect = (id) => {
    setActiveId(id);
    nav(`/c/${id}`);
    setMobileSidebarOpen(false);
  };

  const handleRename = async (id, title) => {
    try {
      const { data } = await ConvAPI.rename(id, title);
      setConversations((prev) => prev.map((c) => (c.id === id ? data : c)));
      toast.success('Renamed');
    } catch { toast.error('Could not rename'); }
  };

  const handleChangeTags = async (tags) => {
    if (!activeId) return;
    try {
      const { data } = await ConvAPI.setTags(activeId, tags);
      setConversations((prev) => prev.map((c) => (c.id === activeId ? data : c)));
    } catch { toast.error('Could not update tags'); }
  };

  const handleExportPdf = () => {
    if (!activeId) return;
    document.body.classList.remove('bm-print-analysis-only');
    window.print();
  };

  const handleExportAnalysisPdf = () => {
    if (!activeId) return;
    document.body.classList.add('bm-print-analysis-only');
    setTimeout(() => {
      window.print();
      setTimeout(() => document.body.classList.remove('bm-print-analysis-only'), 500);
    }, 50);
  };

  const handleDelete = async (id) => {
    try {
      await ConvAPI.remove(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) handleNewChat();
      toast.success('Conversation deleted');
    } catch { toast.error('Could not delete'); }
  };

  const allTags = useMemo(() => {
    const s = new Set();
    conversations.forEach((c) => (c.tags || []).forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [conversations]);

  const hasAnalysis = useMemo(
    () => messages.some((m) => m.mode === 'analyze' && m.role === 'assistant'),
    [messages]
  );

  const performAnalyze = async (text, ctx) => {
    if (sending) return;
    if (!text?.trim()) { toast.error('Paste a conversation to analyze'); return; }
    setSending(true);
    try {
      const id = await ensureConv();
      const optimistic = {
        id: `tmp-${Date.now()}`,
        role: 'user',
        text: (ctx ? _buildContextHeader(ctx) : '') + text,
        attachments: [],
        mode: 'analyze',
        created_at: new Date().toISOString(),
        optimistic: true,
      };
      setMessages((prev) => [...prev, optimistic]);
      const payload = { text, model };
      if (ctx) {
        if (ctx.participants?.length) payload.participants = ctx.participants;
        if (ctx.relationship) payload.relationship = ctx.relationship;
        if (ctx.userRole) payload.user_role = ctx.userRole;
        if (ctx.extraContext) payload.extra_context = ctx.extraContext;
      }
      const res = await ConvAPI.analyze(id, payload);
      const { user: userMsg, assistant } = res.data;
      setMessages((prev) => {
        const noTmp = prev.filter((m) => !m.optimistic);
        const ids = new Set(noTmp.map((m) => m.id));
        const next = [...noTmp];
        if (!ids.has(userMsg.id)) next.push(userMsg);
        if (!ids.has(assistant.id)) next.push(assistant);
        return next;
      });
      refreshConvs();
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.message || 'Failed to analyze';
      toast.error(String(msg));
      setMessages((prev) => prev.filter((m) => !m.optimistic));
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async ({ text, file }) => {
    if (sending) return;
    if (mode !== 'image' && mode !== 'analyze' && !text?.trim() && !file) return;
    if (mode === 'vision' && !file) { toast.error('Attach an image first'); return; }
    if (mode === 'pdf' && !file) { toast.error('Attach a PDF first'); return; }
    if (mode === 'image' && !text?.trim()) { toast.error('Enter a prompt'); return; }
    if (mode === 'analyze' && !text?.trim()) { toast.error('Paste a conversation to analyze'); return; }

    if (mode === 'analyze') {
      setPendingAnalyze({ text });
      setContextDialogOpen(true);
      return;
    }

    setSending(true);
    let id;
    try {
      id = await ensureConv();
      const optimistic = {
        id: `tmp-${Date.now()}`,
        role: 'user',
        text: text || (file?.name ? `(${file.name})` : ''),
        attachments: file && (mode === 'vision') ? [{ kind: 'image', name: file.name, data_uri: URL.createObjectURL(file) }]
                    : file && (mode === 'pdf') ? [{ kind: 'pdf', name: file.name, size: file.size }]
                    : [],
        mode,
        created_at: new Date().toISOString(),
        optimistic: true,
      };
      setMessages((prev) => [...prev, optimistic]);

      let res;
      if (mode === 'chat') {
        res = await ConvAPI.chat(id, text, model);
      } else if (mode === 'vision') {
        res = await ConvAPI.vision(id, file, text, model);
      } else if (mode === 'pdf') {
        res = await ConvAPI.pdf(id, file, text, model);
      } else if (mode === 'image') {
        res = await ConvAPI.imageGen(id, text, imageProvider);
      }
      const { user: userMsg, assistant } = res.data;
      setMessages((prev) => {
        const noTmp = prev.filter((m) => !m.optimistic);
        const ids = new Set(noTmp.map((m) => m.id));
        const next = [...noTmp];
        if (!ids.has(userMsg.id)) next.push(userMsg);
        if (!ids.has(assistant.id)) next.push(assistant);
        return next;
      });
      refreshConvs();
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.message || 'Failed to send';
      toast.error(String(msg));
      setMessages((prev) => prev.filter((m) => !m.optimistic));
    } finally {
      setSending(false);
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId);

  return (
    <div className="h-screen w-full flex bg-background text-foreground overflow-hidden">
      {/* Desktop sidebar */}
      {!focusMode && (
        <aside className="hidden md:flex w-72 lg:w-80 border-r border-border bg-card flex-col">
          <Sidebar
            user={user}
            conversations={conversations}
            activeId={activeId}
            onNewChat={handleNewChat}
            onSelect={handleSelect}
            onRename={handleRename}
            onDelete={handleDelete}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </aside>
      )}

      {/* Mobile sidebar sheet */}
      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="p-0 w-80 max-w-[88vw]" data-testid="mobile-sidebar-sheet">
          <Sidebar
            variant="mobile"
            user={user}
            conversations={conversations}
            activeId={activeId}
            onNewChat={handleNewChat}
            onSelect={handleSelect}
            onRename={handleRename}
            onDelete={handleDelete}
            onOpenSettings={() => { setSettingsOpen(true); setMobileSidebarOpen(false); }}
          />
        </SheetContent>
      </Sheet>

      <main className="flex-1 flex flex-col min-w-0">
        <TopBar
          conv={activeConv}
          model={model}
          onChangeModel={setModel}
          models={MODELS}
          mode={mode}
          focusMode={focusMode}
          onToggleFocus={() => setFocusMode(!focusMode)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onRename={(t) => activeConv && handleRename(activeConv.id, t)}
          onChangeTags={activeConv ? handleChangeTags : null}
          allTags={allTags}
          onExportPdf={handleExportPdf}
          onExportAnalysisPdf={handleExportAnalysisPdf}
          onOpenShare={() => activeConv && setShareDialogOpen(true)}
          hasAnalysis={hasAnalysis}
        />

        <div ref={listRef} className="flex-1 overflow-y-auto bm-scroll" data-testid="message-thread">
          {!activeId && messages.length === 0 ? (
            <EmptyState
              onPick={(suggestion) => {
                if (suggestion.mode) setMode(suggestion.mode);
                setTimeout(() => {
                  const el = document.querySelector('[data-testid="composer-textarea"]');
                  if (el) { el.focus(); el.value = suggestion.text || ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
                }, 50);
              }}
              userName={user?.name}
            />
          ) : (
            <MessageList messages={messages} loading={loadingMsgs} sending={sending} />
          )}
        </div>

        <Composer
          mode={mode}
          onChangeMode={setMode}
          sending={sending}
          onSend={sendMessage}
          imageProvider={imageProvider}
          onChangeImageProvider={setImageProvider}
          onOpenAudio={() => setAudioDialogOpen(true)}
        />
      </main>

      <SettingsDrawer
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onLogout={() => { logout(); nav('/auth'); }}
      />

      <AnalyzeContextDialog
        open={contextDialogOpen}
        onOpenChange={setContextDialogOpen}
        initial={analyzeContext}
        onConfirm={(ctx) => {
          setAnalyzeContext(ctx);
          if (pendingAnalyze) {
            performAnalyze(pendingAnalyze.text, ctx);
            setPendingAnalyze(null);
          }
        }}
      />

      <AudioRecorderDialog
        open={audioDialogOpen}
        onOpenChange={setAudioDialogOpen}
        onTranscribed={(text) => {
          const el = document.querySelector('[data-testid="composer-textarea"]');
          if (el) {
            const current = el.value || '';
            const next = current ? `${current}\n\n${text}` : text;
            el.value = next;
            el.focus();
            const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
            nativeSetter.call(el, next);
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }}
      />

      <ShareDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        conv={activeConv}
        onConvUpdated={(updated) => {
          setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        }}
      />
    </div>
  );
}

function _buildContextHeader(ctx) {
  if (!ctx) return '';
  const lines = [];
  if (ctx.participants?.length) {
    for (const p of ctx.participants) {
      let row = `• ${p.label}`;
      if (p.name) row += ` (${p.name})`;
      if (p.description) row += ` — ${p.description}`;
      lines.push(row);
    }
  }
  if (ctx.relationship) lines.push(`Relationship: ${ctx.relationship}`);
  if (ctx.userRole) lines.push(`You are: ${ctx.userRole}`);
  if (ctx.extraContext) lines.push(`Context: ${ctx.extraContext}`);
  return lines.length ? lines.join('\n') + '\n\n---\n\n' : '';
}
