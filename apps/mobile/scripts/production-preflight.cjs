#!/usr/bin/env node
const { Buffer } = require('node:buffer');
// Fail closed. This checks public build configuration, not hosted Auth or RLS.
const errors = [];
if (process.env.CONTEXT === 'production' && process.env.BRANCH !== 'main') errors.push('Netlify production deployments must build main');
if (process.env.EXPO_PUBLIC_BACKEND_MODE !== 'supabase') errors.push('EXPO_PUBLIC_BACKEND_MODE must be exactly supabase');
for (const key of ['EXPO_PUBLIC_DEMO_AUTH', 'EXPO_PUBLIC_ALLOW_PREVIEW_DEMO']) {
  if (Object.prototype.hasOwnProperty.call(process.env, key)) errors.push(`${key} must be unset (not even false or empty)`);
}
let url;
try { url = new URL(process.env.EXPO_PUBLIC_SUPABASE_URL || ''); } catch { /* invalid URL */ }
if (!url || url.protocol !== 'https:' || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.supabase\.co$/.test(url.hostname) || url.username || url.password || url.port || url.search || url.hash || !['', '/'].includes(url.pathname)) errors.push('A hosted Supabase HTTPS URL is required');
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
let publicKey = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
if (!publicKey) {
  try { const parts = key.split('.'); publicKey = parts.length === 3 && JSON.parse(Buffer.from(parts[1], 'base64url').toString()).role === 'anon'; } catch { /* invalid public key */ }
}
if (!publicKey) errors.push('A public Supabase publishable/anon key is required');
if (errors.length) { for (const message of errors) console.error(`Production preflight: ${message}`); process.exit(1); }
console.log('Production public configuration preflight passed; hosted policies and real-user safety are NOT verified.');
