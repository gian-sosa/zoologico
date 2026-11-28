export default {
  testEnvironment: 'node',
  transform: {},
  testMatch: [
    '<rootDir>/tests/jest/**/*.test.mjs'
  ],
  collectCoverageFrom: [
    'server/app/**/*.mjs',
    'server/modules/**/*.mjs',
    'server/core/**/*.mjs',
    'shared/**/*.mjs'
  ],
  coverageProvider: 'v8',
  coverageDirectory: 'coverage',
  coverageReporters: [
    'text',
    'text-summary',
    'html',
    'lcov',
    'json-summary'
  ]
}