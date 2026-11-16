import { ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';

const STATUS = {
  pass: ['Pass', 'text-emerald-600 bg-emerald-500/10', ShieldCheck],
  warn: ['Warning', 'text-amber-600 bg-amber-500/10', ShieldAlert],
  fail: ['Fail', 'text-red-600 bg-red-500/10', ShieldX],
};

// Rule-of-thumb safety checks worked out in plain code on the server.
export function SafetyPanel({ safety, onSelectPart }) {
  const items = safety?.items || [];
  if (!items.length && !safety?.weight_bearing) return null;
  return (
    <div className="rounded-xl border border-border p-3 space-y-2" data-testid="workshop-safety-panel">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Safety checks</p>
      <ul className="space-y-1.5">
        {items.map((it) => {
          const [label, cls, Icon] = STATUS[it.status] || STATUS.warn;
          return (
            <li key={it.id}>
              <button type="button" onClick={() => it.parts[0] && onSelectPart(it.parts[0])} className="w-full text-left flex gap-2 rounded-md px-1.5 py-1 hover:bg-accent" data-testid={`workshop-safety-${it.id}`}>
                <span className={`shrink-0 h-fit flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${cls}`} data-testid={`workshop-safety-${it.id}-status`}><Icon className="h-3 w-3" />{label}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{it.title}</span>
                  <span className="block text-xs text-muted-foreground">{it.detail}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {safety?.weight_bearing && (
        <p className="text-xs rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-2" role="note" data-testid="workshop-safety-disclaimer">{safety.disclaimer}</p>
      )}
    </div>
  );
}
