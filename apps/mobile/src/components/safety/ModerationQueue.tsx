import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';

import type { BackendMode } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { SurfaceCard } from '@/src/components/profile/ProfilePrimitives';
import type { ModerationRepository, ReviewDecision, ReviewReport } from '@/src/moderation/repository';

type Props = { mode: BackendMode; repository: ModerationRepository | null; onBack: () => void };
export function ModerationQueue({ repository, onBack }: Props) {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<ReviewReport[]>([]);
  const [mayHaveMore, setMayHaveMore] = useState(false);
  const [inspection, setInspection] = useState<{ id: string; body: string | null } | null>(null);
  const [pending, setPending] = useState<{ id: string; decision: ReviewDecision } | null>(null);
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const load = useCallback(async () => {
    const current = ++generation.current;
    setAuthorized(false); setReports([]); setMayHaveMore(false); setInspection(null); setPending(null); setBusy(false); setLoading(true); setError(null);
    try {
      if (!repository || !await repository.amIModerator()) return;
      const result = await repository.listReports();
      if (generation.current === current) { setReports(result); setMayHaveMore(result.length === 50); setAuthorized(true); }
    } catch {
      if (generation.current === current) setError('The moderation queue could not be opened. Try again.');
    } finally {
      if (generation.current === current) setLoading(false);
    }
  }, [repository]);
  useFocusEffect(useCallback(() => {
    void load();
    return () => { generation.current += 1; setAuthorized(false); setReports([]); setInspection(null); setPending(null); };
  }, [load]));

  const inspect = async (id: string) => {
    if (!repository || busy) return;
    const current = generation.current;
    setBusy(true); setError(null);
    try {
      const result = await repository.inspect(id);
      if (generation.current === current) setInspection({ id, body: result.body });
    } catch { if (generation.current === current) { setAuthorized(false); setReports([]); setInspection(null); setPending(null); setError('Content could not be opened. Refresh to check access and try again.'); } }
    finally { if (generation.current === current) setBusy(false); }
  };
  const confirm = async () => {
    if (!repository || !pending || busy) return;
    const current = generation.current;
    setBusy(true); setError(null);
    try {
      await repository.review(pending.id, pending.decision);
      if (generation.current === current) { setReports((items) => items.filter((item) => item.reportId !== pending.id)); setPending(null); setInspection(null); }
    } catch { if (generation.current === current) { setAuthorized(false); setReports([]); setInspection(null); setPending(null); setError('This action could not be completed. Refresh to check access and try again.'); } }
    finally { if (generation.current === current) setBusy(false); }
  };
  return (
    <ProfileScreenFrame onBack={onBack} title="Moderation queue" subtitle="Private, authorized access only">
      {loading ? <Text>Checking moderator access…</Text> : null}
      {error ? <><Text accessibilityRole="alert">{error}</Text><Button onPress={() => void load()} variant="secondary">Refresh</Button></> : null}
      {!loading && !authorized && !error ? <Text>Moderation is not available for this account.</Text> : null}
      {authorized && mayHaveMore ? <Text accessibilityRole="alert">Only the first 50 reports are shown. More may be waiting; pagination is not yet available. Refresh after reviewing.</Text> : null}
      {authorized && reports.length === 0 && !mayHaveMore ? <Text>No open reports.</Text> : null}
      {authorized ? reports.map((report) => (
        <SurfaceCard key={report.reportId}>
          <View style={{ gap: 10 }}>
            <Text accessibilityRole="header">{report.targetType} · {report.category.replaceAll('_', ' ')}</Text>
            {report.details ? <Text>Report details: {report.details}</Text> : null}
            {report.targetType === 'post' ? <Button disabled={busy} onPress={() => void inspect(report.reportId)} variant="secondary">Inspect content</Button> : null}
            {inspection?.id === report.reportId ? <Text selectable>{inspection.body ?? 'Content no longer available.'}</Text> : null}
            {report.targetType !== 'profile' ? <Button disabled={busy} onPress={() => setPending({ id: report.reportId, decision: 'remove_content' })} variant="secondary">Remove Content</Button> : null}
            <Button disabled={busy} onPress={() => setPending({ id: report.reportId, decision: 'dismiss' })} variant="secondary">Dismiss Report</Button>
            {report.subjectUserId ? <Button disabled={busy} onPress={() => setPending({ id: report.reportId, decision: 'suspend_account' })} variant="danger">Suspend User</Button> : null}
            {pending?.id === report.reportId ? <>
              <Text accessibilityRole="alert">Confirm {pending.decision.replaceAll('_', ' ')}? This closes the report.</Text>
              <Button disabled={busy} onPress={() => void confirm()} variant="danger">Confirm action</Button>
              <Button disabled={busy} onPress={() => setPending(null)} variant="secondary">Cancel</Button>
            </> : null}
          </View>
        </SurfaceCard>
      )) : null}
    </ProfileScreenFrame>
  );
}
