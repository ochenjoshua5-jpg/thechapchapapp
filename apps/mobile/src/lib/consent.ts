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
  /** Human-facing reason when interaction is blocked. */
  readonly reason: 'not-consented' | 'version-stale' | null;
};

/**
 * Evaluate whether the current onboarding state clears the consent boundary.
 * Call this before rendering Discover, Feed composer, reactions, or any UGC surface.
 *
 * The server (save_my_onboarding_step security-definer RPC) is the source of
 * truth for consent. OnboardingState does not expose accepted_at or
 * withdrawn_at; a withdrawn user has consentState reset to 'pending' by the
 * server, so non-accepted is treated as not-consented.
 */
export function evaluateConsentBoundary(state: OnboardingState | null): ConsentBoundary {
  if (!state) {
    return {
      canInteract: false,
      version: null,
      reason: 'not-consented',
    };
  }

  const accepted = state.consentState === 'accepted';
  const versionMatches = state.consentVersion === CONSENT_VERSION;

  if (!accepted) {
    return {
      canInteract: false,
      version: state.consentVersion ?? null,
      reason: 'not-consented',
    };
  }

  if (!versionMatches) {
    return {
      canInteract: false,
      version: state.consentVersion ?? null,
      reason: 'version-stale',
    };
  }

  return {
    canInteract: true,
    version: state.consentVersion,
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
    default:
      return 'Please complete onboarding before using community features.';
  }
}
