import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { friendlyError } from '@/lib/friendlyError';
import { AuthAPI, ConvAPI, PromptsAPI, CastAPI, RelationsAPI, TarotAPI, SongwritingAPI, PictureBookAPI } from '@/lib/api';
import { studioForMode } from '@/lib/studios';
import { startProject } from '@/lib/startProject';
import { useAuth } from '@/contexts/AuthContext';
import { usePrefs } from '@/contexts/PrefsContext';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import ModeSwitcher from '@/components/ModeSwitcher';
import MessageList from '@/components/MessageList';
import Composer from '@/components/Composer';
import EmptyState from '@/components/EmptyState';
import SettingsDrawer from '@/components/SettingsDrawer';
import AnalyzeContextDialog from '@/components/AnalyzeContextDialog';
import AudioRecorderDialog from '@/components/AudioRecorderDialog';
import ShareDialog from '@/components/ShareDialog';
import PromptLibraryDrawer from '@/components/PromptLibraryDrawer';
import HistorySheet from '@/components/HistorySheet';
import BriefDialog from '@/components/BriefDialog';
import RenameThroughoutPopover from '@/components/RenameThroughoutPopover';
import CharacterSheetDrawer from '@/components/CharacterSheetDrawer';
import ContinuityDrawer from '@/components/ContinuityDrawer';
import SceneCastPicker from '@/components/SceneCastPicker';
import SongwritingTransformBar from '@/components/SongwritingTransformBar';
import PictureBookViewer from '@/components/PictureBookViewer';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const MODELS = [
  { key: 'gpt-5.1', label: 'GPT-5.1', provider: 'OpenAI' },
  { key: 'gpt-5.2', label: 'GPT-5.2', provider: 'OpenAI' },
  { key: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', provider: 'Anthropic' },
  { key: 'claude-opus-5-5', label: 'Claude Opus 5.5', provider: 'Anthropic' },
  { key: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', provider: 'Google' },
  { key: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', provider: 'Google' },
];

export default function ChatPage() {
  const { convId } = useParams();
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const { focusMode, setFocusMode } = usePrefs();
  const { settings: appSettings } = useAppSettings();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(convId || null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [mode, setMode] = useState(appSettings?.default_mode || 'chat'); // chat | journal | story | analyze | vision | pdf | image
  const [model, setModel] = useState('gpt-5.1');
  // Per-studio model memory, saved on the account.
  const [studioModels, setStudioModels] = useState(() => user?.studio_models || {});
  useEffect(() => { if (user?.studio_models) setStudioModels(user.studio_models); }, [user?.studio_models]);
  const studioKey = studioForMode(mode)?.key || 'chat';
  useEffect(() => {
    const saved = studioModels[studioKey];
    if (saved && MODELS.some((m) => m.key === saved)) setModel(saved);
  }, [studioKey, studioModels]);
  const changeModel = (m) => {
    setModel(m);
    setStudioModels((prev) => ({ ...prev, [studioKey]: m }));
    AuthAPI.saveStudioModel(studioKey, m).catch((err) => console.warn('[chat] save studio model failed:', err));
  };
  const [imageProvider, setImageProvider] = useState('gemini'); // gpt-image-1 currently down via the LLM proxy (400) — default to the working provider
  const [storyGenre, setStoryGenre] = useState('fiction'); // 'fiction' | 'memoir'
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [contextDialogOpen, setContextDialogOpen] = useState(false);
  const [audioDialogOpen, setAudioDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [castOpen, setCastOpen] = useState(false);
  const [bookViewerOpen, setBookViewerOpen] = useState(false);
  const [activeBookId, setActiveBookId] = useState(null);
  const [bookChoiceOpen, setBookChoiceOpen] = useState(false);
  const [existingBook, setExistingBook] = useState(null);
  const [bookBusy, setBookBusy] = useState(false);
  const [castStats, setCastStats] = useState({ characters: 0, relationships: 0 });
  const [cast, setCast] = useState([]);
  const [sceneCastIds, setSceneCastIds] = useState([]);
  const [continuityOpen, setContinuityOpen] = useState(false);
  const [songwritingTransform, setSongwritingTransform] = useState([]);
  const [renameThroughout, setRenameThroughout] = useState({ open: false, find: '', anchor: null });
  const [composerSeed, setComposerSeed] = useState({ text: null, focus: false, key: 0 });
  const [pendingAnalyze, setPendingAnalyze] = useState(null);
  const [analyzeContext, setAnalyzeContext] = useState(null);
  const listRef = useRef(null);
  const skipNextFetchRef = useRef(false);

  // Load conversations.  All referenced symbols (ConvAPI, setConversations,
  // console) are stable module/setState refs — none belong in deps.
  const refreshConvs = useCallback(async () => {
    try {
      const { data } = await ConvAPI.list();
      setConversations(data);
    } catch (e) {
      console.error(e);
    }
    // All referenced symbols are stable module/setState refs.
  }, []);

  useEffect(() => { refreshConvs(); }, [refreshConvs]);

  // Sync route -> activeId
  useEffect(() => {
    setActiveId(convId || null);
  }, [convId]);

  // Pick up a "seed" stored by StudioPage when starting a new project (mode + genre + prompt).
  // All other symbols referenced inside (process.env, sessionStorage, console,
  // setState refs) are stable globals; only `convId` should trigger re-runs.
  useEffect(() => {
    if (!convId) return;
    try {
      const raw = sessionStorage.getItem(`bm-seed-${convId}`);
      if (!raw) return;
      const seed = JSON.parse(raw);
      sessionStorage.removeItem(`bm-seed-${convId}`);
      if (seed.mode) setMode(seed.mode);
      if (seed.genre) setStoryGenre(seed.genre);
      if (typeof seed.prompt === 'string' && seed.prompt) {
        setComposerSeed({ text: seed.prompt, focus: true, key: Date.now() });
      }
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[chat] failed to read studio seed:', err);
      }
    }
    // All other symbols (process.env, sessionStorage, console, setState refs)
    // are stable globals; only `convId` should trigger re-runs.
  }, [convId]);

  // Refresh cast count when active conversation changes
  // Refresh cast list whenever conversation changes OR the cast drawer closes
  // (the drawer is where characters get created / extracted / deleted).
  useEffect(() => {
    if (!activeId) { setCastStats({ characters: 0, relationships: 0 }); setCast([]); return; }
    Promise.all([CastAPI.list(activeId), RelationsAPI.list(activeId)])
      .then(([c, r]) => {
        setCast(c.data || []);
        setCastStats({
          characters: c.data?.length || 0,
          relationships: r.data?.length || 0,
        });
      })
      .catch(() => { setCast([]); setCastStats({ characters: 0, relationships: 0 }); });
  }, [activeId, castOpen]);

  // Reset scene scope when switching conversations (but NOT when the drawer toggles).
  useEffect(() => {
    setSceneCastIds([]);
  }, [activeId]);

  // Keep sceneCastIds clean if a character was deleted.
  useEffect(() => {
    if (sceneCastIds.length === 0) return;
    const valid = new Set(cast.map((c) => c.id));
    const filtered = sceneCastIds.filter((id) => valid.has(id));
    if (filtered.length !== sceneCastIds.length) setSceneCastIds(filtered);
  }, [cast, sceneCastIds]);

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

  // Sync the active mode from the conversation record when it loads / changes.
  useEffect(() => {
    if (!activeId) return;
    const conv = conversations.find((c) => c.id === activeId);
    if (conv?.mode) setMode(conv.mode);
  }, [activeId, conversations]);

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

  const handleContactLinked = (contactId) => {
    setConversations((prev) => prev.map((c) => (c.id === activeId ? { ...c, contact_id: contactId } : c)));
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

  const handleIllustrateBook = async () => {
    if (!activeId) return;
    try {
      const { data } = await PictureBookAPI.listForConv(activeId);
      if (data && data.length > 0) {
        setExistingBook(data[0]);
        setBookChoiceOpen(true);
      } else {
        await createPictureBook(false, null);
      }
    } catch {
      toast.error('Could not check for an existing picture book');
    }
  };

  const createPictureBook = async (append, bookId) => {
    setBookBusy(true);
    try {
      const { data } = append
        ? await PictureBookAPI.append(activeId, bookId, imageProvider)
        : await PictureBookAPI.create(activeId, imageProvider);
      setActiveBookId(data.id);
      setBookChoiceOpen(false);
      setBookViewerOpen(true);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start the picture book');
    } finally {
      setBookBusy(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await ConvAPI.remove(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) handleNewChat();
      toast.success('Conversation deleted');
    } catch { toast.error('Could not delete'); }
  };

  const handleIllustrate = async (prompt) => {
    if (!activeId || !prompt?.trim()) return;
    if (sending) { toast.warning('Hold on — finishing the current generation first'); return; }
    setSending(true);
    try {
      const res = await ConvAPI.imageGen(activeId, prompt, imageProvider);
      const { user: userMsg, assistant } = res.data;
      setMessages((prev) => {
        const ids = new Set(prev.map((m) => m.id));
        const next = [...prev];
        if (!ids.has(userMsg.id)) next.push(userMsg);
        if (!ids.has(assistant.id)) next.push(assistant);
        return next;
      });
      refreshConvs();
      toast.success('Illustration generated');
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.message || 'Could not generate image';
      toast.error(friendlyError(e, String(msg)));
    } finally {
      setSending(false);
    }
  };

  const seedComposer = useCallback((text) => {
    setComposerSeed({ text, focus: true, key: Date.now() });
  }, []);

  const handleMessageUpdated = useCallback((updated) => {
    setMessages((prev) => prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m)));
  }, []);

  const handleRenameThroughout = useCallback(({ find, anchor }) => {
    if (!activeId) {
      toast.info('Open or start a conversation first');
      return;
    }
    setRenameThroughout({ open: true, find, anchor });
  }, [activeId]);

  const handleSuggestionPick = useCallback((text) => {
    if (!text) return;
    seedComposer(text);
  }, [seedComposer]);

  const sendBriefedMessage = async (briefMode, payload) => {
    if (sending) {
      toast.warning('Hold on \u2014 finishing the current generation first');
      return;
    }
    setSending(true);
    try {
      let id = activeId;
      if (!id) {
        const { data } = await ConvAPI.create(briefMode === 'ad' ? 'Ad brief' : 'Music video brief');
        skipNextFetchRef.current = true;
        id = data.id;
        setActiveId(id);
        nav(`/c/${id}`);
      }
      const summary = briefMode === 'ad' ? buildAdBriefSummary(payload) : buildMvBriefSummary(payload);
      // Optimistic user message
      const optimistic = {
        id: `tmp-${Date.now()}`,
        role: 'user',
        text: summary,
        attachments: [],
        mode: briefMode,
        created_at: new Date().toISOString(),
        optimistic: true,
      };
      setMessages((prev) => [...prev, optimistic]);
      const res = briefMode === 'ad'
        ? await ConvAPI.ad(id, { ...payload, model })
        : await ConvAPI.musicVideo(id, { ...payload, model });
      const { user: userMsg, assistant } = res.data;
      setMessages((prev) => {
        const ids = new Set(prev.filter((m) => !m.optimistic).map((m) => m.id));
        const without = prev.filter((m) => !m.optimistic);
        const next = [...without];
        if (!ids.has(userMsg.id)) next.push(userMsg);
        if (!ids.has(assistant.id)) next.push(assistant);
        return next;
      });
      refreshConvs();
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.message || 'Could not send brief';
      toast.error(friendlyError(e, String(msg)));
      // Remove failed optimistic
      setMessages((prev) => prev.filter((m) => !m.optimistic));
    } finally {
      setSending(false);
    }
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
  const hasAssistantMessage = useMemo(
    () => messages.some((m) => m.role === 'assistant'),
    [messages]
  );

  const performAnalyze = async (text, ctx, images = []) => {
    if (sending) return;
    if (!text?.trim() && (!images || images.length === 0)) {
      toast.error('Paste a conversation or attach a screenshot to analyze'); return;
    }
    setSending(true);
    try {
      const id = await ensureConv();
      const optimisticAtts = (images || []).map((f) => ({
        kind: 'image', name: f.name, data_uri: URL.createObjectURL(f),
      }));
      const optimistic = {
        id: `tmp-${Date.now()}`,
        role: 'user',
        text: (ctx ? _buildContextHeader(ctx) : '') + (text || ''),
        attachments: optimisticAtts,
        mode: 'analyze',
        created_at: new Date().toISOString(),
        optimistic: true,
      };
      setMessages((prev) => [...prev, optimistic]);
      const payload = {
        text, model,
        images: images || [],
      };
      if (ctx) {
        if (ctx.participants?.length) payload.participants = ctx.participants;
        if (ctx.relationship) payload.relationship = ctx.relationship;
        if (ctx.userRole) payload.userRole = ctx.userRole;
        if (ctx.extraContext) payload.extraContext = ctx.extraContext;
        if (ctx.feelings) payload.feelings = ctx.feelings;
        if (ctx.heard) payload.heard = ctx.heard;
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
      toast.error(friendlyError(e, String(msg)));
      setMessages((prev) => prev.filter((m) => !m.optimistic));
    } finally {
      setSending(false);
    }
  };

  const performAnalyzeFollowup = async (text, images = []) => {
    if (sending) return;
    if (!text?.trim() && (!images || images.length === 0)) return;
    setSending(true);
    try {
      const id = await ensureConv();
      const optimisticAtts = (images || []).map((f) => ({
        kind: 'image', name: f.name, data_uri: URL.createObjectURL(f),
      }));
      const optimistic = {
        id: `tmp-${Date.now()}`,
        role: 'user',
        text: text || '(image only)',
        attachments: optimisticAtts,
        mode: 'analyze',
        created_at: new Date().toISOString(),
        optimistic: true,
      };
      setMessages((prev) => [...prev, optimistic]);
      const res = await ConvAPI.analyzeFollowup(id, { text, model, images: images || [] });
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
      const msg = e?.response?.data?.detail || e?.message || 'Follow-up failed';
      toast.error(friendlyError(e, String(msg)));
      setMessages((prev) => prev.filter((m) => !m.optimistic));
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async ({ text, file, pdf, images }) => {
    if (sending) return;
    const imgs = Array.isArray(images) ? images.filter(Boolean) : [];
    if (!['image', 'analyze', 'ad', 'music_video'].includes(mode) && !text?.trim() && !file && !pdf && imgs.length === 0) return;
    if ((mode === 'ad' || mode === 'music_video') && !text?.trim() && imgs.length === 0) {
      toast.error(mode === 'ad' ? 'Tell me about the brand, audience, or vibe' : 'Tell me the song — title, lyrics, or vibe');
      return;
    }
    if (mode === 'vision' && imgs.length === 0) {
      // Only the FIRST turn in a vision conversation needs a fresh upload —
      // once at least one image has been shared, follow-up prompts (e.g. a
      // suggestion chip) should be able to keep asking about it without
      // re-attaching. The backend carries the prior image(s) forward.
      const hasPriorImage = messages.some((m) => (m.attachments || []).some((a) => a.kind === 'image'));
      if (!hasPriorImage) {
        toast.error('Attach at least one photo first');
        return;
      }
      if (!text?.trim()) {
        toast.error('Add a question or instruction about the image');
        return;
      }
    }
    if (mode === 'pdf' && (!file || (Array.isArray(file) && file.length === 0))) { toast.error('Attach at least one document or image'); return; }
    if (mode === 'image' && !text?.trim()) { toast.error('Enter a prompt'); return; }
    if (mode === 'analyze' && !text?.trim() && imgs.length === 0) {
      toast.error('Paste a conversation or attach a screenshot to analyze'); return;
    }

    if (mode === 'analyze') {
      // After at least one analysis exists in this conversation, subsequent
      // turns become conversational follow-ups (questions / corrections /
      // new transcripts). The first analysis still goes through the context
      // dialog so the model knows who's who.
      if (hasAnalysis) {
        await performAnalyzeFollowup(text, imgs);
        return;
      }
      setPendingAnalyze({ text, images: imgs });
      setContextDialogOpen(true);
      return;
    }

    setSending(true);
    let id;
    try {
      id = await ensureConv();
      const optimisticAtts = [];
      // Multi-image optimistic previews
      for (const f of imgs) {
        optimisticAtts.push({ kind: 'image', name: f.name, data_uri: URL.createObjectURL(f) });
      }
      if (file && mode === 'pdf') {
        const docList = Array.isArray(file) ? file : [file];
        for (const f of docList) {
          optimisticAtts.push({ kind: f.type?.startsWith('image/') ? 'image' : 'pdf', name: f.name, size: f.size, data_uri: f.type?.startsWith('image/') ? URL.createObjectURL(f) : undefined });
        }
      }
      if (pdf && mode === 'journal') {
        optimisticAtts.push({ kind: 'pdf', name: pdf.name, size: pdf.size });
      }
      const pdfFileCount = Array.isArray(file) ? file.length : (file ? 1 : 0);
      const optimistic = {
        id: `tmp-${Date.now()}`,
        role: 'user',
        text: text || (imgs.length > 0 ? `(${imgs.length} photo${imgs.length > 1 ? 's' : ''})` : (pdfFileCount > 0 ? `(${pdfFileCount} file${pdfFileCount > 1 ? 's' : ''})` : (pdf?.name ? `(${pdf.name})` : ''))),
        attachments: optimisticAtts,
        mode,
        created_at: new Date().toISOString(),
        optimistic: true,
      };
      setMessages((prev) => [...prev, optimistic]);

      let res;
      if (mode === 'chat') {
        res = await ConvAPI.chat(id, text, model, imgs);
      } else if (mode === 'vision') {
        res = await ConvAPI.vision(id, imgs, text, model);
      } else if (mode === 'pdf') {
        setUploadProgress(0);
        res = await ConvAPI.pdf(id, file, text, model, (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        });
      } else if (mode === 'image') {
        res = await ConvAPI.imageGen(id, text, imageProvider);
      } else if (mode === 'journal') {
        res = await ConvAPI.journal(id, { text, files: imgs, pdf, model });
      } else if (mode === 'story') {
        res = await ConvAPI.story(id, { text, files: imgs, genre: storyGenre, model, sceneCastIds });
      } else if (mode === 'ad') {
        res = await ConvAPI.ad(id, { text, files: imgs, model });
      } else if (mode === 'music_video') {
        res = await ConvAPI.musicVideo(id, { text, files: imgs, model });
      } else if (mode === 'tarot') {
        res = await TarotAPI.read(id, { question: text, follow_up: true, voice: 'mystical', model });
      } else if (mode === 'songwriting') {
        // Pull the kind from prior turns (set when the studio first created the conversation).
        const priorKind =
          messages.find((m) => m.songwriting_kind)?.songwriting_kind ||
          'lyrics';
        res = await SongwritingAPI.write(id, {
          kind: priorKind,
          text: text || '',
          transformation_ids: Array.isArray(songwritingTransform) && songwritingTransform.length > 0
            ? songwritingTransform
            : null,
          model,
        });
        // Clear transforms after sending — one-shot, not sticky
        if (Array.isArray(songwritingTransform) && songwritingTransform.length > 0) {
          setSongwritingTransform([]);
        }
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
      if (mode === 'pdf' && res.data?.failed?.length) {
        toast.error(`Couldn't read ${res.data.failed.length} file${res.data.failed.length > 1 ? 's' : ''} — see the note at the end of the reply`);
      }
      refreshConvs();
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.message || 'Failed to send';
      toast.error(friendlyError(e, String(msg)));
      setMessages((prev) => prev.filter((m) => !m.optimistic));
    } finally {
      setSending(false);
      setUploadProgress(null);
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId);
  // Once a conversation exists, its `mode` is permanent (set at creation and
  // never changed server-side) — it IS the studio this thread belongs to.
  // We lock the ModeSwitcher pills to that studio's sibling modes so a stray
  // tap on an unrelated pill (e.g. "Vision" next to "Imagine") can't silently
  // reroute the next send to the wrong endpoint (this was the root cause of
  // art prompts sometimes triggering image *analysis* instead of *generation*
  // — the pill bar previously exposed all 11 modes on every conversation,
  // regardless of which studio actually owned it).
  const lockedStudio = activeConv?.mode ? studioForMode(activeConv.mode) : null;
  const allowedModes = lockedStudio ? lockedStudio.convModes : null; // null = unrestricted (no conv yet)

  return (
    <div className="dark chat-jewel h-screen w-full flex bg-background text-foreground overflow-hidden" data-testid="chat-jewel-shell">
      {/* Desktop sidebar */}
      {!focusMode && (
        <aside className="chat-glass hidden md:flex w-72 lg:w-80 border-r border-border flex-col">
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
          onChangeModel={changeModel}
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
          onIllustrateBook={
            (mode === 'story' || mode === 'journal') && activeId && hasAssistantMessage
              ? handleIllustrateBook
              : undefined
          }
          onContactLinked={handleContactLinked}
        />

        <ModeSwitcher
          mode={mode}
          onChangeMode={setMode}
          allowedModes={allowedModes}
          lockedStudioLabel={lockedStudio?.label}
          enabledFeatures={appSettings?.features}
          storyGenre={storyGenre}
          onChangeStoryGenre={setStoryGenre}
          imageProvider={imageProvider}
          onChangeImageProvider={setImageProvider}
          onPromptShuffle={async () => {
            try {
              const kind =
                mode === 'story' ? (storyGenre === 'memoir' ? 'memoir' : 'fiction') :
                mode === 'ad' ? 'ad' :
                mode === 'music_video' ? 'music_video' :
                'journal';
              const { data } = await PromptsAPI.random(kind);
              if (data?.prompt) {
                seedComposer(data.prompt);
                toast.success('Prompt loaded \u2014 edit and send when ready');
              }
            } catch {
              toast.error('Could not fetch a prompt');
            }
          }}
          onOpenLibrary={() => setLibraryOpen(true)}
          onOpenHistory={() => setHistoryOpen(true)}
          onOpenBrief={(mode === 'ad' || mode === 'music_video') ? () => setBriefOpen(true) : undefined}
          onOpenCast={mode === 'story' && activeId ? () => setCastOpen(true) : undefined}
          castCount={castStats.characters}
        />

        <div ref={listRef} className="flex-1 overflow-y-auto bm-scroll" data-testid="message-thread">
          {!activeId && messages.length === 0 ? (
            <EmptyState
              onPick={(suggestion) => {
                if (suggestion.mode) setMode(suggestion.mode);
                if (suggestion.genre) setStoryGenre(suggestion.genre);
                seedComposer(suggestion.text || '');
              }}
              userName={user?.name}
            />
          ) : (
            <MessageList
              messages={messages}
              loading={loadingMsgs}
              sending={sending}
              onIllustrate={handleIllustrate}
              onMessageUpdated={handleMessageUpdated}
              onRenameThroughout={handleRenameThroughout}
              onSuggestionPick={handleSuggestionPick}
            />
          )}
        </div>

        <Composer
          mode={mode}
          sending={sending}
          onSend={sendMessage}
          onOpenAudio={() => setAudioDialogOpen(true)}
          storyGenre={storyGenre}
          seed={composerSeed}
          isAnalyzeFollowup={mode === 'analyze' && hasAnalysis}
          uploadProgress={uploadProgress}
          aboveInput={
            mode === 'story' && cast.length > 0 ? (
              <SceneCastPicker
                cast={cast}
                value={sceneCastIds}
                onChange={setSceneCastIds}
                disabled={sending}
              />
            ) : mode === 'songwriting' && hasAssistantMessage ? (
              <SongwritingTransformBar
                values={songwritingTransform}
                onChange={setSongwritingTransform}
                disabled={sending}
              />
            ) : null
          }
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
            performAnalyze(pendingAnalyze.text, ctx, pendingAnalyze.images || []);
            setPendingAnalyze(null);
          }
        }}
      />

      <AudioRecorderDialog
        open={audioDialogOpen}
        onOpenChange={setAudioDialogOpen}
        onTranscribed={(text) => {
          // State-driven insert (via the same seed mechanism Composer already
          // trusts for prompts/library text) — NOT a raw DOM `.value =` poke.
          // The DOM-hack approach used to get silently reverted by React the
          // moment anything else re-rendered (e.g. this dialog closing right
          // after), which is why transcripts used to "disappear". The full
          // transcript is also auto-saved server-side (Saved voice memos) as
          // a permanent backup regardless of what happens here.
          setComposerSeed({ text, append: true, focus: true, key: Date.now() });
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

      <PromptLibraryDrawer
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        onUsePrompt={(p) => {
          const targetMode = p.mode || mode;
          const inScope = !allowedModes || allowedModes.includes(targetMode);
          if (inScope) {
            if (p.mode) setMode(p.mode);
            if (p.genre) setStoryGenre(p.genre);
            seedComposer(p.prompt);
            toast.success('Prompt loaded \u2014 edit and send when ready');
            return;
          }
          // This conversation is locked to a different studio (e.g. Chat) —
          // start a fresh conversation in the prompt's own studio instead of
          // silently rerouting the current thread (same guardrail as the
          // mode-switcher pill lock).
          const targetStudio = studioForMode(targetMode);
          const subMode = targetStudio?.subModes?.find(
            (s) => s.mode === targetMode && (s.genre || null) === (p.genre || null)
          ) || targetStudio?.subModes?.find((s) => s.mode === targetMode)
            || { mode: targetMode, genre: p.genre || null, label: targetStudio?.label };
          startProject(nav, subMode, targetStudio?.label, p.prompt)
            .then(() => toast.success('Started a new ' + (targetStudio?.label || 'project') + ' with that prompt'))
            .catch(() => toast.error('Could not start a new project'));
        }}
      />

      <HistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        mode={mode}
        conversations={conversations}
        onSelect={(c) => nav(`/c/${c.id}`)}
      />

      <BriefDialog
        open={briefOpen}
        onOpenChange={setBriefOpen}
        mode={mode}
        sending={sending}
        onSubmit={async ({ mode: m, payload }) => {
          setBriefOpen(false);
          // Build a readable summary into the composer (so user sees what was sent)
          const summary = m === 'ad'
            ? buildAdBriefSummary(payload)
            : buildMvBriefSummary(payload);
          seedComposer(summary);
          // Send via the right API with the structured fields attached
          await sendBriefedMessage(m, payload);
        }}
      />

      <RenameThroughoutPopover
        open={renameThroughout.open}
        anchor={renameThroughout.anchor}
        find={renameThroughout.find}
        conversationId={activeId}
        onClose={() => setRenameThroughout({ open: false, find: '', anchor: null })}
        onApplied={async () => {
          if (activeId) {
            try {
              const { data } = await ConvAPI.messages(activeId);
              setMessages(data);
            } catch (err) {
              if (process.env.NODE_ENV !== 'production') {
                console.warn('[chat] reload after rename failed:', err);
              }
            }
          }
        }}
      />

      <CharacterSheetDrawer
        open={castOpen}
        onOpenChange={setCastOpen}
        conversationId={activeId}
        onCountChange={setCastStats}
        onOpenContinuity={() => { setCastOpen(false); setContinuityOpen(true); }}
      />

      <PictureBookViewer
        bookId={activeBookId}
        open={bookViewerOpen}
        onOpenChange={setBookViewerOpen}
      />

      <AlertDialog open={bookChoiceOpen} onOpenChange={setBookChoiceOpen}>
        <AlertDialogContent data-testid="picture-book-choice-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>You already have a picture book here</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{existingBook?.title}&rdquo; already has {existingBook?.pages_count ?? ''} page(s) from this story.
              Add these new pages as the next chapter, or start a brand new picture book instead?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bookBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => createPictureBook(false, null)}
              disabled={bookBusy}
              className="bg-secondary text-foreground hover:bg-secondary/80"
              data-testid="picture-book-start-new"
            >
              Start a new one
            </AlertDialogAction>
            <AlertDialogAction
              onClick={() => createPictureBook(true, existingBook?.id)}
              disabled={bookBusy}
              data-testid="picture-book-add-chapter"
            >
              Add as next chapter
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ContinuityDrawer
        open={continuityOpen}
        onOpenChange={setContinuityOpen}
        conversationId={activeId}
      />
    </div>
  );
}

function buildAdBriefSummary(p) {
  const lines = ['Creative brief'];
  if (p.brand)       lines.push(`- Brand: ${p.brand}`);
  if (p.product)     lines.push(`- Product/offer: ${p.product}`);
  if (p.audience)    lines.push(`- Audience: ${p.audience}`);
  if (p.format_hint) lines.push(`- Format: ${p.format_hint}`);
  if (p.tone)        lines.push(`- Tone: ${p.tone}`);
  if (p.text && p.text.trim() && p.text !== 'Write me an ad based on the brief above.') lines.push(`\n${p.text}`);
  return lines.join('\n');
}

function buildMvBriefSummary(p) {
  const lines = ['Music video brief'];
  if (p.song_title) lines.push(`- Song: "${p.song_title}"`);
  if (p.artist)     lines.push(`- Artist: ${p.artist}`);
  if (p.genre)      lines.push(`- Genre: ${p.genre}`);
  if (p.bpm)        lines.push(`- BPM: ${p.bpm}`);
  if (p.mood)       lines.push(`- Mood: ${p.mood}`);
  if (p.lyrics)     lines.push(`\nLyrics:\n${p.lyrics}`);
  if (p.text && p.text.trim() && p.text !== 'Design the music video based on the brief above.') lines.push(`\n${p.text}`);
  return lines.join('\n');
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
  if (ctx.feelings) lines.push(`How it felt: ${ctx.feelings}`);
  if (ctx.heard) lines.push(`What you heard: ${ctx.heard}`);
  return lines.length ? lines.join('\n') + '\n\n---\n\n' : '';
}
