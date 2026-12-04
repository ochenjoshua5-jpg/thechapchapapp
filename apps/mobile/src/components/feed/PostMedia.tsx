import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';
import { UgcFailure } from '@/src/ugc/errors';
import type { UgcRepository } from '@/src/ugc/types';
import { designTokens } from '@/src/theme/tokens';

type PostMediaProps = {
  postId: string;
  repository: UgcRepository;
};

type MediaState =
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'empty' }
  | { status: 'error'; message: string };

/** Loads a short-lived signed URL for one visible photo. Shows a clear error with retry; never a blank frame. */
export function PostMedia({ postId, repository }: PostMediaProps) {
  const [state, setState] = useState<MediaState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    repository.getPostMediaUrl(postId)
      .then((url) => {
        if (active) setState(url ? { status: 'ready', url } : { status: 'empty' });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            status: 'error',
            message: error instanceof UgcFailure ? error.message : 'This photo could not be loaded. Try again.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt, postId, repository]);

  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  };

  if (state.status === 'loading') {
    return (
      <View accessible accessibilityLabel="Loading photo" accessibilityLiveRegion="polite" style={styles.frame}>
        <LoadingIndicator color={designTokens.verified.colors.primary} size="small" />
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={styles.frame}>
        <Text accessibilityRole="alert" style={styles.errorText}>{state.message}</Text>
        <Button accessibilityLabel="Retry loading photo" onPress={retry} variant="secondary">
          Retry photo
        </Button>
      </View>
    );
  }

  if (state.status === 'empty') {
    return null;
  }

  return (
    <Image
      accessibilityIgnoresInvertColors
      accessibilityLabel="Photo attached to this post"
      accessibilityRole="image"
      onError={() => setState({ status: 'error', message: 'This photo could not be displayed. Try again.' })}
      resizeMode="cover"
      source={{ uri: state.url }}
      style={styles.image}
      testID={`post-media-${postId}`}
    />
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.control,
    gap: designTokens.spacing.sm,
    justifyContent: 'center',
    minHeight: 180,
    padding: designTokens.spacing.md,
  },
  image: {
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.control,
    height: 220,
    width: '100%',
  },
  errorText: {
    color: designTokens.colors.danger,
    fontSize: 13,
    textAlign: 'center',
  },
});
