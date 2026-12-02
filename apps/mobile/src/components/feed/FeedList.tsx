import type { ReactElement, ReactNode } from 'react';
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { CampusFeedItem } from '@/src/ugc/types';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';
import { OfflineBanner } from '@/src/components/OfflineBanner';
import { designTokens } from '@/src/theme/tokens';
import type { FeedFailure } from '@/src/components/feed/types';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

type FeedListProps = {
  items: CampusFeedItem[];
  header: ReactNode;
  renderPost: (item: CampusFeedItem) => ReactElement;
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  hasNextPage: boolean;
  failure: FeedFailure | null;
  emptyTitle: string;
  emptyMessage: string;
  onRefresh: () => void;
  onRetry: () => void;
  onLoadMore: () => void;
  testID?: string;
};

function FeedLoadingState() {
  return (
    <View accessible accessibilityLabel="Loading campus feed" accessibilityLiveRegion="polite" accessibilityRole="progressbar" style={styles.loadingState}>
      <LoadingIndicator color={designTokens.verified.colors.primary} size="small" />
      <Text style={styles.loadingText}>Loading approved posts…</Text>
      {[0, 1].map((item) => (
        <View key={item} accessible={false} style={styles.skeletonCard}>
          <View style={styles.skeletonLineShort} />
          <View style={styles.skeletonLine} />
          <View style={styles.skeletonLine} />
        </View>
      ))}
    </View>
  );
}

function FeedErrorState({ failure, onRetry }: { failure: FeedFailure; onRetry: () => void }) {
  return (
    <View style={styles.errorState}>
      <Text accessibilityRole="header" style={styles.errorTitle}>
        {failure.retryable ? 'The feed could not load' : 'The feed is unavailable'}
      </Text>
      <Text accessibilityRole="alert" style={styles.errorMessage}>{failure.message}</Text>
      {failure.retryable ? <Button onPress={onRetry} variant="secondary">Try again</Button> : null}
    </View>
  );
}

function FeedFooter({
  failure,
  isLoadingMore,
  hasNextPage,
  itemCount,
  onRetry,
  onLoadMore,
}: {
  failure: FeedFailure | null;
  isLoadingMore: boolean;
  hasNextPage: boolean;
  itemCount: number;
  onRetry: () => void;
  onLoadMore: () => void;
}) {
  if (failure && itemCount > 0) {
    return (
      <View accessibilityLiveRegion="polite" style={styles.inlineError}>
        <Text accessibilityRole="alert" style={styles.errorMessage}>{failure.message}</Text>
        {failure.retryable ? (
          <Button onPress={onRetry} variant="ghost" style={styles.inlineRetry}>
            {failure.scope === 'page' ? 'Retry loading more' : 'Refresh feed'}
          </Button>
        ) : null}
      </View>
    );
  }
  if (hasNextPage) {
    return (
      <View style={styles.footer}>
        <Button disabled={isLoadingMore} loading={isLoadingMore} onPress={onLoadMore} variant="secondary">
          Load more posts
        </Button>
      </View>
    );
  }
  if (itemCount > 0) {
    return <Text style={styles.endNote}>Only approved posts are shown here.</Text>;
  }
  return null;
}

export function FeedList({
  items,
  header,
  renderPost,
  isLoading,
  isRefreshing,
  isLoadingMore,
  hasNextPage,
  failure,
  emptyTitle,
  emptyMessage,
  onRefresh,
  onRetry,
  onLoadMore,
  testID = 'campus-feed-list',
}: FeedListProps) {
  const listHeader = (
    <>
      {failure?.offline ? (
        <OfflineBanner isOffline message="The campus feed could not connect. You may be offline." />
      ) : null}
      {header}
    </>
  );

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={items}
      initialNumToRender={4}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={isLoading
        ? <FeedLoadingState />
        : failure
          ? <FeedErrorState failure={failure} onRetry={onRetry} />
          : <EmptyState title={emptyTitle} message={emptyMessage} />}
      ListFooterComponent={(
        <FeedFooter
          failure={failure}
          hasNextPage={hasNextPage}
          isLoadingMore={isLoadingMore}
          itemCount={items.length}
          onLoadMore={onLoadMore}
          onRetry={onRetry}
        />
      )}
      ListHeaderComponent={listHeader}
      onEndReached={() => {
        if (hasNextPage && !isLoadingMore && !failure) onLoadMore();
      }}
      onEndReachedThreshold={0.5}
      refreshControl={(
        <RefreshControl
          colors={[designTokens.verified.colors.primary]}
          onRefresh={onRefresh}
          refreshing={isRefreshing}
          tintColor={designTokens.verified.colors.primary}
        />
      )}
      removeClippedSubviews={Platform.OS === 'android'}
      renderItem={({ item }) => renderPost(item)}
      showsVerticalScrollIndicator={false}
      testID={testID}
      windowSize={5}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: designTokens.spacing.md,
    paddingBottom: designTokens.spacing.xxxl,
  },
  loadingState: {
    alignItems: 'center',
    gap: designTokens.spacing.md,
    paddingTop: designTokens.spacing.md,
  },
  loadingText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
  },
  skeletonCard: {
    backgroundColor: designTokens.verified.colors.white,
    borderRadius: designTokens.radii.card,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
    width: '100%',
  },
  skeletonLine: {
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.small,
    height: 13,
    width: '100%',
  },
  skeletonLineShort: {
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.small,
    height: 13,
    width: '42%',
  },
  errorState: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
  },
  errorTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '700',
  },
  errorMessage: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 14,
    lineHeight: 20,
  },
  inlineError: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.warningSurface,
    borderColor: designTokens.colors.warningBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.md,
  },
  inlineRetry: {
    minHeight: designTokens.dimensions.minimumTouchTarget,
  },
  footer: {
    paddingVertical: designTokens.spacing.md,
  },
  endNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    paddingBottom: designTokens.spacing.xs,
    textAlign: 'center',
  },
});
