import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { PublicFooter } from '@/components/PublicFooter';

function LegalShell({ title, children, testId }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 max-w-3xl w-full mx-auto px-6 py-14" data-testid={testId}>
        <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground">&larr; Back</Link>
        <Card className="p-8 mt-4">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-destructive/10 text-destructive text-[11px] font-semibold uppercase tracking-wider mb-4" data-testid="legal-draft-badge">
            Draft — not final legal copy
          </div>
          <h1 className="font-display text-3xl font-semibold mb-4">{title}</h1>
          <div className="prose prose-sm max-w-none text-muted-foreground space-y-3 leading-relaxed">
            {children}
          </div>
        </Card>
      </div>
      <PublicFooter />
    </div>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" testId="privacy-page">
      <p>This is placeholder text standing in for a real privacy policy. It has not been written or reviewed by a lawyer and must be replaced before this app is used by real customers.</p>
      <p>In the final version, this page should explain: what data BrightMind collects (account info, conversations, uploaded images/documents), how it's stored, how it's used to power AI features, whether any of it is shared with AI providers to generate responses, how long it's kept, and how a user can export or delete it.</p>
      <p>Until that real policy is written, treat this page as a DRAFT placeholder only.</p>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell title="Terms of Service" testId="terms-page">
      <p>This is placeholder text standing in for real Terms of Service. It has not been written or reviewed by a lawyer and must be replaced before this app is used by real customers.</p>
      <p>In the final version, this page should cover: the 3-day free trial and $10/month subscription terms, cancellation, acceptable use, account termination, limitation of liability, and dispute resolution.</p>
      <p>Until that real document is written, treat this page as a DRAFT placeholder only.</p>
    </LegalShell>
  );
}
