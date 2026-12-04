#!/usr/bin/env node
/* global __dirname */
// Marker scan is a conservative release gate, not proof that every fixture or secret is absent.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../dist');
const markers = [/Preview Demo Mode/i, /Demo[A-Za-z]*Repository/, /DEMO_[A-Z0-9_]{3,}/, /demoRuntime/, /synthetic/i, /sample catalogue/i, /sample choice/i, /local demo/i, /test feed/i, /demo notices/i, /on-device demo/i, /this demo/i, /demo content/i, /demo-ugc-v1/, /demo-notice-/, /00000000-0000-4000-8000-0000000000[0-9a-f]{2}/, /synthetic account/i, /demoData/, /fixture/i, /local demo/i, /synthetic demo/i, /sample ideas only/i, /Study Sprint Circle/i, /DemoAuthRepository/, /DemoBackendRepository/, /DemoOnboardingRepository/, /DemoConnectionsRepository/, /DemoChatRepository/, /DemoSafetyRepository/, /DemoNotificationsRepository/, /DEMO_SESSION_KEY/];
let files = 0, jsFiles = 0, hits = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && /\.(?:js|html|json|map)$/i.test(entry.name)) {
      files++; if (/\.js$/i.test(entry.name)) jsFiles++;
      const data = fs.readFileSync(full, 'utf8');
      for (const marker of markers) if (marker.test(data)) { console.error(`Fixture/demo marker ${marker} in ${path.relative(root, full)}`); hits++; }
    }
  }
}
if (!fs.existsSync(root)) { console.error('Production export missing: apps/mobile/dist'); process.exit(1); }
walk(root);
if (!files || !jsFiles) { console.error('Production export has no JavaScript bundles to inspect'); process.exit(1); }
if (hits) { console.error(`Production bundle scan FAILED: ${hits} marker/file matches`); process.exit(1); }
console.log(`Production bundle marker scan passed (${files} files, ${jsFiles} JavaScript files); not a complete security scan.`);
