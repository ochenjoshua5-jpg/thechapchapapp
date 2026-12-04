import { useMemo } from 'react';
import { Alert, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { InterestOption } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { CampusPill } from '@/src/components/CampusPill';
import { InterestChip } from '@/src/components/InterestChip';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { designTokens } from '@/src/theme/tokens';
import { validatePostComposerDraft, type PostComposerDraft, type PostComposerKind } from '@/src/components/feed/types';

type PostComposerSheetProps = {
  visible: boolean;
  isDemo?: boolean;
  draft: PostComposerDraft;
  campusLabel: string | null;
  interests: InterestOption[];
  isSubmitting: boolean;
  submissionError: string | null;
  submissionRetryable: boolean;
  onDraftChange: (draft: PostComposerDraft) => void;
  onClose: () => void;
  onSubmit: () => void;
  /** Photo state lives outside the persisted draft, so a local photo URI is never saved to storage. */
  photo?: PostComposerPhoto | null;
  photoMessage?: string | null;
  canAttachPhoto?: boolean;
  onAttachPhoto?: () => void;
  onRemovePhoto?: () => void;
};

export type PostComposerPhoto = {
  uri: string;
  mimeType: string;
};

export function resolveComposerKeyboardBehavior(platform: string = Platform.OS): 'padding' | 'height' {
  return platform === 'ios' ? 'padding' : 'height';
}

export function resolveComposerKeyboardDismissMode(platform: string = Platform.OS): 'interactive' | 'on-drag' {
  return platform === 'ios' ? 'interactive' : 'on-drag';
}

type ContentTileProps = {
  label: string;
  description: string;
  color: string;
  textColor: string;
  disabled?: boolean;
  disabledHint?: string;
  onPress?: () => void;
};

function ContentTile({ label, description, color, textColor, disabled = false, disabledHint, onPress }: ContentTileProps) {
  return (
    <Pressable
      accessibilityHint={disabled ? (disabledHint ?? `${label} is paused until moderation is operational.`) : undefined}
      accessibilityLabel={disabled ? `${label}, paused` : label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      focusable={!disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.contentTile,
        { backgroundColor: color },
        disabled && styles.contentTileDisabled,
        pressed && !disabled && styles.contentTilePressed,
      ]}
    >
      <View accessible={false} style={[styles.tileIcon, { backgroundColor: designTokens.colors.surface }]}>
        <Text style={[styles.tileIconText, { color: textColor }]}>{disabled ? 'Ⅱ' : label === 'Poll' ? '◉' : 'Aa'}</Text>
      </View>
      <Text style={[styles.tileTitle, { color: textColor }, disabled && styles.disabledTileText]}>{label}</Text>
      <Text style={[styles.tileDescription, { color: textColor }, disabled && styles.disabledTileText]}>{description}</Text>
    </Pressable>
  );
}

export function PostComposerSheet({
  visible,
  isDemo = false,
  draft,
  campusLabel,
  interests,
  isSubmitting,
  submissionError,
  submissionRetryable,
  onDraftChange,
  onClose,
  onSubmit,
  photo = null,
  photoMessage = null,
  canAttachPhoto = false,
  onAttachPhoto,
  onRemovePhoto,
}: PostComposerSheetProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const validationMessage = useMemo(() => validatePostComposerDraft(draft), [draft]);
  const bodyLimit = draft.kind === 'poll' ? 500 : 1000;
  const bodyCount = Array.from(draft.body).length;
  const canSubmit = draft.kind !== null && validationMessage === null && !isSubmitting;

  const handleClose = () => {
    Keyboard.dismiss();
    onClose();
  };

  const chooseKind = (kind: PostComposerKind) => {
    onDraftChange({
      ...draft,
      kind,
      body: '',
      options: kind === 'poll' ? ['', ''] : draft.options,
      idempotencyKey: null,
    });
  };

  const changeKind = () => {
    if (draft.body.trim().length > 0 || draft.options.some((option) => option.trim().length > 0)) {
      Alert.alert(
        'Change post type?',
        'Changing the type will clear this draft.',
        [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Clear draft',
            style: 'destructive',
            onPress: () => onDraftChange({ ...draft, kind: null, body: '', options: ['', ''], idempotencyKey: null }),
          },
        ],
      );
      return;
    }
    onDraftChange({ ...draft, kind: null, body: '', options: ['', ''], idempotencyKey: null });
  };

  const updateOption = (index: number, value: string) => {
    const options = [...draft.options];
    options[index] = value;
    onDraftChange({ ...draft, options });
  };

  const toggleInterest = (slug: InterestOption['slug']) => {
    const selected = draft.interestSlugs.includes(slug);
    if (!selected && draft.interestSlugs.length >= 3) return;
    const interestSlugs = selected
      ? draft.interestSlugs.filter((item) => item !== slug)
      : [...draft.interestSlugs, slug];
    onDraftChange({ ...draft, interestSlugs });
  };

  return (
    <Modal
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={handleClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Close post composer"
          accessibilityRole="button"
          onPress={handleClose}
          style={styles.backdrop}
        />
        <KeyboardAvoidingView
          behavior={resolveComposerKeyboardBehavior()}
          keyboardVerticalOffset={0}
          style={styles.sheetPosition}
          testID="post-composer-keyboard-avoiding"
        >
          <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <View accessible={false} style={styles.handle} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderCopy}>
                <Text accessibilityRole="header" style={styles.title}>
                  {draft.kind === null ? 'Drop something' : draft.kind === 'poll' ? 'Create a poll' : 'Create a text post'}
                </Text>
                <Text style={styles.subtitle}>
                  {draft.kind === null ? 'Choose a format that is available now.' : process.env.EXPO_PUBLIC_BACKEND_MODE !== 'supabase' && isDemo ? 'Your post appears in this device’s test feed.' : 'Your submission stays private while it is pending review.'}
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Close post composer"
                accessibilityRole="button"
                hitSlop={8}
                onPress={handleClose}
                style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
              >
                <Text accessibilityElementsHidden style={styles.closeGlyph}>×</Text>
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardDismissMode={resolveComposerKeyboardDismissMode()}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              testID="post-composer-scroll"
            >
              {draft.kind === null ? (
                <>
                  <View style={styles.tileGrid}>
                    <ContentTile
                      color={designTokens.colors.primary}
                      description="Text only"
                      label="Text post"
                      onPress={() => chooseKind('text')}
                      textColor={designTokens.colors.primaryStrong}
                    />
                    <ContentTile
                      color={designTokens.colors.primary}
                      description="Two to six choices"
                      label="Poll"
                      onPress={() => chooseKind('poll')}
                      textColor={designTokens.colors.primaryStrong}
                    />
                    <ContentTile
                      color={canAttachPhoto ? designTokens.colors.primary : '#F1F0F6'}
                      description={canAttachPhoto ? 'Add one JPEG, PNG, or WebP' : 'Live accounts only'}
                      disabled={!canAttachPhoto}
                      disabledHint="Photos need a signed-in account."
                      label="Photo"
                      onPress={() => {
                        chooseKind('text');
                        onAttachPhoto?.();
                      }}
                      textColor={canAttachPhoto ? designTokens.colors.primaryStrong : '#777482'}
                    />
                    <ContentTile
                      color="#F1F0F6"
                      description="Moderator-published"
                      disabled
                      disabledHint="Daily questions are published by campus moderators and appear in the feed with replies."
                      label="Daily question"
                      textColor="#777482"
                    />
                  </View>
                  <Text style={styles.safetyNote}>
                    Video, music and stories are paused until moderation is operational. Replies are open on approved posts.
                  </Text>
                </>
              ) : (
                <>
                  <Pressable
                    accessibilityLabel="Change post type"
                    accessibilityRole="button"
                    disabled={isSubmitting}
                    onPress={changeKind}
                    style={styles.changeTypeButton}
                  >
                    <Text style={styles.changeTypeText}>Change type</Text>
                  </Pressable>

                  <Text style={styles.fieldLabel}>{draft.kind === 'poll' ? 'Your question' : 'Caption'}</Text>
                  <TextInput
                    accessibilityHint={draft.kind === 'poll' ? 'Poll question, up to 500 characters.' : 'Text post, up to 1,000 characters.'}
                    accessibilityLabel={draft.kind === 'poll' ? 'Poll question' : 'Post text'}
                    editable={!isSubmitting}
                    maxLength={bodyLimit}
                    multiline={draft.kind === 'text'}
                    onChangeText={(body) => onDraftChange({ ...draft, body })}
                    placeholder={draft.kind === 'poll' ? 'Write a question for your campus…' : 'Write a short text post…'}
                    placeholderTextColor={designTokens.provisional.colors.mutedForeground}
                    returnKeyType="default"
                    style={[styles.bodyInput, draft.kind === 'poll' && styles.pollPromptInput]}
                    textAlignVertical="top"
                    value={draft.body}
                  />
                  <Text style={styles.counter}>{bodyCount}/{bodyLimit}</Text>

                  {draft.kind === 'text' && (photo || photoMessage) ? (
                    <View style={styles.photoSection}>
                      {photo ? (
                        <>
                          <Image
                            accessibilityIgnoresInvertColors
                            accessibilityLabel="Selected photo preview"
                            resizeMode="cover"
                            source={{ uri: photo.uri }}
                            style={styles.photoPreview}
                          />
                          <Pressable
                            accessibilityHint="Removes the photo from this post. Your text is kept."
                            accessibilityLabel="Remove photo"
                            accessibilityRole="button"
                            disabled={isSubmitting}
                            onPress={() => onRemovePhoto?.()}
                            style={styles.removePhotoButton}
                          >
                            <Text style={styles.changeTypeText}>Remove photo</Text>
                          </Pressable>
                        </>
                      ) : null}
                      {photoMessage ? (
                        <Text accessibilityRole="alert" style={styles.photoError}>{photoMessage}</Text>
                      ) : null}
                    </View>
                  ) : null}

                  {draft.kind === 'poll' ? (
                    <View style={styles.pollOptionsSection}>
                      <Text style={styles.fieldLabel}>Poll options</Text>
                      {draft.options.map((option, index) => (
                        <View key={`option-${index}`} style={styles.pollOptionRow}>
                          <TextInput
                            accessibilityLabel={`Poll option ${index + 1}`}
                            editable={!isSubmitting}
                            maxLength={80}
                            onChangeText={(value) => updateOption(index, value)}
                            placeholder={`Option ${index + 1}`}
                            placeholderTextColor={designTokens.provisional.colors.mutedForeground}
                            returnKeyType="next"
                            style={styles.optionInput}
                            value={option}
                          />
                          {draft.options.length > 2 ? (
                            <Pressable
                              accessibilityLabel={`Remove option ${index + 1}`}
                              accessibilityRole="button"
                              disabled={isSubmitting}
                              hitSlop={6}
                              onPress={() => onDraftChange({
                                ...draft,
                                options: draft.options.filter((_, optionIndex) => optionIndex !== index),
                              })}
                              style={styles.removeOption}
                            >
                              <Text accessibilityElementsHidden style={styles.removeOptionText}>×</Text>
                            </Pressable>
                          ) : null}
                        </View>
                      ))}
                      {draft.options.length < 6 ? (
                        <Pressable
                          accessibilityLabel="Add poll option"
                          accessibilityRole="button"
                          disabled={isSubmitting}
                          onPress={() => onDraftChange({ ...draft, options: [...draft.options, ''] })}
                          style={styles.addOptionButton}
                        >
                          <Text style={styles.addOptionText}>+ Add option</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}

                  <View style={styles.campusSection}>
                    <Text style={styles.fieldLabel}>Campus</Text>
                    <View style={styles.campusRow}>
                      <Text style={styles.campusCaption}>Added from your account</Text>
                      <CampusPill label={campusLabel ?? 'Campus set in onboarding'} />
                    </View>
                    <Text style={styles.helperText}>Campus posts are only shown to approved members from your campus.</Text>
                  </View>

                  <View style={styles.interestsSection}>
                    <View style={styles.sectionHeadingRow}>
                      <Text style={styles.fieldLabel}>Interest tags</Text>
                      <Text style={styles.selectionLimit}>Select up to 3</Text>
                    </View>
                    <View style={styles.interestGrid}>
                      {interests.map((interest) => (
                        <InterestChip
                          key={interest.slug}
                          disabled={isSubmitting || !draft.interestSlugs.includes(interest.slug) && draft.interestSlugs.length >= 3}
                          label={interest.label}
                          onPress={() => toggleInterest(interest.slug)}
                          selected={draft.interestSlugs.includes(interest.slug)}
                        />
                      ))}
                    </View>
                    <Text style={styles.helperText}>Interest tags are not published with this post yet.</Text>
                  </View>

                  <Pressable
                    accessibilityHint="Story sharing is paused until moderation is operational."
                    accessibilityLabel="Also share to my story, unavailable"
                    accessibilityRole="switch"
                    accessibilityState={{ checked: false, disabled: true }}
                    disabled
                    style={styles.storyRow}
                  >
                    <View style={styles.storyIcon}>
                      <Text accessibilityElementsHidden style={styles.storyIconText}>◌</Text>
                    </View>
                    <View style={styles.storyCopy}>
                      <Text style={styles.storyTitle}>Also share to my story</Text>
                      <Text style={styles.storyDescription}>Stories are paused</Text>
                    </View>
                    <View accessible={false} style={styles.switchTrack}>
                      <View style={styles.switchThumb} />
                    </View>
                  </Pressable>

                  <View style={styles.moderationNotice}>
                    <Text style={styles.moderationTitle}>{process.env.EXPO_PUBLIC_BACKEND_MODE !== 'supabase' && isDemo ? 'Local test feed' : 'Review before public visibility'}</Text>
                    <Text style={styles.moderationText}>
                      {process.env.EXPO_PUBLIC_BACKEND_MODE !== 'supabase' && isDemo ? 'Posts are visible only in this device’s test feed.' : draft.kind === 'poll'
                        ? 'Polls remain private until they are approved. Votes and totals are not shown while pending.'
                        : 'Text posts remain private until they are approved.'}
                    </Text>
                  </View>
                </>
              )}

              {draft.kind !== null && validationMessage ? (
                <Text accessibilityLiveRegion="polite" style={styles.validationMessage}>
                  {validationMessage}
                </Text>
              ) : null}

              {submissionError ? (
                <View accessibilityLiveRegion="assertive" style={styles.submissionError}>
                  <Text accessibilityRole="alert" style={styles.submissionErrorText}>{submissionError}</Text>
                  {submissionRetryable ? (
                    <Text style={styles.retryNote}>Your draft and retry key are kept. Retrying the same submission will not create a duplicate.</Text>
                  ) : null}
                </View>
              ) : null}

              {draft.kind !== null ? (
                <Button
                  disabled={!canSubmit}
                  loading={isSubmitting}
                  onPress={onSubmit}
                  testID="composer-submit-button"
                  variant="primary"
                >
                  {draft.idempotencyKey && submissionRetryable
                    ? 'Retry safely'
                    : draft.kind === 'poll'
                      ? 'Submit poll'
                      : 'Submit post'}
                </Button>
              ) : null}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: designTokens.colors.scrim,
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheetPosition: {
    justifyContent: 'flex-end',
    maxHeight: '94%',
  },
  sheet: {
    backgroundColor: designTokens.verified.colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '94%',
    paddingHorizontal: designTokens.spacing.xl,
    paddingTop: designTokens.spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: designTokens.colors.surfaceMuted,
    borderRadius: designTokens.radii.pill,
    height: 5,
    marginBottom: designTokens.spacing.md,
    width: 48,
  },
  sheetHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    justifyContent: 'space-between',
    marginBottom: designTokens.spacing.md,
  },
  sheetHeaderCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  title: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 18,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.large,
    height: designTokens.dimensions.iconButtonSize,
    justifyContent: 'center',
    width: designTokens.dimensions.iconButtonSize,
  },
  closeGlyph: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 27,
    lineHeight: 31,
  },
  scrollContent: {
    gap: designTokens.spacing.md,
    paddingBottom: designTokens.spacing.sm,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.md,
    justifyContent: 'space-between',
  },
  contentTile: {
    alignItems: 'center',
    borderRadius: designTokens.radii.card,
    flexBasis: '48%',
    flexGrow: 1,
    gap: designTokens.spacing.sm,
    justifyContent: 'center',
    minHeight: 132,
    paddingHorizontal: designTokens.spacing.sm,
    paddingVertical: designTokens.spacing.md,
  },
  contentTileDisabled: {
    opacity: 0.8,
  },
  contentTilePressed: {
    transform: [{ scale: 0.98 }],
  },
  tileIcon: {
    alignItems: 'center',
    borderRadius: designTokens.radii.large,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  tileIconText: {
    fontSize: 19,
    fontWeight: '800',
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  tileDescription: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  photoSection: {
    gap: designTokens.spacing.sm,
  },
  photoPreview: {
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.control,
    height: 200,
    width: '100%',
  },
  removePhotoButton: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
  },
  photoError: {
    color: designTokens.colors.danger,
    fontSize: 13,
  },
  disabledTileText: {
    color: designTokens.colors.mutedStrong,
  },
  safetyNote: {
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.control,
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
    padding: designTokens.spacing.md,
    textAlign: 'center',
  },
  changeTypeButton: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.xs,
  },
  changeTypeText: {
    color: designTokens.verified.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  fieldLabel: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '700',
  },
  bodyInput: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    color: designTokens.provisional.colors.foreground,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 130,
    paddingHorizontal: designTokens.spacing.md,
    paddingTop: designTokens.spacing.md,
  },
  pollPromptInput: {
    minHeight: 92,
  },
  counter: {
    alignSelf: 'flex-end',
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    marginTop: -6,
  },
  pollOptionsSection: {
    gap: designTokens.spacing.sm,
  },
  pollOptionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  optionInput: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    minHeight: 48,
    paddingHorizontal: designTokens.spacing.md,
  },
  removeOption: {
    alignItems: 'center',
    borderRadius: designTokens.radii.large,
    height: designTokens.dimensions.iconButtonSize,
    justifyContent: 'center',
    width: designTokens.dimensions.iconButtonSize,
  },
  removeOptionText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 24,
  },
  addOptionButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: designTokens.radii.control,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.sm,
  },
  addOptionText: {
    color: designTokens.verified.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  campusSection: {
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.card,
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.md,
  },
  campusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
    justifyContent: 'space-between',
  },
  campusCaption: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
  },
  helperText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    lineHeight: 16,
  },
  interestsSection: {
    gap: designTokens.spacing.sm,
  },
  sectionHeadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  selectionLimit: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
  },
  interestGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
  },
  storyRow: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    minHeight: 64,
    paddingHorizontal: designTokens.spacing.md,
  },
  storyIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.card,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  storyIconText: {
    color: designTokens.verified.colors.primary,
    fontSize: 20,
  },
  storyCopy: {
    flex: 1,
    gap: designTokens.spacing.xxs,
  },
  storyTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '600',
  },
  storyDescription: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
  },
  switchTrack: {
    backgroundColor: designTokens.colors.surfaceMuted,
    borderRadius: designTokens.radii.pill,
    height: 28,
    justifyContent: 'center',
    padding: designTokens.spacing.xs,
    width: 48,
  },
  switchThumb: {
    backgroundColor: designTokens.colors.surface,
    borderRadius: designTokens.radii.control,
    height: 22,
    width: 22,
  },
  moderationNotice: {
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.card,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.md,
  },
  moderationTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '700',
  },
  moderationText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
  },
  validationMessage: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
  },
  submissionError: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.md,
  },
  submissionErrorText: {
    color: designTokens.colors.dangerStrong,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  retryNote: {
    color: designTokens.colors.foreground,
    fontSize: 12,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.78,
  },
});
