import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { BackendMode } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { PrivateNote, SectionHeading, SurfaceCard } from '@/src/components/profile/ProfilePrimitives';
import { SafetyFailure } from '@/src/safety/errors';
import { moderationRepository, safetyRepository } from '@/src/backend/runtime';
import type { ModerationRepository } from '@/src/moderation/repository';
import type { SafetyCentreSnapshot, SafetyRepository, SafetyReportStatus } from '@/src/safety/types';

const configuredEmail = process.env.EXPO_PUBLIC_SAFETY_EMAIL?.trim() ?? '';
const SAFETY_EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(configuredEmail) ? configuredEmail : null;

const STATUS_LABEL: Record<SafetyReportStatus, string> = {
  open: 'Open',
  actioned: 'Actioned',
  dismissed: 'Closed',
};

type SafetyCentreProps = {
  mode: BackendMode;
  repository?: SafetyRepository;
  onBack: () => void;
  onModeration?: () => void;
  moderatorRepository?: ModerationRepository | null;
};

export function SafetyCentre({ mode, repository = safetyRepository, onBack, onModeration, moderatorRepository = moderationRepository }: SafetyCentreProps) {
  const [isModerator, setIsModerator] = useState(false);
  const [snapshot, setSnapshot] = useState<SafetyCentreSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const requestSequence = useRef(0);
  const isMounted = useRef(true);

  const load = useCallback(async (showSpinner = true) => {
    const requestId = ++requestSequence.current;
    if (showSpinner) setLoading(true);
    setFailure(null);
    try {
      const result = await repository.getMySafetyCentre();
      if (isMounted.current && requestSequence.current === requestId) setSnapshot(result);
    } catch (error) {
      if (isMounted.current && requestSequence.current === requestId) {
        setFailure(error instanceof SafetyFailure
          ? error.message
          : 'The Safety Centre could not be loaded. Check your connection and retry.');
      }
    } finally {
      if (isMounted.current && requestSequence.current === requestId) setLoading(false);
    }
  }, [repository]);

  useEffect(() => {
    isMounted.current = true;
    const timer = setTimeout(() => void load(), 0);
    return () => {
      clearTimeout(timer);
      isMounted.current = false;
      requestSequence.current += 1;
    };
  }, [load]);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (moderatorRepository && mode !== 'demo') {
      void moderatorRepository.amIModerator().then((allowed) => { if (active) setIsModerator(allowed); }).catch(() => { if (active) setIsModerator(false); });
    }
    return () => { active = false; setIsModerator(false); };
  }, [moderatorRepository, mode]));

  const unblock = async (userId: string) => {
    if (busyUserId) return;
    setBusyUserId(userId);
    setFailure(null);
    setFeedback(null);
    try {
      const result = await repository.unblockUser(userId);
      setFeedback(result.unblocked ? 'This person has been unblocked.' : 'That person was not on your block list.');
      await load(false);
    } catch (error) {
      setFailure(error instanceof SafetyFailure
        ? error.message
        : 'This person could not be unblocked. Try again.');
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <ProfileScreenFrame
      mode={mode}
      onBack={onBack}
      subtitle="Your private reports and blocks"
      title="Safety Centre"
      testID="safety-centre-scroll"
    >
      <View style={styles.introCard}>
        <Text style={styles.introTitle}>Your safety choices</Text>
        <Text style={styles.introBody}>
          Your reports and block list are private to your account. People you report cannot see your identity or report evidence.
        </Text>
      </View>

      <View style={styles.releaseGate}>
        <Text style={styles.releaseTitle}>Need help?</Text>
        <Text style={styles.releaseBody}>Talk to a trusted adult if something feels wrong. If you are in immediate danger, contact local emergency services. We cannot promise a response time.</Text>
        {SAFETY_EMAIL ? <Text selectable style={styles.releaseBody}>Contact: {SAFETY_EMAIL}</Text> : <Text style={styles.releaseBody}>A support email has not been configured.</Text>}
      </View>
      {isModerator && onModeration ? <Button onPress={onModeration} variant="secondary">Open moderation queue</Button> : null}

      {mode === 'demo' ? (
        <PrivateNote>Demo reports and blocks are stored on this device only. They are not sent to a moderator or shared with another user.</PrivateNote>
      ) : null}

      {loading && snapshot === null ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator accessibilityLabel="Loading Safety Centre" color="#7957FF" />
          <Text style={styles.muted}>Loading your safety details…</Text>
        </View>
      ) : null}

      {failure ? (
        <SurfaceCard style={styles.errorCard}>
          <Text accessibilityRole="alert" style={styles.errorText}>{failure}</Text>
          <Button onPress={() => void load()} variant="secondary">Try again</Button>
        </SurfaceCard>
      ) : null}

      {feedback ? <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text> : null}

      {snapshot ? (
        <>
          <SectionHeading title="My report status" detail="Only your report status is shown here; evidence and the person reported are not displayed." />
          {snapshot.reports.length === 0 ? (
            <SurfaceCard><Text style={styles.muted}>You have no submitted reports.</Text></SurfaceCard>
          ) : snapshot.reports.map((report) => (
            <SurfaceCard key={report.reportId} style={styles.reportCard} testID={`safety-report-${report.reportId}`}>
              <View style={styles.statusRow}>
                <Text style={styles.reportTitle}>Report status</Text>
                <Text style={[styles.statusBadge, report.status === 'open' ? styles.statusOpen : styles.statusClosed]}>
                  {STATUS_LABEL[report.status]}
                </Text>
              </View>
              <Text style={styles.muted}>Submitted {formatDate(report.createdAt)}</Text>
            </SurfaceCard>
          ))}

          <SectionHeading title="Blocked people" detail="Blocked pairs are filtered from Discover, Feed, and Connections. Chat is not enabled in this build." />
          {snapshot.blockedUsers.length === 0 ? (
            <SurfaceCard><Text style={styles.muted}>Your block list is empty.</Text></SurfaceCard>
          ) : snapshot.blockedUsers.map((person) => (
            <SurfaceCard key={person.userId} style={styles.blockedCard}>
              <View style={styles.blockedCopy}>
                <Text style={styles.blockedName}>{person.displayName}</Text>
                <Text style={styles.muted}>Blocked from your campus community surfaces</Text>
              </View>
              <Pressable
                accessibilityLabel={`Unblock ${person.displayName}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: busyUserId !== null }}
                disabled={busyUserId !== null}
                onPress={() => void unblock(person.userId)}
                style={styles.unblockButton}
              >
                <Text style={styles.unblockText}>{busyUserId === person.userId ? 'Saving…' : 'Unblock'}</Text>
              </Pressable>
            </SurfaceCard>
          ))}
        </>
      ) : null}
    </ProfileScreenFrame>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'recently';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

const styles = StyleSheet.create({
  introCard: {
    backgroundColor: '#F2EEFF',
    borderColor: '#E4DBFF',
    borderRadius: 18,
    borderWidth: 1,
    gap: 7,
    padding: 16,
  },
  introTitle: {
    color: '#241F31',
    fontSize: 17,
    fontWeight: '800',
  },
  introBody: {
    color: '#625E71',
    fontSize: 13,
    lineHeight: 20,
  },
  releaseGate: {
    backgroundColor: '#FFF8E8',
    borderColor: '#E6C66A',
    borderRadius: 15,
    borderWidth: 1,
    gap: 5,
    padding: 13,
  },
  releaseTitle: {
    color: '#5A4616',
    fontSize: 13,
    fontWeight: '800',
  },
  releaseBody: {
    color: '#5D4B23',
    fontSize: 12,
    lineHeight: 18,
  },
  loadingRow: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    flexDirection: 'row',
    gap: 10,
    padding: 16,
  },
  muted: {
    color: '#716F7B',
    fontSize: 12,
    lineHeight: 18,
  },
  errorCard: {
    gap: 10,
  },
  errorText: {
    color: '#842A3C',
    fontSize: 13,
    lineHeight: 19,
  },
  feedback: {
    color: '#287A65',
    fontSize: 13,
    fontWeight: '700',
  },
  reportCard: {
    gap: 8,
  },
  statusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  reportTitle: {
    color: '#292532',
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusOpen: {
    backgroundColor: '#F2ECFF',
    color: '#5635B5',
  },
  statusClosed: {
    backgroundColor: '#EAF5F0',
    color: '#226B55',
  },
  blockedCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  blockedCopy: {
    flex: 1,
    gap: 3,
  },
  blockedName: {
    color: '#292532',
    fontSize: 14,
    fontWeight: '700',
  },
  unblockButton: {
    alignItems: 'center',
    borderColor: '#D5CEE4',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 14,
  },
  unblockText: {
    color: '#5237A4',
    fontSize: 12,
    fontWeight: '700',
  },
});
