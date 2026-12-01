# ADR-001: Audience and feature gates

- Status: **proposed — human sign-off required** (school, legal and safeguarding review).
- Audience: Naalya Schools community, including teens aged 13–19, across Bweyogerere, Namugongo and Lugazi.
- Decision: a teen-safe, non-romantic school-community pilot. Use synthetic, non-identifiable data until real-user access and safeguarding are approved. Campus is a community scope, not a precise location. Discover is for campus groups, interests and approved community content.

## Hard-off policy and proposed gate names

All entries below are OFF for minors. Names are reserved for a future server-authoritative policy; **these are not implemented feature flags**. The present prototype prevents exposure by not implementing the relevant real-user features, rather than by evaluating these names. Do not create an endpoint or UI that assumes these flags exist or can be switched on for minors.

| Prohibited feature | Reserved server gate |
|---|---|
| Romantic swipe, likes and matches | `romantic_swipe_like_match_enabled` |
| Super Nkusiimye | `super_nkusiimye_enabled` |
| Attractiveness or popularity scores | `attractiveness_popularity_scores_enabled` |
| Public profile visitor tracking | `public_profile_visitors_enabled` |
| Online-presence tracking | `online_presence_enabled` |
| Precise location sharing | `precise_location_sharing_enabled` |
| Stranger direct messages | `stranger_direct_messages_enabled` |
| Calls | `calls_enabled` |
| Public leaderboards | `public_leaderboards_enabled` |

The reserved `synthetic_person_swipe_prototype_enabled` gate is also OFF. Person-card swipe visuals may only be considered as a synthetic-data-only design prototype after a server-side false-by-default gate and access controls are implemented and tested; they must never be exposed to real users. No such prototype or server gate is implemented here.

Real-user chat is disabled by default under the reserved `real_user_chat_enabled` gate. It must not be enabled before school, legal and safeguarding approval of a staffed safety model and tested server authorization. The existing runtime selects `DisabledChatRepository` for non-demo modes; the synthetic demo has its own local-only chat. A UI gate is not server authorization. Real-user notifications are likewise disabled in the current runtime.

## Implementation and review boundaries

- Current code has no general-purpose server-side feature flag service. Before adding any gated server feature, implement authoritative default-deny enforcement and allow/deny tests, including minor-specific hard-off rules. A client flag cannot grant access.
- The existing verification workflow is pending-only. No school verification or verified badge is claimed.
- No real student photographs, IDs, phone numbers, exact birthdates, guardian information, schedules or locations belong in fixtures.
- The Drive folder **UI Screens (chapchapreq)** contains 44 PNG references, including `nav settings.png` and `screen mpa.png`. They are design references, not authorization to implement unsafe features: their visitor tracking, presence, romantic matches and swipe flows conflict with this decision.
- Human sign-off: **pending**. This document records the intended policy; it is not evidence of school, legal or safeguarding approval.

## Pattern references

Mastodon's instance-scoped community suggests a scoped community boundary; it does not substitute for campus authorization. Discourse's trust levels suggest explicit server-side permissions, not client-trusted roles. shadcn/ui and Radix primitives guide accessible control and focus states; Tailwind's tokens guide central design values. These are patterns only; no code or dependency was copied or added.
