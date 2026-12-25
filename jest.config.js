module.exports = {
  testEnvironment: "node",
  testTimeout: 30000,
  // Runs before any application code, so it can swap the database first.
  setupFiles: ["./src/testing/env.js"],
  setupFilesAfterEnv: ["./src/testing/setup.js"],
  testMatch: ["**/src/testing/**/*.test.js"],
};
