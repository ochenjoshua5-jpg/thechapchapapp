// Inspect ONLY the standalone blocked shell, not the Expo Router app or an APK.
/* global __dirname */
const { Buffer } = require('node:buffer');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chapchap-release-shell-'));
const bundlePath = path.join(directory, 'shell.bundle');
const mapPath = path.join(directory, 'shell.map');

function sourcesOf(map) {
  if (Array.isArray(map.sections)) return map.sections.flatMap((section) => sourcesOf(section.map));
  if (!Array.isArray(map.sources)) throw new Error('Unsupported or missing Metro source map');
  return map.sources;
}

try {
  const args = [
    require.resolve('expo/bin/cli'), 'export:embed', '--platform', 'android',
    '--entry-file', 'src/release/entry.ts', '--dev', 'false', '--minify', 'false',
    '--bundle-output', bundlePath, '--sourcemap-output', mapPath,
    '--assets-dest', path.join(directory, 'assets'), '--max-workers', '2',
  ];
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, EXPO_PUBLIC_BACKEND_MODE: 'demo', EXPO_PUBLIC_DEMO_AUTH: 'true', EXPO_PUBLIC_ALLOW_PREVIEW_DEMO: 'true' },
  });
  if (result.status !== 0) throw new Error(`Metro export failed (status ${result.status})`);
  const sources = sourcesOf(JSON.parse(fs.readFileSync(mapPath, 'utf8'))).map((s) => s.replaceAll('\\', '/').replace(/^\0/, ''));
  const appSources = sources.filter((source) => !source.includes('/node_modules/') && !source.startsWith('polyfill:') && !source.startsWith('shim:') && source !== '__prelude__');
  const allowed = new Set(['/src/release/entry.ts', '/src/release/ReleaseUnavailable.tsx']);
  if (appSources.length !== allowed.size || appSources.some((source) => !allowed.has(source))) {
    throw new Error(`Unexpected app modules in shell graph: ${JSON.stringify(appSources)}`);
  }
  const bundle = fs.readFileSync(bundlePath, 'utf8');
  for (const marker of ['chapchap.demo-session.v1', 'bweyogerere-study-sprint', 'namugongo-creative-corner']) {
    if (bundle.includes(marker)) throw new Error(`Unexpected fixture marker: ${marker}`);
  }
  if (!bundle.includes('ChapChap is not available yet')) throw new Error('Expected blocked-shell copy missing');
  console.log(`Blocked shell: ${sources.length} source-map entries, ${appSources.length} allowed app modules, ${Buffer.byteLength(bundle)} bundle bytes.`);
  console.log('Not an APK or proof about the default Expo Router entry, native assets or production readiness.');
} finally {
  fs.rmSync(directory, { recursive: true, force: true });
}
