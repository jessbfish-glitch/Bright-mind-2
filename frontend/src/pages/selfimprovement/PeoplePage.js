/**
 * PeoplePage — Self Improvement's "People" room: a private memory of the
 * people you talk/write about anywhere in the app, each with linked
 * conversations and an on-demand AI relationship breakdown. Lives
 * alongside "Getting to Know You" so all your relationship tools are in
 * one place. (Moved here from Analysis Studio — same underlying data,
 * just one home for it now.)
 */
import ThemedStudioShell from '@/components/ThemedStudioShell';
import ContactsPanel from '@/components/ContactsPanel';
import { getTheme } from '@/lib/studio-themes';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Users2 } from 'lucide-react';

const THEME_SLUG = 'selfimprovement/people';

export default function PeoplePage() {
  const theme = getTheme(THEME_SLUG);
  const nav = useNavigate();
  return (
    <ThemedStudioShell
      slug={THEME_SLUG}
      backTo="/"
      backLabel="Studios"
      testId="selfimprovement-people-page"
      subnav={(
        <Button
          variant="outline" size="sm"
          className="h-7 rounded-full px-3 text-[11px] uppercase tracking-[0.18em] gap-1.5"
          onClick={() => nav('/people/gtky')}
          data-testid="people-switch-to-gtky"
        >
          <Users2 className="h-3.5 w-3.5" /> Getting to Know You
        </Button>
      )}
    >
      <ContactsPanel theme={theme} />
    </ThemedStudioShell>
  );
}
