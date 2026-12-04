import { Bell, MessageCircle, ShieldCheck, Sparkles, UsersRound } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AuthMode } from '@/src/auth/types';
import { NotificationFailure } from '@/src/notifications/errors';
import type { NotificationKind, NotificationsRepository, SafeNotification } from '@/src/notifications/types';
import { Button } from '@/src/components/Button';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { PrivateNote } from '@/src/components/profile/ProfilePrimitives';
import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

const FILTERS: { key: 'all' | NotificationKind; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'inbox', label: 'Inbox' },
  { key: 'community', label: 'Community' },
  { key: 'safety', label: 'Safety' },
  { key: 'milestone', label: 'Milestones' },
];

type NotificationsScreenProps = {
  mode: AuthMode;
  isDemoSession: boolean;
  repository: NotificationsRepository;
  onBack: () => void;
  onOpenNotification?: (notification: SafeNotification) => void;
};

function formatTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function NotificationRow({
  item,
  onPress,
}: {
  item: SafeNotification;
  onPress: () => void;
}) {
  const iconColor = item.kind === 'safety' ? designTokens.colors.primaryDeep : designTokens.verified.colors.primary;
  return (
    <Pressable
      accessibilityHint="Marks this general, non-sensitive notice as read."
      accessibilityLabel={`${item.title}. ${item.body}${item.isRead ? '' : '. Unread'}`}
      accessibilityRole="button"
      accessibilityState={{ selected: !item.isRead }}
      onPress={onPress}
      style={[styles.noticeRow, !item.isRead && styles.noticeUnread]}
      testID={`notice-${item.id}`}
    >
      <View style={[styles.noticeIcon, item.kind === 'safety' && styles.safetyIcon]}>
        {item.kind === 'inbox' ? <MessageCircle color={iconColor} size={20} />
          : item.kind === 'community' ? <UsersRound color={iconColor} size={20} />
            : item.kind === 'safety' ? <ShieldCheck color={iconColor} size={20} />
              : <Sparkles color={iconColor} size={20} />}
      </View>
      <View style={styles.noticeCopy}>
        <Text style={styles.noticeTitle}>{item.title}</Text>
        <Text style={styles.noticeBody}>{item.body}</Text>
        <Text style={styles.noticeDate}>{formatTime(item.createdAt)}</Text>
      </View>
      {!item.isRead ? <View accessibilityLabel="Unread notice" style={styles.unreadDot} /> : null}
    </Pressable>
  );
}

function NotificationFilter({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.filterChip, selected && styles.filterChipSelected]}
    >
      <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function NotificationsScreen({
  mode,
  isDemoSession,
  repository,
  onBack,
  onOpenNotification,
}: NotificationsScreenProps) {
  const enabled = (mode === 'demo' && isDemoSession && repository.mode === 'demo')
    || ((mode === 'supabase' || mode === 'local-supabase') && !isDemoSession && repository.mode === 'supabase');
  const [notifications, setNotifications] = useState<SafeNotification[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | NotificationKind>('all');
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const reload = useCallback(async () => {
    if (!enabled) {
      setNotifications([]);
      setLoading(false);
      setFailure(null);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      setNotifications(await repository.listNotifications());
    } catch (error) {
      setFailure(error instanceof NotificationFailure
        ? error.message
        : 'The local in-app notice list could not be opened. Try again.');
    } finally {
      setLoading(false);
    }
  }, [enabled, repository]);

  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setTimeout(() => void reload(), 0);
    return () => clearTimeout(timer);
  }, [enabled, reload]);

  const visibleNotifications = useMemo(() => notifications.filter((item) => filter === 'all' || item.kind === filter), [filter, notifications]);

  const markAllRead = async () => {
    if (!enabled || unreadCount === 0 || saving) return;
    setSaving(true);
    setFailure(null);
    try {
      setNotifications(await repository.markAllRead());
    } catch (error) {
      setFailure(error instanceof NotificationFailure
        ? error.message
        : 'Your in-app notice preferences could not be updated. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const openNotification = async (item: SafeNotification) => {
    if (saving) return;
    if (!item.isRead) {
      setSaving(true);
      setFailure(null);
      try {
        setNotifications(await repository.markRead(item.id));
      } catch (error) {
        setFailure(error instanceof NotificationFailure
          ? error.message
          : 'This in-app notice could not be updated. Try again.');
        setSaving(false);
        return;
      }
      setSaving(false);
    }
    onOpenNotification?.(item);
  };

  return (
    <ProfileScreenFrame
      headerAction={enabled && unreadCount > 0 ? {
        label: saving ? 'Saving…' : 'Mark all read',
        onPress: () => void markAllRead(),
        disabled: saving || loading,
      } : undefined}
      onBack={onBack}
      subtitle={enabled ? (process.env.EXPO_PUBLIC_BACKEND_MODE !== 'supabase' && repository.mode === 'demo' ? 'Private, on-device test notices' : 'Private in-app notices') : 'No real-account delivery is configured'}
      title="What’s new"
      testID="notifications-screen"
    >
      {!enabled ? (
        <View style={styles.disabledCard}>
          <Bell color={designTokens.colors.primaryStrong} size={25} />
          <Text accessibilityRole="header" style={styles.emptyTitle}>In-app notices unavailable</Text>
          <Text style={styles.bodyText}>In-app notices are not available for this account yet.</Text>
        </View>
      ) : loading ? (
        <View accessible accessibilityLabel="Loading in-app notices" accessibilityRole="progressbar" style={styles.loading}>
          <LoadingIndicator color={designTokens.verified.colors.primary} />
          <Text style={styles.bodyText}>Opening private notices…</Text>
        </View>
      ) : failure && notifications.length === 0 ? (
        <View style={styles.errorCard}>
          <Text accessibilityRole="alert" style={styles.errorText}>{failure}</Text>
          <Button onPress={() => void reload()} variant="secondary">Try again</Button>
        </View>
      ) : (
        <>
          <View style={styles.filterRow}>
            {FILTERS.map((option) => (
              <NotificationFilter
                key={option.key}
                label={option.label}
                onPress={() => setFilter(option.key)}
                selected={filter === option.key}
              />
            ))}
          </View>
          <Text accessibilityRole="header" style={styles.sectionLabel}>RECENT</Text>
          {failure ? <Text accessibilityRole="alert" style={styles.errorText}>{failure}</Text> : null}
          {visibleNotifications.length > 0 ? (
            <View style={styles.noticeList}>
              {visibleNotifications.map((item) => (
                <NotificationRow item={item} key={item.id} onPress={() => void openNotification(item)} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text accessibilityRole="header" style={styles.emptyTitle}>No notices in this section</Text>
              <Text style={styles.bodyText}>Choose another category to see your notices.</Text>
            </View>
          )}
          <PrivateNote>
            These notices contain general copy only. They do not include message text, sender names, report details, or target IDs. No push, SMS, or email service is used.
          </PrivateNote>
        </>
      )}
    </ProfileScreenFrame>
  );
}

const styles = StyleSheet.create({
  disabledCard: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.xxl,
  },
  loading: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderRadius: designTokens.radii.card,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 80,
    padding: designTokens.spacing.lg,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
  },
  filterChip: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.card,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.md,
  },
  filterChipSelected: {
    backgroundColor: designTokens.verified.colors.primary,
  },
  filterText: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextSelected: {
    color: designTokens.colors.white,
  },
  sectionLabel: {
    color: designTokens.colors.mutedStrong,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: -8,
  },
  noticeList: {
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.borderSubtle,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  noticeRow: {
    alignItems: 'center',
    borderBottomColor: designTokens.colors.borderSubtle,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 92,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.md,
  },
  noticeUnread: {
    backgroundColor: designTokens.colors.primaryWash,
    borderLeftColor: designTokens.verified.colors.primary,
    borderLeftWidth: 3,
  },
  noticeIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.large,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  safetyIcon: {
    backgroundColor: designTokens.colors.primarySoft,
  },
  noticeCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
    minWidth: 0,
  },
  noticeTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '700',
  },
  noticeBody: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    lineHeight: 16,
  },
  noticeDate: {
    color: designTokens.colors.mutedStrong,
    fontSize: 10,
  },
  unreadDot: {
    backgroundColor: designTokens.verified.colors.primary,
    borderRadius: designTokens.radii.small,
    height: 8,
    width: 8,
  },
  errorCard: {
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
  },
  errorText: {
    color: designTokens.colors.dangerStrong,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.xl,
  },
  emptyTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  bodyText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
