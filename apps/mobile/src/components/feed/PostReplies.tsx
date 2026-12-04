import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { Toast } from '@/src/components/Toast';
import { designTokens } from '@/src/theme/tokens';
import { createIdempotencyKey } from '@/src/ugc/idempotency';
import { UgcFailure } from '@/src/ugc/errors';
import type { UgcReply, UgcReplyCursor, UgcRepository } from '@/src/ugc/types';

const REPLY_MAX_CHARACTERS = 500;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

type PostRepliesProps = {
  postId: string;
  repository: UgcRepository;
};

type ListState = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  replies: UgcReply[];
  nextCursor: UgcReplyCursor | null;
  message: string | null;
};

const INITIAL_LIST: ListState = { status: 'idle', replies: [], nextCursor: null, message: null };

function failureText(error: unknown, fallback: string): string {
  return error instanceof UgcFailure ? error.message : fallback;
}

function formatReplyTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Recently';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** Replies are plain text, scoped to one approved post, and never show a display name or campus. */
export function PostReplies({ postId, repository }: PostRepliesProps) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<ListState>(INITIAL_LIST);
  const [loadingMore, setLoadingMore] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendMessage, setSendMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Reused while the same text is retried, so a network retry cannot create a second reply.
  const keyRef = useRef<{ body: string; key: string } | null>(null);
  const mounted = useRef(true);

  useEffect(() => () => {
    mounted.current = false;
  }, []);

  const loadPage = useCallback(async (cursor: UgcReplyCursor | null) => {
    setList((current) => ({ ...current, status: 'loading', message: null }));
    try {
      const page = await repository.listReplies(postId, cursor, 20);
      if (!mounted.current) return;
      setList((current) => {
        const seen = new Set(cursor ? current.replies.map((reply) => reply.id) : []);
        const added = page.replies.filter((reply) => !seen.has(reply.id));
        return {
          status: 'ready',
          replies: cursor ? [...current.replies, ...added] : page.replies,
          nextCursor: page.nextCursor,
          message: null,
        };
      });
    } catch (error) {
      if (!mounted.current) return;
      setList((current) => ({
        ...current,
        status: 'error',
        message: failureText(error, 'Replies could not be loaded. Try again.'),
      }));
    }
  }, [postId, repository]);

  useEffect(() => {
    if (open && list.status === 'idle') {
      void loadPage(null);
    }
  }, [open, list.status, loadPage]);

  const loadMore = async () => {
    if (!list.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      await loadPage(list.nextCursor);
    } finally {
      if (mounted.current) setLoadingMore(false);
    }
  };

  const trimmed = draft.trim();
  const draftProblem = trimmed.length < 1
    ? null
    : Array.from(trimmed).length > REPLY_MAX_CHARACTERS
      ? `Replies can be up to ${REPLY_MAX_CHARACTERS} characters.`
      : CONTROL_CHARACTERS.test(trimmed)
        ? 'Replies can only contain plain text.'
        : null;
  const canSend = trimmed.length > 0 && draftProblem === null && !sending;

  const send = async () => {
    if (!canSend) return;
    if (keyRef.current?.body !== trimmed) {
      keyRef.current = { body: trimmed, key: createIdempotencyKey() };
    }
    setSending(true);
    setSendMessage(null);
    try {
      await repository.createReply({ postId, body: trimmed, idempotencyKey: keyRef.current.key });
      if (!mounted.current) return;
      keyRef.current = null;
      setDraft('');
      setNotice('Reply sent.');
      setList(INITIAL_LIST);
    } catch (error) {
      if (!mounted.current) return;
      setSendMessage(failureText(error, 'Your reply could not be sent. Your text is kept so you can retry.'));
    } finally {
      if (mounted.current) setSending(false);
    }
  };

  const remove = async (reply: UgcReply) => {
    try {
      await repository.deleteMyReply(reply.id);
      if (!mounted.current) return;
      setList((current) => ({ ...current, replies: current.replies.filter((item) => item.id !== reply.id) }));
      setNotice('Reply deleted.');
    } catch (error) {
      if (!mounted.current) return;
      setNotice(failureText(error, 'Your reply could not be deleted. Try again.'));
    }
  };

  return (
    <View style={styles.wrapper} testID={`post-replies-${postId}`}>
      <Pressable
        accessibilityLabel={open ? 'Hide replies' : 'Show replies'}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
        testID={`toggle-replies-${postId}`}
      >
        <Text style={styles.toggleText}>{open ? 'Hide replies' : 'Replies'}</Text>
      </Pressable>

      {open ? (
        <View style={styles.panel}>
          {list.status === 'loading' && list.replies.length === 0 ? (
            <Text accessibilityLiveRegion="polite" style={styles.muted}>Loading replies…</Text>
          ) : null}

          {list.status === 'error' && list.replies.length === 0 ? (
            <View style={styles.errorBlock}>
              <Text accessibilityRole="alert" style={styles.error}>{list.message}</Text>
              <Button accessibilityLabel="Try loading replies again" onPress={() => void loadPage(null)} variant="secondary">
                Try again
              </Button>
            </View>
          ) : null}

          {list.status === 'ready' && list.replies.length === 0 ? (
            <Text style={styles.muted}>No replies yet. Be the first to respond kindly.</Text>
          ) : null}

          {list.replies.map((reply) => (
            <View key={reply.id} style={styles.reply} testID={`reply-${reply.id}`}>
              <Text style={styles.replyMeta}>{`${reply.authorLabel} · ${formatReplyTime(reply.createdAt)}`}</Text>
              <Text style={styles.replyBody}>{reply.body}</Text>
              {reply.isOwn ? (
                <Pressable
                  accessibilityHint="Removes your reply from this post."
                  accessibilityLabel="Delete your reply"
                  accessibilityRole="button"
                  onPress={() => void remove(reply)}
                  style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              ) : null}
            </View>
          ))}

          {list.nextCursor ? (
            <Pressable
              accessibilityLabel="Load more replies"
              accessibilityRole="button"
              accessibilityState={{ busy: loadingMore, disabled: loadingMore }}
              disabled={loadingMore}
              onPress={() => void loadMore()}
              style={({ pressed }) => [styles.loadMore, pressed && styles.pressed]}
            >
              <Text style={styles.loadMoreText}>{loadingMore ? 'Loading…' : 'Load earlier replies'}</Text>
            </Pressable>
          ) : null}

          {list.status === 'error' && list.replies.length > 0 ? (
            <Text accessibilityRole="alert" style={styles.error}>{list.message}</Text>
          ) : null}

          <Text accessibilityLabel="Reply" accessibilityRole="header" style={styles.composerLabel}>Write a reply</Text>
          <TextInput
            accessibilityHint={`Plain text, up to ${REPLY_MAX_CHARACTERS} characters.`}
            accessibilityLabel="Reply text"
            editable={!sending}
            maxLength={REPLY_MAX_CHARACTERS * 2}
            multiline
            onChangeText={(value) => {
              setDraft(value);
              setSendMessage(null);
            }}
            placeholder="Share a kind, on-topic reply…"
            placeholderTextColor={designTokens.provisional.colors.mutedForeground}
            style={styles.input}
            testID={`reply-input-${postId}`}
            value={draft}
          />
          {draftProblem ? <Text style={styles.error}>{draftProblem}</Text> : null}
          {sendMessage ? <Text accessibilityRole="alert" style={styles.error}>{sendMessage}</Text> : null}
          <Button
            accessibilityHint="Sends your reply to this post."
            disabled={!canSend}
            loading={sending}
            onPress={() => void send()}
            variant="primary"
          >
            Send reply
          </Button>
          {notice ? <Toast message={notice} testID={`reply-notice-${postId}`} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: designTokens.spacing.sm,
  },
  toggle: {
    alignItems: 'center',
    borderRadius: designTokens.radii.large,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: designTokens.spacing.md,
  },
  toggleText: {
    color: designTokens.verified.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  panel: {
    gap: designTokens.spacing.sm,
  },
  muted: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
  },
  errorBlock: {
    gap: designTokens.spacing.sm,
  },
  error: {
    color: designTokens.colors.danger,
    fontSize: 13,
  },
  reply: {
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.sm,
  },
  replyMeta: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
  },
  replyBody: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    lineHeight: 20,
  },
  deleteButton: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
  },
  deleteText: {
    color: designTokens.colors.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  loadMore: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  loadMoreText: {
    color: designTokens.verified.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  composerLabel: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    color: designTokens.provisional.colors.foreground,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
    textAlignVertical: 'top',
  },
  pressed: {
    opacity: 0.7,
  },
});
