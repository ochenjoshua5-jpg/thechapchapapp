import { Flag, LockKeyhole, ShieldCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/src/components/Button';
import { SafetyFailure } from '@/src/safety/errors';
import { backendRepository, safetyRepository } from '@/src/backend/runtime';
import type {
  SafetyReportCategory,
  SafetyRepository,
  SafetyTarget,
} from '@/src/safety/types';
import type { BackendMode } from '@/src/backend/types';

const reportReasons: { value: SafetyReportCategory; label: string; detail: string }[] = [
  { value: 'harassment', label: 'Harassment', detail: 'Repeated or targeted unwanted behaviour' },
  { value: 'bullying', label: 'Bullying', detail: 'Intimidation, humiliation, or coercion' },
  { value: 'inappropriate_content', label: 'Inappropriate content', detail: 'Content that does not belong in this community' },
  { value: 'spam', label: 'Spam', detail: 'Repeated or misleading promotion' },
  { value: 'impersonation', label: 'Impersonation', detail: 'Someone pretending to be another person' },
  { value: 'dangerous_content', label: 'Dangerous content', detail: 'Content that may put someone at risk' },
  { value: 'other', label: 'Something else', detail: 'Another concern not listed here' },
];

type ReportSheetProps = {
  visible: boolean;
  target: SafetyTarget | null;
  repository?: SafetyRepository;
  mode?: BackendMode;
  onClose: () => void;
  onSubmitted?: (blocked: boolean) => void;
};

export function ReportSheet({
  visible,
  target,
  repository = safetyRepository,
  mode = backendRepository.mode,
  onClose,
  onSubmitted,
}: ReportSheetProps) {
  const insets = useSafeAreaInsets();
  const [category, setCategory] = useState<SafetyReportCategory | null>(null);
  const [details, setDetails] = useState('');
  const [capabilityState, setCapabilityState] = useState<{ key: string; canBlock: boolean } | null>(null);
  const [blockSubject, setBlockSubject] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{ reportId: string; blocked: boolean } | null>(null);

  const targetKey = target ? `${target.type}:${target.id}` : '';
  const canBlock = target?.type === 'profile' || target?.type === 'post'
    ? true
    : capabilityState?.key === targetKey && capabilityState.canBlock;
  const checkingCapabilities = visible
    && target?.type === 'group'
    && capabilityState?.key !== targetKey;

  useEffect(() => {
    if (!visible || !target || target.type !== 'group') return undefined;
    let active = true;
    void repository.getTargetCapabilities(target)
      .then((capabilities) => {
        if (active) setCapabilityState({ key: targetKey, canBlock: capabilities.canBlock });
      })
      .catch(() => {
        if (active) setCapabilityState({ key: targetKey, canBlock: false });
      });
    return () => { active = false; };
  }, [repository, target, targetKey, visible]);

  const submit = async () => {
    if (!target || !category || isSubmitting) return;
    setIsSubmitting(true);
    setFailure(null);
    try {
      const result = await repository.createReport({
        target,
        category,
        details,
        blockSubject: canBlock && blockSubject,
      });
      setOutcome({ reportId: result.reportId, blocked: result.blocked });
      onSubmitted?.(result.blocked);
    } catch (error) {
      setFailure(error instanceof SafetyFailure
        ? error.message
        : 'Your report could not be saved. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetAndClose = () => {
    if (isSubmitting) return;
    setCategory(null);
    setDetails('');
    setBlockSubject(false);
    setOutcome(null);
    setFailure(null);
    onClose();
  };

  return (
    <Modal
      animationType="slide"
      onRequestClose={resetAndClose}
      presentationStyle="overFullScreen"
      transparent
      visible={visible}
    >
      <View style={styles.backdrop}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardArea} testID="report-keyboard-avoiding">
          <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]} testID="safety-report-sheet">
            <View style={styles.handle} />
            {outcome ? (
              <ScrollView contentContainerStyle={styles.outcomeContent} showsVerticalScrollIndicator={false}>
                <View style={styles.outcomeIcon}>
                  <ShieldCheck color="#287A65" size={26} strokeWidth={2.2} />
                </View>
                <Text style={styles.eyebrow}>SAFETY CENTRE</Text>
                <Text accessibilityRole="header" style={styles.title}>Report recorded</Text>
                <Text style={styles.outcomeStatus}>Status: Open</Text>
                <Text style={styles.body}>
                  Your report is private. The person you reported cannot see who sent it or your report details.
                </Text>
                {outcome.blocked ? (
                  <Text style={styles.outcomeBlock}>
                    The person is also blocked. Their content is filtered from Discover and Feed, and blocked connections are unavailable.
                  </Text>
                ) : null}
                <Text style={styles.disclaimer}>
                  Reports may not receive a response, and no response time is guaranteed. This is not an emergency service. For immediate danger, contact local emergency services or a trusted adult.
                </Text>
                {mode === 'demo' ? (
                  <Text style={styles.disclaimer}>Your report is saved only on this device and is not sent to a moderator.</Text>
                ) : null}
                <Button onPress={resetAndClose} variant="primary">Done</Button>
              </ScrollView>
            ) : (
              <ScrollView
                contentContainerStyle={styles.formContent}
                testID="report-form-scroll"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.headingRow}>
                  <View style={styles.iconCircle}><Flag color="#A43E62" size={22} strokeWidth={2.2} /></View>
                  <Pressable accessibilityRole="button" accessibilityLabel="Close report sheet" onPress={resetAndClose} style={styles.closeButton}>
                    <Text style={styles.closeText}>×</Text>
                  </Pressable>
                </View>
                <Text style={styles.eyebrow}>COMMUNITY SAFETY</Text>
                <Text accessibilityRole="header" style={styles.title}>Report {target?.label ?? 'this item'}</Text>
                <Text style={styles.body}>
                  Choose the reason that best describes the concern. Please do not include private contact, school ID, or emergency details.
                </Text>

                <View accessibilityRole="radiogroup" style={styles.reasonList}>
                  {reportReasons.map((reason) => {
                    const selected = category === reason.value;
                    return (
                      <Pressable
                        key={reason.value}
                        accessibilityLabel={`${reason.label}. ${reason.detail}`}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected, disabled: isSubmitting }}
                        disabled={isSubmitting}
                        onPress={() => setCategory(reason.value)}
                        style={[styles.reasonRow, selected && styles.reasonSelected]}
                        testID={`report-reason-${reason.value}`}
                      >
                        <View style={styles.reasonCopy}>
                          <Text style={[styles.reasonTitle, selected && styles.reasonTitleSelected]}>{reason.label}</Text>
                          <Text style={styles.reasonDetail}>{reason.detail}</Text>
                        </View>
                        <View style={[styles.radio, selected && styles.radioSelected]}>
                          {selected ? <View style={styles.radioDot} /> : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.detailsHeader}>
                  <Text style={styles.fieldLabel}>Additional details (optional)</Text>
                  <Text style={styles.characterCount}>{Array.from(details).length}/500</Text>
                </View>
                <TextInput
                  accessibilityLabel="Additional report details"
                  editable={!isSubmitting}
                  maxLength={500}
                  multiline
                  onChangeText={setDetails}
                  placeholder="Share only what is needed to explain the concern."
                  placeholderTextColor="#888391"
                  style={styles.detailsInput}
                  textAlignVertical="top"
                  value={details}
                />

                {checkingCapabilities ? (
                  <View style={styles.capabilityRow}>
                    <ActivityIndicator color="#7049D8" size="small" />
                    <Text style={styles.reasonDetail}>Checking block options…</Text>
                  </View>
                ) : canBlock ? (
                  <Pressable
                    accessibilityLabel="Also block this person"
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: blockSubject, disabled: isSubmitting }}
                    disabled={isSubmitting}
                    onPress={() => setBlockSubject((current) => !current)}
                    style={styles.blockOption}
                    testID="report-block-option"
                  >
                    <View style={[styles.checkbox, blockSubject && styles.checkboxSelected]}>
                      {blockSubject ? <Text style={styles.checkboxMark}>✓</Text> : null}
                    </View>
                    <View style={styles.reasonCopy}>
                      <Text style={styles.reasonTitle}>Also block this person</Text>
                      <Text style={styles.reasonDetail}>Their content will be filtered from Discover and Feed. Connections are cleared.</Text>
                    </View>
                  </Pressable>
                ) : null}

                <View style={styles.privacyNote}>
                  <LockKeyhole color="#5F47B9" size={17} />
                  <Text style={styles.privacyText}>Only you can see your report status. The person you report cannot see your identity or evidence.</Text>
                </View>
                <Text style={styles.disclaimer}>Reports may not receive a response, and no response time is guaranteed. This is not an emergency service. For immediate danger, contact local emergency services or a trusted adult.</Text>
                {mode === 'demo' ? <Text style={styles.disclaimer}>Your report is saved only on this device and is not sent to a moderator.</Text> : null}
                {failure ? <Text accessibilityRole="alert" style={styles.errorText}>{failure}</Text> : null}
                <Button
                  accessibilityLabel="Submit report"
                  disabled={!category || isSubmitting || checkingCapabilities}
                  loading={isSubmitting}
                  onPress={() => void submit()}
                  variant="primary"
                >
                  Submit report
                </Button>
                <Button disabled={isSubmitting} onPress={resetAndClose} variant="secondary">Cancel</Button>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardArea: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    backgroundColor: 'rgba(21, 19, 41, 0.48)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FBF9FF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '94%',
    minHeight: '58%',
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: '#D5D0DD',
    borderRadius: 99,
    height: 5,
    marginBottom: 14,
    marginTop: 10,
    width: 46,
  },
  formContent: {
    gap: 12,
    paddingBottom: 12,
  },
  outcomeContent: {
    alignItems: 'stretch',
    gap: 13,
    paddingBottom: 12,
  },
  headingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconCircle: {
    alignItems: 'center',
    backgroundColor: '#F9E8EF',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: '#F0EDF5',
    borderRadius: 21,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  closeText: {
    color: '#514B5A',
    fontSize: 28,
    lineHeight: 30,
  },
  outcomeIcon: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#E2F4EC',
    borderRadius: 30,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  eyebrow: {
    color: '#6848C5',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#211D2A',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
  },
  outcomeBlock: {
    backgroundColor: '#EAF5F0',
    borderColor: '#BDE2CF',
    borderRadius: 13,
    borderWidth: 1,
    color: '#226B55',
    fontSize: 12,
    lineHeight: 18,
    padding: 12,
  },
  outcomeStatus: {
    alignSelf: 'flex-start',
    backgroundColor: '#F1EDFF',
    borderRadius: 999,
    color: '#5635B5',
    fontSize: 12,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  body: {
    color: '#686473',
    fontSize: 13,
    lineHeight: 20,
  },
  reasonList: {
    gap: 7,
  },
  reasonRow: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#EAE6F1',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  reasonSelected: {
    backgroundColor: '#F5F1FF',
    borderColor: '#987BE8',
  },
  reasonCopy: {
    flex: 1,
    gap: 2,
  },
  reasonTitle: {
    color: '#292532',
    fontSize: 13,
    fontWeight: '700',
  },
  reasonTitleSelected: {
    color: '#5635B5',
  },
  reasonDetail: {
    color: '#75717E',
    fontSize: 11,
    lineHeight: 16,
  },
  radio: {
    alignItems: 'center',
    borderColor: '#A9A4B0',
    borderRadius: 10,
    borderWidth: 1.5,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  radioSelected: {
    borderColor: '#7049D8',
  },
  radioDot: {
    backgroundColor: '#7049D8',
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  detailsHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    color: '#292532',
    fontSize: 13,
    fontWeight: '700',
  },
  characterCount: {
    color: '#777280',
    fontSize: 11,
  },
  detailsInput: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E4DFEB',
    borderRadius: 14,
    borderWidth: 1,
    color: '#292532',
    fontSize: 14,
    minHeight: 90,
    padding: 12,
  },
  capabilityRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
    minHeight: 42,
  },
  blockOption: {
    alignItems: 'center',
    backgroundColor: '#F6F3FB',
    borderColor: '#E5E0EE',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 11,
    padding: 12,
  },
  checkbox: {
    alignItems: 'center',
    borderColor: '#898391',
    borderRadius: 5,
    borderWidth: 1.5,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  checkboxSelected: {
    backgroundColor: '#7049D8',
    borderColor: '#7049D8',
  },
  checkboxMark: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  privacyNote: {
    alignItems: 'flex-start',
    backgroundColor: '#F1EDFF',
    borderRadius: 13,
    flexDirection: 'row',
    gap: 9,
    padding: 12,
  },
  privacyText: {
    color: '#574688',
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  disclaimer: {
    color: '#706A7B',
    fontSize: 11,
    lineHeight: 17,
  },
  errorText: {
    backgroundColor: '#FFF0F2',
    borderColor: '#F2CDD4',
    borderRadius: 12,
    borderWidth: 1,
    color: '#842A3C',
    fontSize: 12,
    lineHeight: 18,
    padding: 11,
  },
});
