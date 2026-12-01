// Explicit standalone entry for inspecting the blocked real-release foundation.
// It is not selected by the existing Expo Router preview or APK workflow.
import { registerRootComponent } from 'expo';

import { ReleaseUnavailable } from './ReleaseUnavailable';

registerRootComponent(ReleaseUnavailable);
