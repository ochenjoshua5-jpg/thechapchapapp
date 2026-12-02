import { FlatList } from 'react-native';

// Jest has no native layout engine; use RN's list to test behavior, not recycling/performance.
export const FlashList = FlatList;
