/**
 * WorkshopBench — interactive 3D workbench for a generated build.
 * Pieces start laid flat on the bench; drag them onto their glowing ghost
 * outline to snap them in, rotate the selected piece, toggle measurements,
 * flip to the assembled view, or follow the step-by-step guide.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
// R3F file: excluded from visual-edit metadata in craco.config.js.
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { toast } from 'sonner';
import { Boxes, Hammer, ListOrdered, Ruler, RotateCw, RefreshCcw, ChevronLeft, ChevronRight, CheckCircle2, Wrench, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkshopAPI, runWorkshopJob } from '@/lib/api';
import { friendlyError } from '@/lib/friendlyError';
import { useMood } from '@/contexts/MoodContext';
import { computeScene, formatSize, partNames } from '@/components/workshop/workshopLayout';
import { WorkshopPart, Ghost } from '@/components/workshop/WorkshopPart';
import { HardwareLayer } from '@/components/workshop/HardwareLayer';
import { ChecksPanel } from '@/components/workshop/ChecksPanel';
import { SafetyPanel } from '@/components/workshop/SafetyPanel';
import { CutListPanel } from '@/components/workshop/CutListPanel';
import { PieceActions } from '@/components/workshop/PieceActions';
import { StepHardware } from '@/components/workshop/StepHardware';
import { PreviewBar } from '@/components/workshop/PreviewBar';
import { orientationMatches, supportsBelow } from '@/components/workshop/snapRules';

const WOODS = ['pine', 'oak', 'walnut', 'maple', 'cherry', 'cedar', 'birch', 'plywood', 'metal'];

const ID_QUAT = new THREE.Quaternion();
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

function halfHeight(dims, quat) {
  return 0.5 * dims.reduce((h, d, i) => h + Math.abs(Object.values(AXES)[i].clone().applyQuaternion(quat).y) * d, 0);
}

export default function WorkshopBench({ build: saved, onBuildChange, readOnly = false, lumberSizes = [] }) {
  const { reducedMotion } = useMood();
  const [preview, setPreview] = useState(null);
  const build = preview?.build || saved;
  const scene = useMemo(() => computeScene(build), [build]);
  const savedScene = useMemo(() => computeScene(saved), [saved]);
  const below = useMemo(() => supportsBelow(scene, build.units), [scene, build.units]);
  const names = useMemo(() => partNames(saved), [saved]);
  const [focusProblem, setFocusProblem] = useState(null);
  const problemIds = useMemo(() => {
    const list = build.checks?.problems || [];
    const pick = focusProblem != null && list[focusProblem] ? [list[focusProblem]] : list;
    return new Set(pick.flatMap((p) => p.parts));
  }, [build, focusProblem]);
  const steps = build.steps || [];
  const [showHw, setShowHw] = useState(true);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [mode, setMode] = useState(readOnly ? 'assembled' : 'build');
  const [stepIdx, setStepIdx] = useState(0);
  const [placed, setPlaced] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [showDims, setShowDims] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState('');
  const dragId = useRef(null);
  const targets = useRef({});
  const userPose = useRef({});
  const buildIdRef = useRef(null);

  useEffect(() => {
    const sameBuild = buildIdRef.current === build.id;
    buildIdRef.current = build.id;
    const prev = userPose.current;
    userPose.current = {};
    scene.parts.forEach((p) => {
      userPose.current[p.id] = sameBuild && prev[p.id]
        ? { pos: prev[p.id].pos.clone().setY(p.benchHeight / 2), quat: prev[p.id].quat.clone() }
        : { pos: new THREE.Vector3(...p.benchPos), quat: p.benchQuat.clone() };
    });
    if (!sameBuild) { setPlaced({}); setSelectedId(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  const selectedPart = build.parts.find((p) => p.id === selectedId);
  useEffect(() => {
    setEdit(selectedPart ? { size: selectedPart.size.map(String), material: selectedPart.material } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, build]);

  const applyEdit = async (kind) => {
    if (!selectedPart || !edit || !build.id) return;
    const payload = kind === 'material'
      ? { material: edit.material }
      : { size: edit.size.map((v) => parseFloat(v)) };
    if (payload.size && payload.size.some((v) => !(v > 0))) { toast.error('Please enter three sizes greater than zero.'); return; }
    setSaving(kind === 'material' ? 'material' : 'Refitting\u2026');
    try {
      const data = await runWorkshopJob(WorkshopAPI.updatePart(build.id, selectedPart.id, payload), setSaving);
      onBuildChange?.(data);
      const left = data.checks?.problems?.length || 0;
      toast.success(kind === 'material' ? 'Wood updated.' : `Resized and refitted.${left ? ` ${left} problem${left === 1 ? '' : 's'} left — see Checks.` : ' Geometry checks pass.'}`);
    } catch (e) {
      toast.error(friendlyError(e, e.message || "I couldn't update that piece. Please try again."));
    } finally {
      setSaving('');
    }
  };

  const startPreview = async (payload, label) => {
    setPreviewBusy(true);
    try {
      const { data } = await WorkshopAPI.preview(saved.id, { ...payload, part_id: selectedId });
      const gone = savedScene.parts.filter((p) => data.removed.includes(p.id));
      setPreview({ ...data, payload: { ...payload, part_id: selectedId }, label, gone, prevMode: mode });
      setMode('assembled');
      if (data.removed.length) setSelectedId(null);
    } catch (e) {
      toast.error(friendlyError(e, "I couldn't work out that change."));
    } finally { setPreviewBusy(false); }
  };

  const applyPreview = async () => {
    setPreviewBusy(true);
    try {
      const { data } = await WorkshopAPI.apply(saved.id, preview.payload);
      setMode(preview.prevMode);
      setPreview(null);
      onBuildChange?.(data);
      toast.success('Change applied and checked.');
    } catch (e) {
      toast.error(friendlyError(e, "I couldn't apply that change."));
    } finally { setPreviewBusy(false); }
  };

  const undoPreview = () => { setMode(preview.prevMode); setPreview(null); };

  const assembled = (p) => ({ pos: new THREE.Vector3(...p.assembledPos), quat: ID_QUAT.clone() });
  const onBench = (p) => ({ pos: userPose.current[p.id].pos.clone(), quat: userPose.current[p.id].quat.clone() });

  useEffect(() => {
    const curStep = steps[stepIdx]?.n;
    scene.parts.forEach((p) => {
      let t;
      if (mode === 'assembled') t = assembled(p);
      else if (mode === 'guide') t = p.step <= curStep ? assembled(p) : onBench(p);
      else t = placed[p.id] ? assembled(p) : onBench(p);
      targets.current[p.id] = t;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, stepIdx, placed, scene]);

  const total = scene.parts.length;
  const placedCount = Object.keys(placed).length;

  const grab = (id) => {
    if (mode !== 'build') setMode('build');
    dragId.current = id;
    setDragging(true);
    if (placed[id]) setPlaced((s) => { const n = { ...s }; delete n[id]; return n; });
  };

  const moveDrag = (pt) => {
    const id = dragId.current;
    if (!id) return;
    const p = scene.parts.find((x) => x.id === id);
    const up = userPose.current[id];
    up.pos.set(pt.x, halfHeight(p.dims, up.quat) + 0.35, pt.z);
    targets.current[id] = { pos: up.pos.clone(), quat: up.quat.clone(), fast: true };
  };

  const drop = () => {
    const id = dragId.current;
    dragId.current = null;
    setDragging(false);
    if (!id) return;
    const p = scene.parts.find((x) => x.id === id);
    const up = userPose.current[id];
    const dist = Math.hypot(up.pos.x - p.assembledPos[0], up.pos.z - p.assembledPos[2]);
    const near = dist < Math.max(0.5, p.footprint * 0.35);
    const turned = near && orientationMatches(p, up.quat);
    const holders = below[id] || [];
    const held = !holders.length || holders.some((q) => placed[q]);
    if (near && !turned) toast.message(`Turn ${p.name} first — in this spot it stands ${formatSize([p.size[1]], build.units)} tall. Use Rotate.`);
    else if (near && !held) toast.message(`Place what holds ${p.name} up first: ${holders.map((q) => names[q]).join(', ')}.`);
    if (turned && held) {
      navigator.vibrate?.(20);
      setPlaced((s) => {
        const n = { ...s, [id]: true };
        if (Object.keys(n).length === total) toast.success('You built it! Every piece is in place.');
        return n;
      });
    } else {
      up.pos.y = halfHeight(p.dims, up.quat);
      targets.current[id] = { pos: up.pos.clone(), quat: up.quat.clone() };
    }
  };

  useEffect(() => {
    if (!dragging) return undefined;
    window.addEventListener('pointerup', drop);
    return () => window.removeEventListener('pointerup', drop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging]);

  const rotateSelected = (axis) => {
    const p = scene.parts.find((x) => x.id === selectedId);
    if (!p) return;
    if (mode !== 'build') setMode('build');
    const up = userPose.current[p.id];
    if (placed[p.id]) {
      setPlaced((s) => { const n = { ...s }; delete n[p.id]; return n; });
      up.pos.set(...p.benchPos);
    }
    up.quat.premultiply(new THREE.Quaternion().setFromAxisAngle(AXES[axis], Math.PI / 2));
    up.pos.y = halfHeight(p.dims, up.quat);
    targets.current[p.id] = { pos: up.pos.clone(), quat: up.quat.clone() };
  };

  const resetAll = () => {
    scene.parts.forEach((p) => { userPose.current[p.id] = { pos: new THREE.Vector3(...p.benchPos), quat: p.benchQuat.clone() }; });
    setPlaced({});
    setMode('build');
  };

  const selected = scene.parts.find((p) => p.id === selectedId);
  const curStep = steps[stepIdx];
  const [cx, cy, cz] = scene.center;
  const fasteners = build.fasteners || [];
  const visibleHw = !showHw ? [] : fasteners.filter((f) => {
    if (mode === 'assembled') return true;
    if (mode === 'guide') return f.step <= curStep?.n;
    return f.joins.every((j) => j === 'wall' || placed[j]);
  });
  const changed = new Set(preview?.changed || []);
  const toneOf = (id) => (changed.has(id) ? 'changed' : problemIds.has(id) ? 'problem' : null);

  return (
    <div className="space-y-3" data-testid="workshop-bench">
      <div className="flex flex-wrap items-center gap-2">
        {[['build', 'Build', Hammer], ['assembled', 'Assembled', Boxes], ['guide', 'Step guide', ListOrdered]].map(([k, label, Icon]) => (
          <Button key={k} size="sm" variant={mode === k ? 'default' : 'outline'} onClick={() => setMode(k)} className="gap-1.5 rounded-full" data-testid={`workshop-mode-${k}`}>
            <Icon className="h-3.5 w-3.5" /> {label}
          </Button>
        ))}
        <Button size="sm" variant={showDims ? 'default' : 'outline'} onClick={() => setShowDims((v) => !v)} className="gap-1.5 rounded-full" aria-pressed={showDims} data-testid="workshop-toggle-measurements">
          <Ruler className="h-3.5 w-3.5" /> Measurements
        </Button>
        {fasteners.length > 0 && (
          <Button size="sm" variant={showHw ? 'default' : 'outline'} onClick={() => setShowHw((v) => !v)} className="gap-1.5 rounded-full" aria-pressed={showHw} data-testid="workshop-toggle-hardware">
            <Wrench className="h-3.5 w-3.5" /> Show hardware
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={resetAll} className="gap-1.5 rounded-full" data-testid="workshop-reset">
          <RefreshCcw className="h-3.5 w-3.5" /> Reset
        </Button>
        <span className="w-full sm:w-auto sm:ml-auto text-xs text-muted-foreground flex items-center gap-1" data-testid="workshop-progress">
          <CheckCircle2 className="h-3.5 w-3.5" /> {placedCount} / {total} pieces placed
        </span>
      </div>

      <div className="relative h-[58vh] min-h-[360px] w-full rounded-2xl overflow-hidden border border-border bg-[#14110f]" style={{ touchAction: 'none' }} data-testid="workshop-canvas">
        <Canvas camera={{ position: [cx, cy + 4.5, cz + 6.5], fov: 45 }} dpr={[1, 1.5]}>
          <hemisphereLight args={['#fff6e8', '#2a2018', 0.9]} />
          <directionalLight position={[5, 9, 6]} intensity={1.1} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, cz]} onPointerDown={() => setSelectedId(null)}>
            <planeGeometry args={[60, 60]} />
            <meshStandardMaterial color="#2b2420" roughness={1} />
          </mesh>
          <gridHelper args={[40, 80, '#4a3f36', '#362e28']} position={[0, 0.001, cz]} />
          {mode === 'build' && scene.parts.filter((p) => !placed[p.id]).map((p) => <Ghost key={`g-${p.id}`} part={p} />)}
          {preview?.gone.map((p) => <Ghost key={`gone-${p.id}`} part={p} removed />)}
          <HardwareLayer fasteners={visibleHw} toScene={scene.toScene} S={scene.S} units={build.units} glowStep={mode === 'guide' ? curStep?.n : null} />
          {scene.parts.map((p) => (
            <WorkshopPart
              key={p.id}
              part={p}
              targets={targets}
              units={build.units}
              reducedMotion={reducedMotion}
              selected={p.id === selectedId}
              tone={toneOf(p.id)}
              highlight={mode === 'guide' && p.step === curStep?.n}
              showLabel={showDims || p.id === selectedId}
              onSelect={setSelectedId}
              onGrab={grab}
            />
          ))}
          {dragging && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} onPointerMove={(e) => moveDrag(e.point)} onPointerUp={drop}>
              <planeGeometry args={[200, 200]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          )}
          <OrbitControls makeDefault enabled={!dragging} target={[cx, cy * 0.5, cz * 0.5]} maxPolarAngle={Math.PI / 2.05} minDistance={3} maxDistance={30} />
        </Canvas>
        <p className="absolute left-3 bottom-2 text-[11px] text-white/60 pointer-events-none">
          <span className="hidden sm:inline">Drag a piece onto its glowing outline to snap it in · drag empty space to look around · pinch or scroll to zoom</span>
          <span className="sm:hidden">Drag pieces onto outlines · swipe to look · pinch to zoom</span>
        </p>
      </div>

      {preview && <PreviewBar preview={preview} before={saved} busy={previewBusy} onApply={applyPreview} onUndo={undoPreview} />}

      {selected && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border px-3 py-2" data-testid="workshop-selected-panel">
          <span className="text-sm font-medium">{selected.name}</span>
          <span className="text-xs text-muted-foreground">{formatSize(selected.size, build.units)}</span>
          <div className="ml-auto flex gap-1">
            {['x', 'y', 'z'].map((a) => (
              <Button key={a} size="sm" variant="outline" onClick={() => rotateSelected(a)} className="gap-1 rounded-full" aria-label={`Rotate ${selected.name} around ${a.toUpperCase()}`} data-testid={`workshop-rotate-${a}`}>
                <RotateCw className="h-3.5 w-3.5" /> {a.toUpperCase()}
              </Button>
            ))}
          </div>
          {!readOnly && build.id && !preview && (
            <div className="w-full"><PieceActions key={selected.id} part={selected} units={build.units} lumberSizes={lumberSizes} busy={previewBusy || !!saving} onPreview={startPreview} /></div>
          )}
        </div>
      )}

      {!readOnly && !preview && selected && edit && build.id && (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border px-3 py-2" data-testid="workshop-edit-panel">
          <div className="flex items-end gap-1.5">
            {['W', 'H', 'D'].map((lbl, k) => (
              <label key={lbl} className="flex flex-col text-[10px] text-muted-foreground">
                {lbl} ({build.units})
                <input
                  type="number" min="0.05" step="0.25" inputMode="decimal"
                  value={edit.size[k]}
                  onChange={(e) => setEdit((s) => ({ ...s, size: s.size.map((v, j) => (j === k ? e.target.value : v)) }))}
                  className="w-16 h-8 rounded-md border border-border bg-background px-1.5 text-sm text-foreground"
                  aria-label={`${selected.name} ${lbl === 'W' ? 'width' : lbl === 'H' ? 'height' : 'depth'} in ${build.units}`}
                  data-testid={`workshop-edit-size-${k}`}
                />
              </label>
            ))}
            <Button size="sm" onClick={() => applyEdit('size')} disabled={!!saving} className="h-8 rounded-full" data-testid="workshop-apply-size">
              {saving && saving !== 'material' ? <><Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />{saving}</> : 'Resize & refit'}
            </Button>
          </div>
          <div className="flex items-end gap-1.5 ml-auto">
            <label className="flex flex-col text-[10px] text-muted-foreground">
              Wood
              <select
                value={WOODS.includes(edit.material?.toLowerCase()) ? edit.material.toLowerCase() : ''}
                onChange={(e) => setEdit((s) => ({ ...s, material: e.target.value }))}
                className="h-8 rounded-md border border-border bg-background px-1.5 text-sm text-foreground"
                aria-label={`${selected.name} wood type`}
                data-testid="workshop-edit-material"
              >
                <option value="" disabled>{edit.material || 'Choose'}</option>
                {WOODS.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </label>
            <Button size="sm" variant="outline" onClick={() => applyEdit('material')} disabled={!!saving || !edit.material} className="h-8 rounded-full" data-testid="workshop-apply-material">
              {saving === 'material' ? 'Saving\u2026' : 'Change wood'}
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-xl border border-border p-3" data-testid="workshop-guide-panel">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Step {stepIdx + 1} of {steps.length}</p>
            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="h-7 w-7 rounded-full" disabled={stepIdx === 0} onClick={() => { setMode('guide'); setStepIdx((i) => i - 1); }} aria-label="Previous step" data-testid="workshop-step-prev"><ChevronLeft className="h-4 w-4" /></Button>
              <Button size="icon" variant="outline" className="h-7 w-7 rounded-full" disabled={stepIdx >= steps.length - 1} onClick={() => { setMode('guide'); setStepIdx((i) => i + 1); }} aria-label="Next step" data-testid="workshop-step-next"><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
          <p className="font-medium text-sm" data-testid="workshop-step-title">{curStep?.title}</p>
          <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{curStep?.text}</p>
          <p className="text-xs mt-2 text-muted-foreground">
            Pieces: {scene.parts.filter((p) => p.step === curStep?.n).map((p) => p.name).join(', ') || 'none'}
          </p>
          <StepHardware fasteners={fasteners.filter((f) => f.step === curStep?.n)} names={names} />
        </div>
        <div className="rounded-xl border border-border p-3" data-testid="workshop-parts-panel">
          <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5">Parts ({total})</p>
          <ul className="max-h-40 overflow-y-auto space-y-0.5 text-sm">
            {scene.parts.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setSelectedId(p.id)} className={`w-full flex items-center gap-2 rounded-md px-1.5 py-0.5 text-left hover:bg-accent ${p.id === selectedId ? 'bg-accent' : ''}`} data-testid={`workshop-part-item-${p.id}`}>
                  <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: p.color }} />
                  <span className="truncate">{p.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground whitespace-nowrap">{formatSize(p.size, build.units)}</span>
                  {placed[p.id] && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-label="placed" />}
                </button>
              </li>
            ))}
          </ul>
          {build.hardware?.length > 0 && (
            <details className="text-xs text-muted-foreground mt-2" data-testid="workshop-hardware">
              <summary className="cursor-pointer select-none">Hardware ({build.hardware.reduce((n, h) => n + h.qty, 0)} items)</summary>
              <ul className="mt-1 space-y-0.5 pl-4 list-disc">
                {build.hardware.map((h) => <li key={h.name}>{h.qty} × {h.name}</li>)}
              </ul>
            </details>
          )}
        </div>
      </div>

      {build.checks && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="space-y-3">
            <ChecksPanel build={build} onBuildChange={onBuildChange} onSelectPart={setSelectedId} focused={focusProblem} onFocusProblem={setFocusProblem} readOnly={readOnly} locked={!!preview} />
            {!readOnly && <CutListPanel plan={build.cut_plan} onSelectPart={setSelectedId} />}
          </div>
          <SafetyPanel safety={build.safety} onSelectPart={setSelectedId} />
        </div>
      )}
    </div>
  );
}
