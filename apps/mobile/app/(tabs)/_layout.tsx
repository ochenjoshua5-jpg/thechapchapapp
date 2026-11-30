import {
  Flame,
  House,
  MessageCircle,
  UsersRound,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { Redirect, Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveProtectedRoute, useAuth } from '@/src/auth/AuthProvider';
import { AuthLoadingView } from '@/src/components/auth/AuthLoadingView';
import { OnboardingAccessGate } from '@/src/components/onboarding/OnboardingAccessGate';
import { TAB_BACK_BEHAVIOR, TAB_ROUTES, type TabRouteName } from '@/src/navigation/tabRoutes';
import { designTokens } from '@/src/theme/tokens';

const tabIcons: Record<TabRouteName, LucideIcon> = {
  index: House,
  discover: Flame,
  mukwanos: UsersRound,
  chats: MessageCircle,
  'my-space': UserRound,
};

function TabsNavigator() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, designTokens.verified.dimensions.safeAreaBottomPadding);

  // React Navigation retains visited tab route state; no unmount-on-blur behavior is enabled.
  return (
    <Tabs
      backBehavior={TAB_BACK_BEHAVIOR}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: designTokens.verified.colors.primary,
        tabBarInactiveTintColor: designTokens.verified.colors.navigationInactive,
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',
        tabBarItemStyle: { minHeight: designTokens.verified.dimensions.minimumTouchTarget },
        tabBarStyle: {
          height: designTokens.verified.dimensions.tabBarHeight + insets.bottom,
          paddingBottom: bottomPadding,
          borderTopColor: designTokens.verified.colors.divider,
          borderTopWidth: StyleSheet.hairlineWidth,
          backgroundColor: designTokens.verified.colors.white,
        },
      }}
    >
      {TAB_ROUTES.map(({ name, label }) => {
        const Icon = tabIcons[name];

        return (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title: label,
              tabBarAccessibilityLabel: label,
              tabBarButtonTestID: `tab-${name}`,
              tabBarIcon: ({ color, focused }) => (
                <Icon
                  color={color}
                  fill={focused ? color : 'none'}
                  size={designTokens.verified.dimensions.iconSize}
                  strokeWidth={focused ? 2.2 : 1.8}
                />
              ),
            }}
          />
        );
      })}
    </Tabs>
  );
}

export default function TabLayout() {
  const { status, session } = useAuth();
  const routeDecision = resolveProtectedRoute(status);

  if (routeDecision === 'loading' || !session && status === 'signed-in') {
    return <AuthLoadingView />;
  }
  if (routeDecision === 'redirect-to-welcome') {
    return <Redirect href="/" />;
  }

  return (
    <OnboardingAccessGate userId={session?.userId ?? ''}>
      <TabsNavigator />
    </OnboardingAccessGate>
  );
}
