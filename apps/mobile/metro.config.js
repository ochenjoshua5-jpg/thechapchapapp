// Metro entry for the mobile app. Production isolation: in a build that declares
// EXPO_PUBLIC_BACKEND_MODE=supabase, the demo runtime module resolves to an empty module,
// so no demo repository, fixture, or demo string enters the bundle graph.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const defaultResolveRequest = config.resolver.resolveRequest;

const DEMO_RUNTIME_MODULE = /(^@\/src\/backend\/demoRuntime$)|(\/src\/backend\/demoRuntime(\.[jt]sx?)?$)/;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (process.env.EXPO_PUBLIC_BACKEND_MODE === 'supabase' && DEMO_RUNTIME_MODULE.test(moduleName)) {
    return { type: 'empty' };
  }
  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
