import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { MemoryAPI } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  ArrowLeft, BrainCircuit, Loader2, Plus, Pencil, Trash2, Sparkles,
  UserCircle2, Heart, Palette, Briefcase, HeartPulse, Target, History, MoreHorizontal,
  CalendarClock,
} from 'lucide-react';

const CATEGORIES = ['identity', 'relationships', 'preferences', 'work', 'health', 'goals', 'commitments', 'history', 'other'];

const CATEGORY_META = {
  identity:      { label: 'Identity & Basics',     icon: UserCircle2 },
  relationships: { label: 'People & Relationships', icon: Heart },
  preferences:   { label: 'Preferences & Style',    icon: Palette },
  work:          { label: 'Work & Routine',         icon: Briefcase },
  health:        { label: 'Health & Wellbeing',     icon: HeartPulse },
  goals:         { label: 'Goals & Growth',         icon: Target },
  commitments:   { label: 'Schedules, Numbers & Commitments', icon: CalendarClock },
  history:       { label: 'Life History',           icon: History },
  other:         { label: 'Other',                  icon: MoreHorizontal },
};

export default function MemoryPage({ embedded = false }) {
  const [facts, setFacts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [addCategory, setAddCategory] = useState('other');
  const [addContent, setAddContent] = useState('');
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = () => {
    setLoading(true);
    MemoryAPI.list()
      .then(({ data }) => setFacts(data.facts || []))
      .catch(() => toast.error('Could not load your memory'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const grouped = {};
  (facts || []).forEach((f) => {
    const cat = CATEGORIES.includes(f.category) ? f.category : 'other';
    (grouped[cat] = grouped[cat] || []).push(f);
  });

  const submitAdd = async () => {
    const content = addContent.trim();
    if (!content) {
      toast.error('Write something to remember first');
      return;
    }
    setAdding(true);
    try {
      const { data } = await MemoryAPI.add(addCategory, content);
      setFacts((prev) => [data, ...(prev || [])]);
      setAddContent('');
      setAddOpen(false);
      toast.success('Added to your memory');
    } catch {
      toast.error('Could not save that');
    } finally {
      setAdding(false);
    }
  };

  const startEdit = (f) => { setEditId(f.id); setEditContent(f.content); };

  const submitEdit = async () => {
    const content = editContent.trim();
    if (!content) {
      toast.error("Content can't be empty");
      return;
    }
    setSavingEdit(true);
    try {
      await MemoryAPI.update(editId, content);
      setFacts((prev) => prev.map((f) => (f.id === editId ? { ...f, content } : f)));
      setEditId(null);
      toast.success('Updated');
    } catch {
      toast.error('Could not save that edit');
    } finally {
      setSavingEdit(false);
    }
  };

  const removeFact = async (id) => {
    const prev = facts;
    setFacts((cur) => cur.filter((f) => f.id !== id));
    try {
      await MemoryAPI.remove(id);
      toast.success('Forgotten');
    } catch {
      toast.error('Could not remove that — restoring');
      setFacts(prev);
    }
  };

  const clearAll = async () => {
    setClearing(true);
    try {
      await MemoryAPI.clearAll();
      setFacts([]);
      toast.success('Your memory has been cleared');
    } catch {
      toast.error('Could not clear your memory');
    } finally {
      setClearing(false);
    }
  };

  const inner = (
    <>
        {!embedded && (
          <>
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6"
                  data-testid="memory-back-link">
              <ArrowLeft className="h-3 w-3" /> Back to studios
            </Link>

            <div className="flex items-center gap-2 mb-1">
              <BrainCircuit className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
              <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Settings</span>
            </div>
            <h1 className="font-display text-3xl font-semibold mb-1">Your Memory</h1>
            <p className="text-sm text-muted-foreground mb-6 max-w-lg">
              Everything the AI has learned about you across every studio — chat, Analyze, Self Improvement,
              Tarot, and more — so it never has to ask twice and can give you more personal answers. It
              updates automatically as you talk. You're always in control: edit or remove anything below.
            </p>
          </>
        )}

        <div className="flex items-center gap-2 mb-5">
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <Button onClick={() => setAddOpen(true)} size="sm" className="gap-1.5" data-testid="memory-add-btn">
              <Plus className="h-4 w-4" /> Remember something
            </Button>
            <DialogContent data-testid="memory-add-dialog">
              <DialogHeader>
                <DialogTitle>Add to your memory</DialogTitle>
                <DialogDescription>Tell it something to remember from now on, in any studio.</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div>
                  <Label htmlFor="memory-add-category">Category</Label>
                  <Select value={addCategory} onValueChange={setAddCategory}>
                    <SelectTrigger id="memory-add-category" data-testid="memory-add-category-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>{CATEGORY_META[c].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="memory-add-content">What should it remember?</Label>
                  <Textarea
                    id="memory-add-content" rows={3} value={addContent}
                    onChange={(e) => setAddContent(e.target.value)}
                    placeholder="e.g. My dog's name is Biscuit and he's a rescue."
                    data-testid="memory-add-content-input"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddOpen(false)} data-testid="memory-add-cancel">Cancel</Button>
                <Button onClick={submitAdd} disabled={adding} data-testid="memory-add-submit">
                  {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Remember this'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {facts?.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 text-destructive hover:text-destructive" data-testid="memory-clear-all-btn">
                  <Trash2 className="h-4 w-4" /> Forget everything
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent data-testid="memory-clear-all-dialog">
                <AlertDialogHeader>
                  <AlertDialogTitle>Forget everything?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes all {facts.length} things it has learned about you. Future
                    conversations will start fresh, with no memory of past ones, until it learns again.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel data-testid="memory-clear-all-cancel">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={clearAll} disabled={clearing} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="memory-clear-all-confirm">
                    {clearing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Forget everything'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {loading && (
          <div className="space-y-3" data-testid="memory-loading">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
          </div>
        )}

        {!loading && facts?.length === 0 && (
          <Card className="p-8 text-center" data-testid="memory-empty-state">
            <Sparkles className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm font-medium">Nothing remembered yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Just start chatting anywhere in the app — it'll learn as you go, or add something yourself above.
            </p>
          </Card>
        )}

        {!loading && facts?.length > 0 && (
          <div className="space-y-6">
            {CATEGORIES.filter((c) => grouped[c]?.length).map((cat) => {
              const Icon = CATEGORY_META[cat].icon;
              return (
                <div key={cat} data-testid={`memory-category-${cat}`}>
                  <div className="flex items-center gap-2 mb-2.5">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <h2 className="text-sm font-medium">{CATEGORY_META[cat].label}</h2>
                    <Badge variant="outline" className="text-[10px]">{grouped[cat].length}</Badge>
                  </div>
                  <div className="space-y-2">
                    {grouped[cat].map((f) => (
                      <Card key={f.id} className="p-3.5 flex items-start justify-between gap-3" data-testid={`memory-fact-${f.id}`}>
                        {editId === f.id ? (
                          <div className="flex-1 space-y-2">
                            <Textarea
                              value={editContent} onChange={(e) => setEditContent(e.target.value)}
                              rows={2} autoFocus data-testid={`memory-fact-edit-input-${f.id}`}
                            />
                            <div className="flex gap-2">
                              <Button size="sm" onClick={submitEdit} disabled={savingEdit} data-testid={`memory-fact-edit-save-${f.id}`}>
                                {savingEdit ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save'}
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setEditId(null)} data-testid={`memory-fact-edit-cancel-${f.id}`}>Cancel</Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm flex-1" data-testid={`memory-fact-content-${f.id}`}>{f.content}</p>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => startEdit(f)}
                                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                                aria-label="Edit" data-testid={`memory-fact-edit-btn-${f.id}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => removeFact(f.id)}
                                className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                aria-label="Forget this" data-testid={`memory-fact-delete-btn-${f.id}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
    </>
  );

  if (embedded) return inner;
  return (
    <div className="min-h-screen bg-background text-foreground bm-hero-glow">
      <div className="max-w-2xl mx-auto px-5 py-8" data-testid="memory-page">
        {inner}
      </div>
    </div>
  );
}
