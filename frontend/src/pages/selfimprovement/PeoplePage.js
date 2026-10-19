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

const THEME_SLUG = 'selfimprovement/people';

export default function PeoplePage() {
  const theme = getTheme(THEME_SLUG);
  return (
    <ThemedStudioShell
      slug={THEME_SLUG}
      backTo="/studio/selfimprovement"
      backLabel="Self Improvement"
      testId="selfimprovement-people-page"
    >
      <ContactsPanel theme={theme} />
    </ThemedStudioShell>
  );
}
