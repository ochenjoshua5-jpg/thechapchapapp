// The safety contact is public configuration (EXPO_PUBLIC_*), so it is never a secret. It is
// validated once here so Safety Centre and Settings always show the same address, or none.
const EMAIL_PATTERN = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function resolveSafetyContactEmail(value: string | undefined | null): string | null {
  const trimmed = value?.trim() ?? '';
  return EMAIL_PATTERN.test(trimmed) ? trimmed : null;
}

export const SAFETY_CONTACT_EMAIL = resolveSafetyContactEmail(process.env.EXPO_PUBLIC_SAFETY_EMAIL);
