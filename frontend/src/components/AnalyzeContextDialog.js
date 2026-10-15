import { useEffect, useState } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Plus, X, Users, HeartHandshake, Briefcase, Baby, GraduationCap, Building2, MoreHorizontal, BookmarkPlus, Bookmark, Trash2 } from 'lucide-react';
import { TemplatesAPI } from '@/lib/api';
import { toast } from 'sonner';

const RELATIONSHIP_PRESETS = [
  { value: 'romantic_partner', label: 'Romantic partner', icon: HeartHandshake },
  { value: 'spouse', label: 'Spouse / married', icon: HeartHandshake },
  { value: 'ex_partner', label: 'Ex-partner', icon: HeartHandshake },
  { value: 'parent_child', label: 'Parent ↔ child', icon: Baby },
  { value: 'siblings', label: 'Siblings / family', icon: Users },
  { value: 'close_friend', label: 'Close friend', icon: Users },
  { value: 'casual_friend', label: 'Casual friend / acquaintance', icon: Users },
  { value: 'coworker', label: 'Coworker / peer', icon: Briefcase },
  { value: 'manager_report', label: 'Manager ↔ direct report', icon: Building2 },
  { value: 'teacher_student', label: 'Teacher ↔ student', icon: GraduationCap },
  { value: 'roommate', label: 'Roommate', icon: Users },
  { value: 'neighbor', label: 'Neighbor', icon: Users },
  { value: 'stranger', label: 'Stranger / new acquaintance', icon: Users },
  { value: 'other', label: 'Other (describe)', icon: MoreHorizontal },
];

const RELATIONSHIP_LABELS = Object.fromEntries(RELATIONSHIP_PRESETS.map((r) => [r.value, r.label]));

const DEFAULT_PARTICIPANTS = () => ([
  { label: 'Person A', name: '', description: '' },
  { label: 'Person B', name: '', description: '' },
]);

export default function AnalyzeContextDialog({ open, onOpenChange, initial, onConfirm }) {
  const [participants, setParticipants] = useState(initial?.participants?.length ? initial.participants : DEFAULT_PARTICIPANTS());
  const [relationship, setRelationship] = useState(initial?.relationshipKey || 'romantic_partner');
  const [relationshipDetail, setRelationshipDetail] = useState(initial?.relationshipDetail || '');
  const [userRole, setUserRole] = useState(initial?.userRole || 'Person A');
  const [extraContext, setExtraContext] = useState(initial?.extraContext || '');
  const [feelings, setFeelings] = useState(initial?.feelings || '');
  const [heard, setHeard] = useState(initial?.heard || '');
  const [templates, setTemplates] = useState([]);
  const [saving, setSaving] = useState(false);
  const [showSaveRow, setShowSaveRow] = useState(false);
  const [tplName, setTplName] = useState('');

  // Load templates whenever dialog opens
  useEffect(() => {
    if (!open) return;
    TemplatesAPI.list().then(({ data }) => setTemplates(data || [])).catch(() => {});
  }, [open]);

  const applyTemplate = (tplId) => {
    const t = templates.find((x) => x.id === tplId);
    if (!t) return;
    if (t.participants?.length) setParticipants(t.participants);
    if (t.relationship_key) setRelationship(t.relationship_key);
    if (t.relationship_detail != null) setRelationshipDetail(t.relationship_detail);
    if (t.user_role) setUserRole(t.user_role);
    if (t.extra_context != null) setExtraContext(t.extra_context);
    toast.success(`Applied template "${t.name}"`);
  };

  const saveAsTemplate = async () => {
    if (!tplName.trim()) { toast.error('Give the template a name'); return; }
    setSaving(true);
    try {
      const relationshipText =
        relationship === 'other'
          ? relationshipDetail
          : (RELATIONSHIP_LABELS[relationship] + (relationshipDetail ? ` — ${relationshipDetail}` : ''));
      const { data } = await TemplatesAPI.create({
        name: tplName.trim(),
        participants,
        relationship_key: relationship,
        relationship_detail: relationshipDetail,
        relationship: relationshipText,
        user_role: userRole,
        extra_context: extraContext.trim(),
      });
      setTemplates((prev) => [data, ...prev]);
      setTplName('');
      setShowSaveRow(false);
      toast.success('Template saved');
    } catch {
      toast.error('Could not save template');
    } finally { setSaving(false); }
  };

  const deleteTemplate = async (id) => {
    try {
      await TemplatesAPI.remove(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      toast.success('Template deleted');
    } catch { toast.error('Could not delete template'); }
  };

  const addParticipant = () => {
    if (participants.length >= 6) return;
    const nextLabel = `Person ${String.fromCharCode(65 + participants.length)}`; // A,B,C,...
    setParticipants([...participants, { label: nextLabel, name: '', description: '' }]);
  };
  const removeParticipant = (i) => {
    if (participants.length <= 2) return;
    setParticipants(participants.filter((_, idx) => idx !== i));
  };
  const updateP = (i, key, val) => {
    setParticipants(participants.map((p, idx) => idx === i ? { ...p, [key]: val } : p));
  };

  const confirm = () => {
    const labelToUserRole = participants.find((p) => p.label === userRole) ? userRole : participants[0]?.label;
    const relationshipText =
      relationship === 'other'
        ? relationshipDetail
        : (RELATIONSHIP_LABELS[relationship] + (relationshipDetail ? ` — ${relationshipDetail}` : ''));
    onConfirm({
      participants,
      relationshipKey: relationship,
      relationshipDetail,
      relationship: relationshipText,
      userRole: labelToUserRole,
      extraContext: extraContext.trim(),
      feelings: feelings.trim(),
      heard: heard.trim(),
    });
    onOpenChange(false);
  };

  const skip = () => {
    onConfirm(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bm-scroll" data-testid="analyze-context-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Set the scene</DialogTitle>
          <DialogDescription>
            Tell me who&apos;s who and how they relate. The more context you give, the more specific the analysis will be.
            All fields are optional — skip to use generic labels.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Templates */}
          {(templates.length > 0 || showSaveRow) && (
            <div className="rounded-xl border border-border bg-card p-3 space-y-2" data-testid="analyze-templates-section">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Bookmark className="h-3.5 w-3.5" /> Templates
                </div>
                {templates.length > 0 && (
                  <span className="text-[10px] text-muted-foreground">{templates.length} saved</span>
                )}
              </div>
              {templates.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {templates.map((t) => (
                    <span key={t.id} className="inline-flex items-center gap-1 rounded-full border border-border bg-background pl-2 pr-1 py-0.5 text-[12px]" data-testid={`template-chip-${t.id}`}>
                      <button onClick={() => applyTemplate(t.id)} className="hover:text-primary" data-testid={`template-apply-${t.id}`}>
                        {t.name}
                      </button>
                      <button
                        onClick={() => deleteTemplate(t.id)}
                        className="opacity-60 hover:opacity-100 rounded-full"
                        aria-label={`Delete template ${t.name}`}
                        data-testid={`template-delete-${t.id}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {showSaveRow && (
                <div className="flex items-center gap-2">
                  <Input
                    autoFocus
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="Template name (e.g. Mom, Coworker Pat)"
                    className="h-9 text-sm flex-1"
                    onKeyDown={(e) => { if (e.key === 'Enter') saveAsTemplate(); if (e.key === 'Escape') setShowSaveRow(false); }}
                    data-testid="template-name-input"
                  />
                  <Button size="sm" onClick={saveAsTemplate} disabled={saving} className="rounded-lg" data-testid="template-save-confirm">
                    Save
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Participants */}
          <div>
            <Label className="text-sm font-medium">Participants</Label>
            <div className="space-y-2 mt-2">
              {participants.map((p, i) => (
                <div key={p.id || `participant-${i}`} className="rounded-xl border border-border bg-card p-3 space-y-2" data-testid={`analyze-participant-${i}`}>
                  <div className="flex items-center gap-2">
                    <Input
                      value={p.label}
                      onChange={(e) => updateP(i, 'label', e.target.value)}
                      placeholder="Label (e.g. Person A, Mom, Boss)"
                      className="h-9 text-sm flex-1"
                      data-testid={`analyze-participant-label-${i}`}
                    />
                    {participants.length > 2 && (
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8"
                        onClick={() => removeParticipant(i)}
                        aria-label="Remove participant"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Input
                      value={p.name}
                      onChange={(e) => updateP(i, 'name', e.target.value)}
                      placeholder="Name (optional)"
                      className="h-9 text-sm"
                      data-testid={`analyze-participant-name-${i}`}
                    />
                    <Input
                      value={p.description}
                      onChange={(e) => updateP(i, 'description', e.target.value)}
                      placeholder="Who they are (e.g. my sister, my boss)"
                      className="h-9 text-sm"
                      data-testid={`analyze-participant-desc-${i}`}
                    />
                  </div>
                </div>
              ))}
            </div>
            {participants.length < 6 && (
              <Button
                variant="ghost" size="sm" className="mt-2 gap-1.5"
                onClick={addParticipant}
                data-testid="analyze-add-participant-button"
              >
                <Plus className="h-3.5 w-3.5" /> Add participant
              </Button>
            )}
          </div>

          {/* Relationship */}
          <div>
            <Label htmlFor="relationship" className="text-sm font-medium">How are they related?</Label>
            <Select value={relationship} onValueChange={setRelationship}>
              <SelectTrigger className="mt-2 h-10 rounded-xl" data-testid="analyze-relationship-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RELATIONSHIP_PRESETS.map((r) => {
                  const Icon = r.icon;
                  return (
                    <SelectItem key={r.value} value={r.value} data-testid={`analyze-relationship-${r.value}`}>
                      <span className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5" /> {r.label}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <Input
              value={relationshipDetail}
              onChange={(e) => setRelationshipDetail(e.target.value)}
              placeholder={relationship === 'other'
                ? 'Describe the relationship'
                : 'Add detail (e.g. "together 2 years, living together")'}
              className="mt-2 h-10 rounded-xl text-sm"
              data-testid="analyze-relationship-detail"
            />
          </div>

          {/* User role */}
          <div>
            <Label className="text-sm font-medium">Which one is you?</Label>
            <Select value={userRole} onValueChange={setUserRole}>
              <SelectTrigger className="mt-2 h-10 rounded-xl" data-testid="analyze-user-role-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {participants.map((p, i) => (
                  <SelectItem key={p.id || p.label || `p-${i}`} value={p.label || `Person ${String.fromCharCode(65 + i)}`}>
                    {p.label || `Person ${String.fromCharCode(65 + i)}`}
                    {p.name ? ` (${p.name})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-xs text-muted-foreground mt-1">
              The suggested responses will be written in your voice.
            </div>
          </div>

          {/* Extra context */}
          <div>
            <Label htmlFor="extra" className="text-sm font-medium">Anything else helpful? (optional)</Label>
            <Textarea
              id="extra"
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
              placeholder="e.g. We've had this kind of fight 3 times this month. He's been under work stress. I'm trying to decide whether to stay."
              rows={3}
              className="mt-2 rounded-xl text-sm"
              data-testid="analyze-extra-context"
            />
          </div>

          {/* How it felt / what you heard — your own account, analyzed alongside the transcript */}
          <div>
            <Label htmlFor="feelings" className="text-sm font-medium">How did this make you feel? (optional)</Label>
            <Textarea
              id="feelings"
              value={feelings}
              onChange={(e) => setFeelings(e.target.value)}
              placeholder="e.g. Dismissed and a little hurt — like my side didn't matter."
              rows={2}
              className="mt-2 rounded-xl text-sm"
              data-testid="analyze-feelings"
            />
          </div>
          <div>
            <Label htmlFor="heard" className="text-sm font-medium">What did you hear / take away from it? (optional)</Label>
            <Textarea
              id="heard"
              value={heard}
              onChange={(e) => setHeard(e.target.value)}
              placeholder="e.g. That they think I'm overreacting and don't want to talk about it again."
              rows={2}
              className="mt-2 rounded-xl text-sm"
              data-testid="analyze-heard"
            />
            <p className="text-xs text-muted-foreground mt-1">We'll validate your feelings first, then gently compare this with what the text actually shows.</p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2 mt-2 flex-wrap sm:flex-nowrap">
          <Button
            variant="outline"
            onClick={() => setShowSaveRow((v) => !v)}
            className="gap-1.5 rounded-xl mr-auto"
            data-testid="template-save-toggle"
          >
            <BookmarkPlus className="h-4 w-4" /> Save as template
          </Button>
          <Button variant="ghost" onClick={skip} data-testid="analyze-context-skip">
            Skip
          </Button>
          <Button onClick={confirm} className="rounded-xl" data-testid="analyze-context-confirm">
            Use this context
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
