module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  testPathIgnorePatterns: ['/node_modules/', '/frontend/', '/mobile/'],
  testTimeout: 30000, // first run may need to download the in-memory MongoDB binary
};