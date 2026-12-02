module.exports = {
  preset: 'jest-expo',
  clearMocks: true,
  setupFiles: ['<rootDir>/src/test/setup-storage.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^@shopify/flash-list$': '<rootDir>/src/test/mocks/flash-list.tsx',
    '^lucide-react-native$': '<rootDir>/src/test/mocks/lucide-react-native.tsx',
  },
  testMatch: ['**/?(*.)+(test).[jt]s?(x)'],
};
