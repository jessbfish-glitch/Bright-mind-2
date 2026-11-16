import { FASTENER_STYLE } from '@/components/workshop/workshopLayout';

// Hardware to install in one step: what, where (which pieces), size, pilot hole, spacing and how.
export function StepHardware({ fasteners, names }) {
  if (!fasteners.length) return null;
  return (
    <ul className="mt-2 space-y-1.5" data-testid="workshop-step-hardware">
      {fasteners.map((f) => (
        <li key={f.id} className="text-xs rounded-md bg-muted/60 px-2 py-1.5" data-testid={`workshop-step-hw-${f.id}`}>
          <span className="inline-block h-2 w-2 rounded-sm mr-1.5 align-middle" style={{ background: (FASTENER_STYLE[f.type] || FASTENER_STYLE.wood_screw)[0] }} />
          <span className="font-medium">{f.qty} × {f.name}</span>{f.size && <> · {f.size}</>}
          <span className="block text-muted-foreground">Joins {f.joins.map((j) => names[j] || j).join(' + ')}
            {f.pilot && <> · Pilot: {f.pilot}</>}{f.spacing && <> · Spacing: {f.spacing}</>}</span>
          {f.how && <span className="block">{f.how}</span>}
        </li>
      ))}
    </ul>
  );
}
