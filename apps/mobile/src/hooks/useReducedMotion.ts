import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Follows the operating-system preference; unknown or unavailable APIs default to reduced motion. */
export function useReducedMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let isActive = true;
    let hasReceivedChange = false;
    let subscription: ReturnType<typeof AccessibilityInfo.addEventListener> | undefined;

    try {
      subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
        hasReceivedChange = true;
        if (isActive) setReduceMotion(enabled);
      });
    } catch {
      // Keep the conservative reduced-motion default if event subscriptions are unavailable.
    }

    try {
      void Promise.resolve(AccessibilityInfo.isReduceMotionEnabled())
        .then((enabled) => {
          if (isActive && !hasReceivedChange && typeof enabled === 'boolean') {
            setReduceMotion(enabled);
          }
        })
        .catch(() => {
          if (isActive && !hasReceivedChange) {
            setReduceMotion(true);
          }
        });
    } catch {
      // Keep the conservative reduced-motion default when the platform API is unavailable.
    }

    return () => {
      isActive = false;
      subscription?.remove?.();
    };
  }, []);

  return reduceMotion;
}
