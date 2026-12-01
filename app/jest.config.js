module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/*.test.js'],
  testTimeout: 30000, // first run may need to download the in-memory MongoDB binary
};
