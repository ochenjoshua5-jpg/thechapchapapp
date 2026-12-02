# ADR-001: Audience and feature gates

- Status: **owner direction updated; implementation and human sign-off pending** (legal, safeguarding and any applicable school review).
- Audience: the school's **17–20 cohort only**, confirmed by the owner; not every student in the school. A 17-year-old is a minor; 18–20-year-olds are adults. Neither age nor school membership is currently checked or established.
- Decision: no school or identity verification workflow is requested. This does not establish a reliable age band or exempt the app from applicable safeguards. How to limit access and protect 17-year-olds without verification requires product, legal and safeguarding review; it is not implemented. Do not present a checkbox as proof of age or guardian permission.
- The app remains non-romantic and uses synthetic, non-identifiable data until real-user access and safety operations are approved. Campus choices currently are fictional community scopes, not proof of membership or precise location. No school affiliation or partnership is assumed.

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

Real-user chat is disabled by default under the reserved `real_user_chat_enabled` gate. It must not be enabled before legal and safeguarding approval of a staffed safety model, tested server authorization and a reviewed method for separating 17-year-olds from adults; school approval is also required where applicable. The existing runtime selects `DisabledChatRepository` for non-demo modes; the synthetic demo has its own local-only chat. A UI gate is not server authorization. Real-user notifications are likewise disabled in the current runtime.

## Implementation and review boundaries

- Current code has no general-purpose server-side feature flag service. Before adding any gated server feature, implement authoritative default-deny enforcement and allow/deny tests, including minor-specific hard-off rules. A client flag cannot grant access.
- The existing verification workflow is pending-only. No school verification or verified badge is claimed.
- No real student photographs, IDs, phone numbers, exact birthdates, guardian information, schedules or locations belong in fixtures.
- The Drive folder **UI Screens (chapchapreq)** contains 44 PNG references, including `nav settings.png` and `screen mpa.png`. They are design references, not authorization to implement unsafe features: their visitor tracking, presence, romantic matches and swipe flows conflict with this decision.
- Human sign-off: **pending**. This document records the intended policy; it is not evidence of school, legal or safeguarding approval.

## Pattern references

Mastodon's instance-scoped community suggests a scoped community boundary; it does not substitute for campus authorization. Discourse's trust levels suggest explicit server-side permissions, not client-trusted roles. shadcn/ui and Radix primitives guide accessible control and focus states; Tailwind's tokens guide central design values. These are patterns only; no code or dependency was copied or added.
