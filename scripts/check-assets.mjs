#!/usr/bin/env node
/**
 * ChapChap image-asset checker.
 *
 * Verifies that every bundled image referenced by the app exists, has the
 * expected format and dimensions, and stays inside the size budget. Run it
 * after swapping any file in apps/mobile/assets/images/.
 *
 *   node scripts/check-assets.mjs
 *
 * Exit code 1 = something is broken (missing file, wrong format, wrong size).
 * Exit code 0 = usable; warnings above are advisory.
 *
 * No dependencies: PNG/JPEG headers are parsed by hand.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mobileRoot = join(repoRoot, 'apps', 'mobile');
const imageDir = join(mobileRoot, 'assets', 'images');

const KB = 1024;

/**
 * Rules per asset. `exact` means the dimensions must match exactly; otherwise
 * `minW` / `ratio` are the constraints.
 */
const RULES = [
  {
    name: 'icon.png',
    role: 'App icon (iOS + fallback Android)',
    format: 'png',
    exact: [1024, 1024],
    maxKB: 1024,
    hint: 'Square, no transparency, 1024x1024.',
  },
  {
    name: 'splash-icon.png',
    role: 'Splash screen mark',
    format: 'png',
    exact: [1024, 1024],
    maxKB: 512,
    hint: 'Square 1024x1024; shown with resizeMode "contain" on a white background, so keep the mark centred with generous padding.',
  },
  {
    name: 'favicon.png',
    role: 'Web favicon',
    format: 'png',
    exact: [48, 48],
    maxKB: 64,
    hint: '48x48.',
  },
  {
    name: 'android-icon-foreground.png',
    role: 'Android adaptive icon, foreground layer',
    format: 'png',
    exact: [512, 512],
    maxKB: 512,
    hint: '512x512 transparent PNG. Android crops it to a circle/squircle, so keep the mark inside the middle ~66% safe zone.',
  },
  {
    name: 'android-icon-background.png',
    role: 'Android adaptive icon, background layer',
    format: 'png',
    exact: [512, 512],
    maxKB: 512,
    hint: '512x512 opaque PNG (usually a flat brand colour).',
  },
  {
    name: 'android-icon-monochrome.png',
    role: 'Android themed icon (monochrome layer)',
    format: 'png',
    exact: [432, 432],
    maxKB: 256,
    hint: '432x432 PNG, single-colour silhouette on transparency.',
  },
  {
    name: 'discover-campus-hero.jpg',
    role: 'Discover screen hero artwork',
    format: 'jpeg',
    minW: 640,
    ratioRange: [0.65, 1.6],
    maxKB: 400,
    hint: 'Rendered in a ~112x142 portrait slot, so a portrait file (~0.8) shows uncropped. A landscape 3:2 photo also works if the subject sits in the middle third, because cover-cropping will trim the sides.',
  },
  {
    name: 'discover-moment-study.jpg',
    role: 'Campus moment: study',
    format: 'jpeg',
    minW: 600,
    ratioRange: [0.95, 1.75],
    maxKB: 300,
    hint: 'Rendered in a 188x116 landscape slot (~1.62). A matching landscape file shows uncropped; a square file works if the subject sits in the middle band.',
  },
  {
    name: 'discover-moment-sport.jpg',
    role: 'Campus moment: sport',
    format: 'jpeg',
    minW: 600,
    ratioRange: [0.95, 1.75],
    maxKB: 300,
    hint: 'Rendered in a 188x116 landscape slot (~1.62). A matching landscape file shows uncropped; a square file works if the subject sits in the middle band.',
  },
  {
    name: 'discover-moment-garden.jpg',
    role: 'Campus moment: garden',
    format: 'jpeg',
    minW: 600,
    ratioRange: [0.95, 1.75],
    maxKB: 300,
    hint: 'Rendered in a 188x116 landscape slot (~1.62). A matching landscape file shows uncropped; a square file works if the subject sits in the middle band.',
  },
];

const errors = [];
const warnings = [];
const notes = [];

function fail(message) {
  errors.push(message);
}

function warn(message) {
  warnings.push(message);
}

/* ------------------------------------------------------------------ */
/* Minimal header parsers                                              */
/* ------------------------------------------------------------------ */

function detectFormat(buffer) {
  if (buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47) return 'png';
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) return 'jpeg';
  if (buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buffer.length > 6 && ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))) return 'gif';
  return 'unknown';
}

function pngDimensions(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function jpegDimensions(buffer) {
  let offset = 2;
  while (offset < buffer.length - 9) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    const isStartOfFrame =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isStartOfFrame) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      offset += 2;
      continue;
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2) break;
    offset += 2 + segmentLength;
  }
  return null;
}

function readDimensions(path, buffer, format) {
  if (format === 'png') return pngDimensions(buffer);
  if (format === 'jpeg') return jpegDimensions(buffer);
  return null;
}

function formatKB(bytes) {
  return `${(bytes / KB).toFixed(0)} KB`;
}

/* ------------------------------------------------------------------ */
/* Check declared asset files                                          */
/* ------------------------------------------------------------------ */

console.log('ChapChap asset check\n');

for (const rule of RULES) {
  const path = join(imageDir, rule.name);

  let buffer;
  try {
    buffer = readFileSync(path);
  } catch {
    fail(`${rule.name} is missing — ${rule.role}. ${rule.hint}`);
    continue;
  }

  const bytes = statSync(path).size;
  const format = detectFormat(buffer);

  if (format !== rule.format) {
    fail(`${rule.name} is ${format.toUpperCase()}, expected ${rule.format.toUpperCase()}. Re-export it in the right format.`);
    continue;
  }

  const size = readDimensions(path, buffer, format);
  if (!size) {
    fail(`${rule.name} could not be decoded — is the file truncated or corrupted?`);
    continue;
  }

  const { width, height } = size;

  if (rule.exact) {
    const [expectedW, expectedH] = rule.exact;
    if (width !== expectedW || height !== expectedH) {
      fail(`${rule.name} is ${width}x${height}, expected exactly ${expectedW}x${expectedH}. ${rule.hint}`);
    }
  } else {
    if (rule.minW && width < rule.minW) {
      warn(`${rule.name} is only ${width}px wide (recommended >= ${rule.minW}px) — it may look soft on high-density screens.`);
    }
    if (rule.ratioRange) {
      const ratio = width / height;
      const [minRatio, maxRatio] = rule.ratioRange;
      if (ratio < minRatio || ratio > maxRatio) {
        fail(
          `${rule.name} has aspect ratio ${ratio.toFixed(2)}:1, outside the usable ${minRatio}-${maxRatio} range. ` +
            `Wrong shape means the plate crops badly. ${rule.hint}`,
        );
      }
    }
  }

  if (bytes > rule.maxKB * KB) {
    warn(`${rule.name} is ${formatKB(bytes)} — over the ${rule.maxKB} KB budget. Compress it (squoosh.app) before committing.`);
  }

  console.log(
    `  ok  ${rule.name.padEnd(32)} ${`${width}x${height}`.padEnd(11)} ${formatKB(bytes).padStart(8)}  ${rule.role}`,
  );
}

/* ------------------------------------------------------------------ */
/* Check require() references still resolve                            */
/* ------------------------------------------------------------------ */

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const requirePattern = /require\(\s*['"]([^'"]*assets\/images\/[^'"]+)['"]\s*\)/g;
let referenceCount = 0;

for (const file of walk(join(mobileRoot, 'src')).concat(walk(join(mobileRoot, 'app')))) {
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(requirePattern)) {
    referenceCount += 1;
    const target = resolve(dirname(file), match[1]);
    try {
      statSync(target);
    } catch {
      fail(
        `${relative(repoRoot, file)} requires ${match[1]}, which does not exist. ` +
          'If you renamed an image, update the require() path too.',
      );
    }
  }
}

/* ------------------------------------------------------------------ */
/* Check app.json references                                           */
/* ------------------------------------------------------------------ */

const appJson = JSON.parse(readFileSync(join(mobileRoot, 'app.json'), 'utf8'));
const expo = appJson.expo ?? {};
const declaredPaths = [
  expo.icon,
  expo.android?.adaptiveIcon?.foregroundImage,
  expo.android?.adaptiveIcon?.backgroundImage,
  expo.android?.adaptiveIcon?.monochromeImage,
  expo.web?.favicon,
];

for (const plugin of expo.plugins ?? []) {
  if (Array.isArray(plugin) && plugin[0] === 'expo-splash-screen' && plugin[1]?.image) {
    declaredPaths.push(plugin[1].image);
  }
}

for (const declared of declaredPaths) {
  if (!declared) {
    fail('app.json is missing an expected icon/splash/favicon path.');
    continue;
  }
  try {
    statSync(resolve(mobileRoot, declared));
  } catch {
    fail(`app.json points at ${declared}, but that file does not exist.`);
  }
}

/* ------------------------------------------------------------------ */
/* Accessibility-label reminder                                        */
/* ------------------------------------------------------------------ */

const visuals = readFileSync(join(mobileRoot, 'src', 'components', 'DiscoverVisuals.tsx'), 'utf8');
if (/accessibilityLabel="Illustrated/.test(visuals)) {
  notes.push(
    'DiscoverVisuals.tsx still describes its artwork as "Illustrated ...". ' +
      'If you swap in photographs, update those accessibility labels (and the matching expectation in DiscoverScreen.test.tsx).',
  );
}

/* ------------------------------------------------------------------ */
/* Report                                                             */
/* ------------------------------------------------------------------ */

console.log('');
if (notes.length) {
  for (const note of notes) console.log(`note: ${note}`);
  console.log('');
}

console.log(`${referenceCount} require() image reference(s) checked.`);

if (warnings.length) {
  console.log('');
  for (const warning of warnings) console.log(`warn: ${warning}`);
}

if (errors.length) {
  console.log('');
  for (const error of errors) console.log(`FAIL: ${error}`);
  console.log(`\n${errors.length} problem(s) found. Fix them before committing.`);
  process.exit(1);
}

console.log(warnings.length ? '\nPassed with warnings.' : '\nAll image assets look good.');
