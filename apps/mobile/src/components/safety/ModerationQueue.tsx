import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';

import type { BackendMode } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { SurfaceCard } from '@/src/components/profile/ProfilePrimitives';
import type { ModerationRepository, ReportQueueCursor, ReportStatusFilter, ReportTargetFilter, ReviewDecision, ReviewReport } from '@/src/moderation/repository';

const STATUS_OPTIONS: { value: ReportStatusFilter; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'actioned', label: 'Actioned' },
  { value: 'dismissed', label: 'Dismissed' },
  { value: 'all', label: 'All' },
];
const TARGET_OPTIONS: { value: ReportTargetFilter; label: string }[] = [
  { value: null, label: 'Any type' },
  { value: 'post', label: 'Posts' },
  { value: 'profile', label: 'Profiles' },
  { value: 'group', label: 'Groups' },
];

type Props = { mode: BackendMode; repository: ModerationRepository | null; onBack: () => void };
export function ModerationQueue({ repository, onBack }: Props) {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<ReviewReport[]>([]);
  const [mayHaveMore, setMayHaveMore] = useState(false);
  const [cursor, setCursor] = useState<ReportQueueCursor | null>(null);
  const [status, setStatus] = useState<ReportStatusFilter>('open');
  const [targetType, setTargetType] = useState<ReportTargetFilter>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [inspection, setInspection] = useState<{ id: string; body: string | null; profile: { displayName: string; campusSlug: string | null; accountStatus: string } | null } | null>(null);
  const [pending, setPending] = useState<{ id: string; decision: ReviewDecision } | null>(null);
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  // Reloads the first page for the current filters. Each filter change starts a fresh cursor.
  const load = useCallback(async (nextStatus: ReportStatusFilter = status, nextTarget: ReportTargetFilter = targetType) => {
    const current = ++generation.current;
    setAuthorized(false); setReports([]); setMayHaveMore(false); setCursor(null); setInspection(null); setPending(null); setBusy(false); setLoading(true); setError(null);
    try {
      if (!repository || !await repository.amIModerator()) return;
      const page = await repository.listReports({ status: nextStatus, targetType: nextTarget, cursor: null, pageSize: 25 });
      if (generation.current === current) { setReports(page.reports); setMayHaveMore(page.hasMore); setCursor(page.nextCursor); setAuthorized(true); }
    } catch {
      if (generation.current === current) setError('The moderation queue could not be opened. Try again.');
    } finally {
      if (generation.current === current) setLoading(false);
    }
  }, [repository, status, targetType]);
  useFocusEffect(useCallback(() => {
    void load();
    return () => { generation.current += 1; setAuthorized(false); setReports([]); setInspection(null); setPending(null); };
  }, [load]));

  const loadMore = async () => {
    if (!repository || !cursor || !mayHaveMore || loadingMore || busy) return;
    const current = generation.current;
    setLoadingMore(true); setError(null);
    try {
      const page = await repository.listReports({ status, targetType, cursor, pageSize: 25 });
      if (generation.current === current) {
        setReports((items) => [...items, ...page.reports.filter((item) => !items.some((existing) => existing.reportId === item.reportId))]);
        setMayHaveMore(page.hasMore); setCursor(page.nextCursor);
      }
    } catch { if (generation.current === current) setError('More reports could not be loaded. Try again.'); }
    finally { if (generation.current === current) setLoadingMore(false); }
  };

  const inspect = async (id: string) => {
    if (!repository || busy) return;
    const current = generation.current;
    setBusy(true); setError(null);
    try {
      const result = await repository.inspect(id);
      if (generation.current === current) setInspection({ id, body: result.body, profile: result.profile });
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
      {authorized ? <View style={{ gap: 8 }}>
        <Text accessibilityRole="header">Status</Text>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {STATUS_OPTIONS.map((option) => (
            <Button key={option.value} accessibilityLabel={`Show ${option.label.toLowerCase()} reports`} accessibilityState={{ selected: status === option.value }} disabled={busy || loadingMore}
              onPress={() => { setStatus(option.value); void load(option.value, targetType); }} variant={status === option.value ? 'primary' : 'secondary'}>
              {option.label}
            </Button>
          ))}
        </View>
        <Text accessibilityRole="header">Type</Text>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {TARGET_OPTIONS.map((option) => (
            <Button key={option.label} accessibilityLabel={`Filter reports: ${option.label.toLowerCase()}`} accessibilityState={{ selected: targetType === option.value }} disabled={busy || loadingMore}
              onPress={() => { setTargetType(option.value); void load(status, option.value); }} variant={targetType === option.value ? 'primary' : 'secondary'}>
              {option.label}
            </Button>
          ))}
        </View>
      </View> : null}
      {authorized && reports.length === 0 && !mayHaveMore ? <Text>No reports match these filters.</Text> : null}
      {authorized ? reports.map((report) => (
        <SurfaceCard key={report.reportId}>
          <View style={{ gap: 10 }}>
            <Text accessibilityRole="header">{report.targetType} · {report.category.replaceAll('_', ' ')}</Text>
            {report.details ? <Text>Report details: {report.details}</Text> : null}
            {report.targetType === 'post' ? <Button disabled={busy} onPress={() => void inspect(report.reportId)} variant="secondary">Inspect content</Button> : null}
            {report.targetType === 'profile' ? <Button disabled={busy} onPress={() => void inspect(report.reportId)} variant="secondary">Inspect profile</Button> : null}
            {inspection?.id === report.reportId && inspection.profile ? <Text selectable>{`${inspection.profile.displayName} · ${inspection.profile.campusSlug ?? 'Open community'} · ${inspection.profile.accountStatus}`}</Text> : null}
            {inspection?.id === report.reportId && !inspection.profile ? <Text selectable>{inspection.body ?? 'Content no longer available.'}</Text> : null}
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
      {authorized && mayHaveMore ? <Button accessibilityLabel="Load more reports" disabled={loadingMore || busy} onPress={() => void loadMore()} variant="secondary">
        {loadingMore ? 'Loading more…' : 'Load more reports'}
      </Button> : null}
    </ProfileScreenFrame>
  );
}
