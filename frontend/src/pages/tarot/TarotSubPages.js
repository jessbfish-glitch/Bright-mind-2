/**
 * Each themed sub-page wraps the existing tab content in ThemedStudioShell.
 * The tab components were already standalone — we just feed them the data
 * they need.
 */
import { useEffect, useState } from 'react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { TarotAPI } from '@/lib/api';
import LearnTab from '@/pages/tarot/LearnTab';
import PullTab from '@/pages/tarot/PullTab';
import InterpretTab from '@/pages/tarot/InterpretTab';
import StarChartTab from '@/pages/tarot/StarChartTab';
import SpiritQuizTab from '@/pages/tarot/SpiritQuizTab';
import CustomBoardTab from '@/pages/tarot/CustomBoardTab';
import { useAuth } from '@/contexts/AuthContext';

// Shared curriculum fetcher (Learn/Pull/Interpret all need the deck data).
function useLearnData() {
  const [learn, setLearn] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    TarotAPI.learn()
      .then(({ data }) => { if (alive) setLearn(data); })
      .catch(() => { /* parent component shows skeleton if data is null */ })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { learn, loading };
}

export function TarotLearnPage() {
  const { learn, loading } = useLearnData();
  return (
    <ThemedStudioShell slug="tarot/learn" backTo="/studio/tarot" backLabel="Tarot Studio">
      <LearnTab learn={learn} loading={loading} />
    </ThemedStudioShell>
  );
}

export function TarotPullPage() {
  const { learn, loading } = useLearnData();
  const { user } = useAuth();
  return (
    <ThemedStudioShell slug="tarot/pull" backTo="/studio/tarot" backLabel="Tarot Studio">
      <PullTab learn={learn} loading={loading} voice="mystical" userId={user?.id} />
    </ThemedStudioShell>
  );
}

export function TarotInterpretPage() {
  const { learn, loading } = useLearnData();
  const { user } = useAuth();
  return (
    <ThemedStudioShell slug="tarot/interpret" backTo="/studio/tarot" backLabel="Tarot Studio">
      <InterpretTab learn={learn} loading={loading} voice="mystical" userId={user?.id} />
    </ThemedStudioShell>
  );
}

export function StarChartPage() {
  return (
    <ThemedStudioShell slug="tarot/chart" backTo="/studio/tarot" backLabel="Tarot Studio">
      <StarChartTab />
    </ThemedStudioShell>
  );
}

export function SpiritQuizPage() {
  return (
    <ThemedStudioShell slug="tarot/quiz" backTo="/studio/tarot" backLabel="Tarot Studio">
      <SpiritQuizTab />
    </ThemedStudioShell>
  );
}

export function CustomBoardPage() {
  const { learn, loading } = useLearnData();
  const { user } = useAuth();
  return (
    <ThemedStudioShell slug="tarot/custom" backTo="/studio/tarot" backLabel="Tarot Studio" testId="tarot-custom-board-page">
      <CustomBoardTab learn={learn} loading={loading} voice="mystical" userId={user?.id} />
    </ThemedStudioShell>
  );
}
