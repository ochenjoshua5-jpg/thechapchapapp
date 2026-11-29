import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

const browserStorage: KeyValueStorage = {
  async getItem(key) {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
  },
  async setItem(key, value) {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  },
  async removeItem(key) {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  },
};

const nativeSecureStorage: KeyValueStorage = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};

/** Supabase refresh tokens and the demo's non-secret session marker are persisted locally only. */
export const authStorage: KeyValueStorage = Platform.OS === 'web' ? browserStorage : nativeSecureStorage;
