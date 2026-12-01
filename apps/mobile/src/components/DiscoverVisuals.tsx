import {
  BookOpen,
  Check,
  CircleDot,
  Code2,
  Dice5,
  Flag,
  Leaf,
  MapPin,
  Music2,
  Palette,
  Sparkles,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { CommunityDiscoveryItem, InterestSlug } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { CampusPill } from '@/src/components/CampusPill';
import { SafeArtworkImage } from '@/src/components/SafeArtworkImage';
import { designTokens } from '@/src/theme/tokens';

const heroArtwork = require('../../assets/images/discover-campus-hero.jpg');
const studyMomentArtwork = require('../../assets/images/discover-moment-study.jpg');
const sportMomentArtwork = require('../../assets/images/discover-moment-sport.jpg');
const gardenMomentArtwork = require('../../assets/images/discover-moment-garden.jpg');

export function DiscoverHero({ compact = false }: { compact?: boolean }) {
  return (
    <View style={[styles.heroCard, compact && styles.heroCardCompact]}>
      <View style={styles.heroCopy}>
        <View style={styles.heroEyebrow}>
          <Sparkles color={designTokens.verified.colors.primary} size={14} strokeWidth={2.2} />
          <Text style={styles.heroEyebrowText}>CAMPUS CONNECTIONS</Text>
        </View>
        <Text accessibilityRole="header" style={[styles.heroTitle, compact && styles.heroTitleCompact]}>
          Find your campus community.
        </Text>
        <Text style={styles.heroDescription}>
          Shared interests, supportive groups, and small moments that bring a school closer.
        </Text>
        <View style={styles.heroCue}>
          <Check color={designTokens.verified.colors.primary} size={12} strokeWidth={2.6} />
          <Text style={styles.heroCueText}>Community first</Text>
        </View>
      </View>
      <SafeArtworkImage
        accessibilityLabel="Students and a teacher in school uniform standing in front of the Naalya S.S. Bweyogerere campus crest"
        fallbackColor="#DED6FF"
        source={heroArtwork}
        style={[styles.heroImage, compact && styles.heroImageCompact]}
        testID="discover-campus-hero-image"
      />
      <View accessible={false} pointerEvents="none" style={styles.heroAccent} />
    </View>
  );
}

type CampusFilterChipProps = {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export function CampusFilterChip({ label, selected, disabled = false, onPress }: CampusFilterChipProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityHint="Filters the community groups by campus"
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      focusable={!disabled}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.campusChip,
        selected && styles.campusChipSelected,
        disabled && styles.campusChipDisabled,
        focused && !disabled && styles.campusChipFocused,
        pressed && !disabled && styles.chipPressed,
      ]}
    >
      {selected ? <Check color={designTokens.verified.colors.white} size={15} strokeWidth={2.6} /> : null}
      <Text style={[styles.campusChipLabel, selected && styles.campusChipLabelSelected, disabled && styles.campusChipLabelDisabled]}>{label}</Text>
    </Pressable>
  );
}

type GroupPalette = {
  surface: string;
  accent: string;
  iconSurface: string;
};

const defaultPalette: GroupPalette = {
  surface: '#F1EEFF',
  accent: '#6745D7',
  iconSurface: '#E0D8FF',
};

const interestPalettes: Record<InterestSlug, GroupPalette> = {
  reading: { surface: '#F1EEFF', accent: '#6745D7', iconSurface: '#E0D8FF' },
  music: { surface: '#E8F7F1', accent: '#187968', iconSurface: '#CDEEE2' },
  football: { surface: '#FFF3E5', accent: '#A85A1B', iconSurface: '#FFE3C5' },
  art: { surface: '#FCECF1', accent: '#A43E62', iconSurface: '#F7D8E2' },
  coding: { surface: '#EAF0FF', accent: '#3A5DAF', iconSurface: '#D7E2FF' },
  environment: { surface: '#EAF6E8', accent: '#34714B', iconSurface: '#D4ECD3' },
  'study-skills': { surface: '#EAF5FA', accent: '#326D89', iconSurface: '#D3EAF3' },
  'board-games': { surface: '#FFF7E1', accent: '#8A6A1C', iconSurface: '#F7E8B7' },
};

const interestIcons: Record<InterestSlug, LucideIcon> = {
  reading: BookOpen,
  music: Music2,
  football: CircleDot,
  art: Palette,
  coding: Code2,
  environment: Leaf,
  'study-skills': BookOpen,
  'board-games': Dice5,
};

type GroupCardProps = {
  group: CommunityDiscoveryItem;
  campusLabel: string;
  interestLabels: Map<InterestSlug, string>;
  onReport: (group: CommunityDiscoveryItem) => void;
};

export function CommunityGroupCard({ group, campusLabel, interestLabels, onReport }: GroupCardProps) {
  const firstInterest = group.interestSlugs[0];
  const palette = firstInterest ? interestPalettes[firstInterest] ?? defaultPalette : defaultPalette;
  const InterestIcon = firstInterest ? interestIcons[firstInterest] ?? Sparkles : Sparkles;

  return (
    <View style={styles.groupCard}>
      <View style={[styles.groupArtwork, { backgroundColor: palette.surface }]}>
        <View style={[styles.groupIconBubble, { backgroundColor: palette.iconSurface }]}>
          <InterestIcon color={palette.accent} size={23} strokeWidth={1.9} />
        </View>
        <Pressable
          accessibilityHint="Opens community safety information. No report is sent from this sample listing."
          accessibilityLabel={`Report ${group.title}`}
          accessibilityRole="button"
          hitSlop={4}
          onPress={() => onReport(group)}
          style={({ pressed }) => [styles.reportButton, pressed && styles.chipPressed]}
          testID={`report-${group.id}`}
        >
          <Flag color={designTokens.provisional.colors.mutedForeground} size={17} strokeWidth={1.9} />
        </Pressable>
        <View style={[styles.groupArtworkBadge, { backgroundColor: palette.iconSurface }]}>
          <Text style={[styles.groupArtworkBadgeText, { color: palette.accent }]}>INTEREST GROUP</Text>
        </View>
        <View accessible={false} pointerEvents="none" style={[styles.groupArtworkOrb, { borderColor: palette.iconSurface }]} />
      </View>

      <View style={styles.groupCardBody}>
        <Text accessibilityRole="header" style={styles.groupTitle}>{group.title}</Text>
        <Text numberOfLines={3} style={styles.groupSummary}>{group.summary}</Text>
        <View style={styles.groupCampus}>
          <MapPin color={designTokens.verified.colors.primary} size={14} strokeWidth={2} />
          <CampusPill label={campusLabel} />
        </View>
        <View style={styles.groupTagRow}>
          {group.interestSlugs.map((slug) => (
            <Text key={slug} style={[styles.groupTag, { color: palette.accent, backgroundColor: palette.surface }]}>
              {interestLabels.get(slug) ?? slug.replaceAll('-', ' ')}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

type Moment = {
  title: string;
  description: string;
  category: string;
  accessibilityLabel: string;
  source: number;
  fallbackColor: string;
  id: string;
};

const campusMomentIdeas: readonly Moment[] = [
  {
    id: 'study',
    title: 'Study, side by side',
    description: 'A calm corner for shared focus.',
    category: 'READ & LEARN',
    accessibilityLabel: 'Three students in school uniform reading together at a library bookshelf',
    source: studyMomentArtwork,
    fallbackColor: '#E8DEFF',
  },
  {
    id: 'sport',
    title: 'Pitch-side energy',
    description: 'Friendly games and good team spirit.',
    category: 'MOVE TOGETHER',
    accessibilityLabel: 'School hockey team in black kit posing with their trophy and medals',
    source: sportMomentArtwork,
    fallbackColor: '#DCEFE0',
  },
  {
    id: 'garden',
    title: 'Grow something together',
    description: 'Small acts for a greener campus.',
    category: 'CARE FOR CAMPUS',
    accessibilityLabel: 'Illustrated campus garden with seedlings and a watering can',
    source: gardenMomentArtwork,
    fallbackColor: '#E5F3E6',
  },
];

export function CampusMoments() {
  return (
    <View style={styles.momentsSection}>
      <View style={styles.momentsHeading}>
        <View style={styles.momentsTitleGroup}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Campus moments</Text>
          <Text style={styles.sectionDescription}>Little ideas for doing more together.</Text>
        </View>
        <View style={styles.momentsIcon}>
          <Sparkles color={designTokens.verified.colors.primary} size={17} strokeWidth={2} />
        </View>
      </View>
      <Text style={styles.momentsDisclaimer}>
        Sample ideas only — not live posts or event listings.
      </Text>
      <ScrollView
        horizontal
        contentContainerStyle={styles.momentRow}
        showsHorizontalScrollIndicator={false}
      >
        {campusMomentIdeas.map((moment) => (
          <View key={moment.id} style={styles.momentCard} testID={`campus-moment-${moment.id}`}>
            <SafeArtworkImage
              accessibilityLabel={moment.accessibilityLabel}
              fallbackColor={moment.fallbackColor}
              source={moment.source}
              style={styles.momentImage}
              testID={`campus-moment-image-${moment.id}`}
            />
            <View style={styles.momentCardBody}>
              <Text style={styles.momentCategory}>{moment.category}</Text>
              <Text accessibilityRole="header" style={styles.momentTitle}>{moment.title}</Text>
              <Text style={styles.momentDescription}>{moment.description}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function DiscoverGroupSkeleton({ columns }: { columns: 1 | 2 }) {
  const cardsPerRow = columns === 1 ? 1 : 2;

  return (
    <View
      accessible
      accessibilityLabel="Loading community groups"
      accessibilityLiveRegion="polite"
      accessibilityRole="progressbar"
      style={styles.skeletonGroup}
      testID="discover-loading-state"
    >
      <View style={styles.skeletonGridRow}>
        {Array.from({ length: cardsPerRow }, (_, index) => (
          <View key={index} style={styles.skeletonCard}>
            <View style={styles.skeletonArtwork} />
            <View style={styles.skeletonLineLong} />
            <View style={styles.skeletonLineShort} />
            <View style={styles.skeletonPill} />
          </View>
        ))}
      </View>
      {columns === 2 ? (
        <View style={styles.skeletonGridRow}>
          {Array.from({ length: 2 }, (_, index) => (
            <View key={index} style={styles.skeletonCard}>
              <View style={styles.skeletonArtwork} />
              <View style={styles.skeletonLineLong} />
              <View style={styles.skeletonLineShort} />
              <View style={styles.skeletonPill} />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

type ReportInfoModalProps = {
  group: CommunityDiscoveryItem | null;
  reduceMotion: boolean;
  onClose: () => void;
};

export function ReportInfoModal({ group, reduceMotion, onClose }: ReportInfoModalProps) {
  return (
    <Modal
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
      transparent
      visible={group !== null}
    >
      <View style={styles.modalBackdrop}>
        <View
          accessibilityLabel="Community safety information"
          accessibilityViewIsModal
          style={styles.modalCard}
        >
          <View style={styles.modalIcon}>
            <Flag color="#A43E62" size={22} strokeWidth={2} />
          </View>
          <Text style={styles.modalEyebrow}>COMMUNITY SAFETY</Text>
          <Text accessibilityRole="header" style={styles.modalTitle}>Report this group</Text>
          {group ? <Text style={styles.modalGroupName}>{group.title}</Text> : null}
          <Text style={styles.modalDescription}>
            {group
              ? 'These are sample community listings. Reports cannot be submitted from this preview, and nothing has been sent.'
              : 'Reports cannot be submitted from this preview, and nothing has been sent.'}
          </Text>
          <Text style={styles.modalSupport}>
            If you have an immediate safety concern in a real community, speak with a trusted school safeguarding lead.
          </Text>
          <Button onPress={onClose} variant="secondary">Close</Button>
        </View>
      </View>
    </Modal>
  );
}

export function SectionCount({ count }: { count: number }) {
  return (
    <View accessible accessibilityLabel={`${count} groups loaded`} style={styles.countPill}>
      <Text style={styles.countText}>{count}</Text>
    </View>
  );
}

export function FilterLabel({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={styles.filterTitle}>{children}</Text>;
}

const styles = StyleSheet.create({
  heroCard: {
    alignItems: 'center',
    backgroundColor: '#F2EEFF',
    borderColor: '#E6DEFF',
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 194,
    overflow: 'hidden',
    padding: 15,
    position: 'relative',
  },
  heroCardCompact: {
    minHeight: 188,
    padding: 13,
  },
  heroCopy: {
    flex: 1,
    gap: 8,
    justifyContent: 'center',
    zIndex: 1,
  },
  heroEyebrow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  heroEyebrowText: {
    color: '#5F47B9',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.75,
  },
  heroTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.4,
    lineHeight: 28,
    maxWidth: 250,
  },
  heroTitleCompact: {
    fontSize: 21,
    lineHeight: 25,
  },
  heroDescription: {
    color: '#625E71',
    fontSize: 12,
    lineHeight: 17,
    maxWidth: 250,
  },
  heroCue: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.76)',
    borderColor: '#DED5FF',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    marginTop: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroCueText: {
    color: '#4F398E',
    fontSize: 11,
    fontWeight: '700',
  },
  heroImage: {
    borderColor: 'rgba(255,255,255,0.72)',
    borderRadius: 18,
    borderWidth: 2,
    flexShrink: 0,
    height: 142,
    width: 112,
    zIndex: 1,
  },
  heroImageCompact: {
    height: 128,
    width: 88,
  },
  heroAccent: {
    backgroundColor: 'rgba(255,255,255,0.28)',
    borderRadius: 999,
    height: 120,
    position: 'absolute',
    right: -52,
    top: -58,
    width: 120,
  },
  campusChip: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderColor: '#E4E0EB',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minHeight: designTokens.verified.dimensions.minimumTouchTarget,
    paddingHorizontal: 14,
  },
  campusChipSelected: {
    backgroundColor: designTokens.verified.colors.primary,
    borderColor: designTokens.verified.colors.primary,
    shadowColor: designTokens.verified.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 9,
    elevation: 2,
  },
  campusChipFocused: {
    borderColor: designTokens.provisional.colors.focusOutline,
    borderWidth: 2.5,
  },
  campusChipDisabled: {
    backgroundColor: designTokens.verified.colors.disabled,
    borderColor: '#E8E5ED',
    opacity: 0.72,
  },
  chipPressed: {
    opacity: 0.82,
  },
  campusChipLabel: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '600',
  },
  campusChipLabelSelected: {
    color: designTokens.verified.colors.white,
  },
  campusChipLabelDisabled: {
    color: designTokens.provisional.colors.mutedForeground,
  },
  groupCard: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: '#ECE9F1',
    borderRadius: 22,
    borderWidth: 1,
    flex: 1,
    gap: 10,
    minWidth: 0,
    overflow: 'hidden',
    padding: 10,
    shadowColor: '#271C4C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.055,
    shadowRadius: 12,
    elevation: 1,
  },
  groupArtwork: {
    alignItems: 'flex-start',
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 92,
    overflow: 'hidden',
    padding: 10,
    position: 'relative',
  },
  groupIconBubble: {
    alignItems: 'center',
    borderRadius: 15,
    height: 46,
    justifyContent: 'center',
    width: 46,
    zIndex: 1,
  },
  groupArtworkBadge: {
    borderRadius: 999,
    bottom: 9,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    position: 'absolute',
    zIndex: 1,
  },
  groupArtworkBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  reportButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderColor: 'rgba(21,19,41,0.07)',
    borderRadius: 999,
    borderWidth: 1,
    height: designTokens.verified.dimensions.minimumTouchTarget,
    justifyContent: 'center',
    width: designTokens.verified.dimensions.minimumTouchTarget,
    zIndex: 2,
  },
  groupArtworkOrb: {
    borderRadius: 999,
    borderWidth: 14,
    height: 94,
    opacity: 0.46,
    position: 'absolute',
    right: -25,
    top: -51,
    width: 94,
  },
  groupCardBody: {
    flexGrow: 1,
    gap: 7,
    paddingHorizontal: 3,
    paddingBottom: 3,
  },
  groupTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 20,
  },
  groupSummary: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
  },
  groupCampus: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 1,
  },
  groupTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 1,
  },
  groupTag: {
    borderRadius: 999,
    fontSize: 10,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  momentsSection: {
    gap: 8,
    marginTop: 4,
  },
  momentsHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  momentsTitleGroup: {
    gap: 2,
  },
  sectionTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionDescription: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
  },
  momentsIcon: {
    alignItems: 'center',
    backgroundColor: '#F1EDFF',
    borderRadius: 14,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  momentsDisclaimer: {
    color: '#767181',
    fontSize: 11,
    lineHeight: 16,
  },
  momentRow: {
    gap: 12,
    paddingRight: 2,
  },
  momentCard: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: '#ECE9F1',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    width: 188,
  },
  momentImage: {
    height: 116,
    width: '100%',
  },
  momentCardBody: {
    gap: 5,
    padding: 12,
  },
  momentCategory: {
    color: '#6C4CC6',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  momentTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
  },
  momentDescription: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    lineHeight: 16,
  },
  skeletonGroup: {
    gap: 12,
  },
  skeletonGridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  skeletonCard: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: '#ECE9F1',
    borderRadius: 20,
    borderWidth: 1,
    flex: 1,
    gap: 10,
    minHeight: 192,
    padding: 10,
  },
  skeletonArtwork: {
    backgroundColor: '#EEEAF6',
    borderRadius: 15,
    height: 78,
  },
  skeletonLineLong: {
    backgroundColor: '#EEEAF6',
    borderRadius: 8,
    height: 13,
    width: '78%',
  },
  skeletonLineShort: {
    backgroundColor: '#F2F0F6',
    borderRadius: 8,
    height: 11,
    width: '95%',
  },
  skeletonPill: {
    backgroundColor: '#F2F0F6',
    borderRadius: 999,
    height: 24,
    marginTop: 3,
    width: '58%',
  },
  countPill: {
    alignItems: 'center',
    backgroundColor: '#F1EDFF',
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 30,
    minWidth: 36,
    paddingHorizontal: 9,
  },
  countText: {
    color: '#5F47B9',
    fontSize: 12,
    fontWeight: '800',
  },
  filterTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 15,
    fontWeight: '800',
  },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(21,19,41,0.55)',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: '#E7E1F1',
    borderRadius: 26,
    borderWidth: 1,
    gap: 12,
    maxWidth: 440,
    padding: 22,
    width: '100%',
  },
  modalIcon: {
    alignItems: 'center',
    backgroundColor: '#FCECF1',
    borderRadius: 16,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  modalEyebrow: {
    color: '#A43E62',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  modalTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
  },
  modalGroupName: {
    color: '#5F47B9',
    fontSize: 14,
    fontWeight: '700',
  },
  modalDescription: {
    color: designTokens.provisional.colors.foreground,
    lineHeight: 21,
  },
  modalSupport: {
    backgroundColor: '#F7F5FB',
    borderRadius: 14,
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 19,
    overflow: 'hidden',
    padding: 12,
  },
});
