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
  coverageThreshold: { global: { statements: 30, functions: 45, lines: 30, branches: 63 } },
  coverageDirectory: 'coverage/jest',
  coverageReporters: [
    'text',
    'text-summary',
    'html',
    'lcov',
    'json',
    'json-summary'
  ]
}
