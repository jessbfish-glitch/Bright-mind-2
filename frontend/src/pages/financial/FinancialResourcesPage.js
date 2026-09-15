/**
 * FinancialResourcesPage — "The Directory". Curated, static resources for
 * the Financial Studio. No backend/LLM calls — matches the zero-cost
 * pattern used by Self Improvement's Resources page.
 */
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ExternalLink, Library } from 'lucide-react';
import { FINANCIAL_RESOURCES } from '@/lib/financial-data';

export default function FinancialResourcesPage() {
  const grouped = FINANCIAL_RESOURCES.reduce((acc, r) => {
    (acc[r.category] = acc[r.category] || []).push(r);
    return acc;
  }, {});

  return (
    <ThemedStudioShell slug="financial/resources" backTo="/studio/financial" backLabel="Financial Studio" testId="financial-resources">
      <Card className="mt-4" data-testid="financial-resources-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-xl">
            <Library className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
            Resources
          </CardTitle>
          <CardDescription>Free credit counseling, debt relief, and assistance programs — curated, not affiliate links.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">{category}</div>
              <div className="space-y-2">
                {items.map((r) => (
                  <a
                    key={r.name}
                    href={r.href}
                    target={r.href.startsWith('http') ? '_blank' : undefined}
                    rel={r.href.startsWith('http') ? 'noreferrer' : undefined}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-secondary transition-colors"
                    data-testid={`financial-resource-${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{r.name}</div>
                      <div className="text-xs text-muted-foreground">{r.focus}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{r.type}</span>
                      <ExternalLink className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </ThemedStudioShell>
  );
}
