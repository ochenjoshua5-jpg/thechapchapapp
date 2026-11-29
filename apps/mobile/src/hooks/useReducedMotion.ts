import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Reads the system preference and follows live changes; unknown/error defaults to reduced motion. */
export function useReducedMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let isActive = true;
    let hasReceivedChange = false;

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      hasReceivedChange = true;
      setReduceMotion(enabled);
    });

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
