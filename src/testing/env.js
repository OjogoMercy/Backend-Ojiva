// Tests delete every row, so they only ever run against TEST_DATABASE_URL.
require("dotenv").config({ quiet: true });

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) {
  throw new Error("Set TEST_DATABASE_URL to run the tests.");
}

const target = (value) => {
  const url = new URL(value);
  // Neon's pooled and direct hosts point at the same database.
  return `${url.hostname.replace("-pooler", "")}:${url.port}${url.pathname}`;
};
if (
  process.env.DATABASE_URL &&
  target(process.env.DATABASE_URL) === target(testUrl)
) {
  throw new Error("TEST_DATABASE_URL must not point at DATABASE_URL's database.");
}

process.env.DATABASE_URL = testUrl;
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256";
process.env.REQUIRE_EMAIL_VERIFICATION = "false";
// Never send real email from a test.
process.env.RESEND_API_KEY = "";
