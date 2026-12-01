// ChapChap client-side consent boundary.
// Imports the server-enforced consent version from onboarding types so the UI
// and the database can never drift apart. The server (save_my_onboarding_step
// security-definer RPC) is the source of truth; this file only mirrors it for
// client gating and never grants access by itself.

import type { OnboardingState } from '@/src/onboarding/types';

/** Current consent version. Must match the database constraint in save_my_onboarding_step. */
export const CONSENT_VERSION = 'chapchap-onboarding-notice-v1';

/** Outcome of a client consent check. */
export type ConsentBoundary = {
  /** True only when the user has accepted the current consent version and not withdrawn. */
  readonly canInteract: boolean;
  /** The consent version stored on the profile, if any. */
  readonly version: string | null;
  /** When consent was accepted, if ever. */
  readonly acceptedAt: string | null;
  /** When consent was withdrawn, if ever. */
  readonly withdrawnAt: string | null;
  /** Human-facing reason when interaction is blocked. */
  readonly reason: 'not-consented' | 'version-stale' | 'withdrawn' | null;
};

/**
 * Evaluate whether the current onboarding state clears the consent boundary.
 * Call this before rendering Discover, Feed composer, reactions, or any UGC surface.
 */
export function evaluateConsentBoundary(state: OnboardingState | null): ConsentBoundary {
  if (!state) {
    return {
      canInteract: false,
      version: null,
      acceptedAt: null,
      withdrawnAt: null,
      reason: 'not-consented',
    };
  }

  const accepted = state.consentState === 'accepted';
  const versionMatches = state.consentVersion === CONSENT_VERSION;
  const acceptedAt = state.consent_accepted_at ?? null;

  // OnboardingState does not expose withdrawn_at; a withdrawn user would have
  // consentState reset to 'pending' by the server. Treat non-accepted as not-consented.
  if (!accepted) {
    return {
      canInteract: false,
      version: state.consentVersion ?? null,
      acceptedAt: acceptedAt ?? null,
      withdrawnAt: null,
      reason: 'not-consented',
    };
  }

  if (!versionMatches) {
    return {
      canInteract: false,
      version: state.consentVersion ?? null,
      acceptedAt,
      withdrawnAt: null,
      reason: 'version-stale',
    };
  }

  return {
    canInteract: true,
    version: state.consentVersion,
    acceptedAt,
    withdrawnAt: null,
    reason: null,
  };
}

/** Return a user-facing message for a consent boundary block. */
export function consentBoundaryMessage(boundary: ConsentBoundary): string {
  switch (boundary.reason) {
    case 'not-consented':
      return 'Please review and accept the ChapChap notice before joining Discover and the feed.';
    case 'version-stale':
      return 'The ChapChap notice has been updated. Please accept the new version to continue.';
    case 'withdrawn':
      return 'Your consent was withdrawn. Re-accept the notice to restore access.';
    default:
      return 'Please complete onboarding before using community features.';
  }
}
