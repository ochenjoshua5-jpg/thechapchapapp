import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { BackendMode } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { PrivateNote, SectionHeading, SurfaceCard } from '@/src/components/profile/ProfilePrimitives';
import { SafetyFailure } from '@/src/safety/errors';
import { moderationRepository, safetyRepository } from '@/src/backend/runtime';
import type { ModerationRepository } from '@/src/moderation/repository';
import type { SafetyCentreSnapshot, SafetyRepository, SafetyReportStatus } from '@/src/safety/types';
import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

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
        <PrivateNote>Your reports and blocks are saved only on this device. They are not sent to a moderator or shared with anyone.</PrivateNote>
      ) : null}

      {loading && snapshot === null ? (
        <View style={styles.loadingRow}>
          <LoadingIndicator accessibilityLabel="Loading Safety Centre" color={designTokens.colors.primaryStrong} />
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

          <SectionHeading title="Blocked people" detail="Blocked pairs are filtered from Discover, Feed, and Connections. Messaging is not available yet." />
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
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.lg,
  },
  introTitle: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 17,
    fontWeight: '800',
  },
  introBody: {
    color: designTokens.colors.foreground,
    fontSize: 13,
    lineHeight: 20,
  },
  releaseGate: {
    backgroundColor: designTokens.colors.warningSurface,
    borderColor: designTokens.colors.warningBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.md,
  },
  releaseTitle: {
    color: designTokens.colors.warning,
    fontSize: 13,
    fontWeight: '800',
  },
  releaseBody: {
    color: designTokens.colors.warning,
    fontSize: 12,
    lineHeight: 18,
  },
  loadingRow: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderRadius: designTokens.radii.card,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.lg,
  },
  muted: {
    color: designTokens.colors.mutedStrong,
    fontSize: 12,
    lineHeight: 18,
  },
  errorCard: {
    gap: designTokens.spacing.sm,
  },
  errorText: {
    color: designTokens.colors.dangerStrong,
    fontSize: 13,
    lineHeight: 19,
  },
  feedback: {
    color: designTokens.colors.success,
    fontSize: 13,
    fontWeight: '700',
  },
  reportCard: {
    gap: designTokens.spacing.sm,
  },
  statusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    justifyContent: 'space-between',
  },
  reportTitle: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: designTokens.radii.pill,
    fontSize: 11,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: designTokens.spacing.sm,
    paddingVertical: designTokens.spacing.xs,
  },
  statusOpen: {
    backgroundColor: designTokens.colors.primaryWash,
    color: designTokens.colors.primaryDeep,
  },
  statusClosed: {
    backgroundColor: designTokens.colors.successSurface,
    color: designTokens.colors.success,
  },
  blockedCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  blockedCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  blockedName: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 14,
    fontWeight: '700',
  },
  unblockButton: {
    alignItems: 'center',
    borderColor: designTokens.colors.border,
    borderRadius: designTokens.radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.md,
  },
  unblockText: {
    color: designTokens.colors.primaryDeep,
    fontSize: 12,
    fontWeight: '700',
  },
});
