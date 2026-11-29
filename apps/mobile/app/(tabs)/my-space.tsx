import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthFailure, useAuth } from '@/src/auth';
import { mapAuthError } from '@/src/auth/errors';
import { AppShell } from '@/src/components/AppShell';
import { Button } from '@/src/components/Button';
import { OfflineBanner } from '@/src/components/OfflineBanner';
import { designTokens } from '@/src/theme/tokens';

export default function MySpaceRoute() {
  const router = useRouter();
  const { mode, signOut, getMyProfile } = useAuth();
  const [profileReady, setProfileReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<AuthFailure | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void getMyProfile()
      .then(() => {
        if (isMounted) {
          setProfileReady(true);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setProfileError(mapAuthError(error, 'profile'));
        }
      })
      .finally(() => {
        if (isMounted) {
          setProfileLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [getMyProfile]);

  const handleSignOut = async () => {
    setSignOutError(null);
    setSigningOut(true);
    try {
      await signOut();
      router.replace('/');
    } catch (error) {
      setSignOutError(mapAuthError(error, 'sign-out').message);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <AppShell title="My Space" subtitle="Your private account">
      <View style={styles.content}>
        <View style={styles.accountCard}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Session active</Text>
          <Text style={styles.accountType}>
            {mode === 'demo' ? 'Synthetic local demo account' : 'Local Supabase account'}
          </Text>
          <Text style={styles.description}>
            {mode === 'demo'
              ? 'This development-only session contains no real student record. It is saved locally so you can leave and resume the demo.'
              : "Only the signed-in account's minimal profile row is requested. Database access is restricted by owner-only RLS."}
          </Text>
          <View accessibilityLiveRegion="polite" style={styles.profileStatus}>
            <Text style={styles.profileStatusText}>
              {profileLoading
                ? 'Loading private profile…'
                : profileError
                  ? profileError.message
                  : profileReady
                    ? mode === 'demo' ? 'Synthetic session restored; no database profile was read.' : 'Private profile row loaded.'
                    : 'Profile unavailable.'}
            </Text>
          </View>
          {profileError?.code === 'OFFLINE' ? <OfflineBanner isOffline message={profileError.message} /> : null}
          {profileError ? (
            <Button onPress={() => {
              setProfileError(null);
              setProfileLoading(true);
              void getMyProfile()
                .then(() => setProfileReady(true))
                .catch((error: unknown) => setProfileError(mapAuthError(error, 'profile')))
                .finally(() => setProfileLoading(false));
            }} variant="secondary">
              Retry profile load
            </Button>
          ) : null}
        </View>

        {signOutError ? <Text accessibilityRole="alert" style={styles.errorText}>{signOutError}</Text> : null}
        <Button loading={signingOut} onPress={() => void handleSignOut()} variant="secondary" testID="sign-out">
          Sign out
        </Button>
        <Text style={styles.footer}>Signing out clears the local session on this device. You can return to the welcome screen at any time.</Text>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    gap: 16,
  },
  accountCard: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.verified.colors.divider,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 18,
  },
  cardTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 21,
    fontWeight: '800',
  },
  accountType: {
    color: designTokens.verified.colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  description: {
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 22,
  },
  profileStatus: {
    backgroundColor: '#F5F3FA',
    borderRadius: 12,
    padding: 12,
  },
  profileStatusText: {
    color: designTokens.provisional.colors.foreground,
    lineHeight: 20,
  },
  errorText: {
    color: '#7B2430',
    lineHeight: 21,
  },
  footer: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
});
