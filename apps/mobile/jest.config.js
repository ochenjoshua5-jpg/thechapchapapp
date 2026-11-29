module.exports = {
  preset: 'jest-expo',
  clearMocks: true,
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^lucide-react-native$': '<rootDir>/src/test/mocks/lucide-react-native.tsx',
  },
  testMatch: ['**/?(*.)+(test).[jt]s?(x)'],
};
