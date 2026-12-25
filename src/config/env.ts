import "dotenv/config";

const required = ["DATABASE_URL", "JWT_SECRET"] as const;
const missing = required.filter((name) => !process.env[name]);
if (missing.length > 0) {
  throw new Error(`Missing environment variables: ${missing.join(", ")}`);
}

const jwtSecret = process.env.JWT_SECRET as string;
if (jwtSecret.length < 32 && process.env.NODE_ENV === "production") {
  console.warn("JWT_SECRET is shorter than 32 characters; use a longer one.");
}

const siteKey = process.env.SITE_KEY;
if (siteKey && siteKey.length < 32 && process.env.NODE_ENV === "production") {
  console.warn("SITE_KEY is shorter than 32 characters; use a longer one.");
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  isTest: process.env.NODE_ENV === "test",
  databaseUrl: process.env.DATABASE_URL as string,
  jwtSecret,
  resendApiKey: process.env.RESEND_API_KEY,
  mailFrom: process.env.MAIL_FROM || "onboarding@resend.dev",
  /** When true, POST /register needs a code from POST /requestOtp. */
  requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION === "true",
  /** Comma-separated browser origins. Native apps do not need CORS. */
  corsOrigins: (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  /** Number of reverse proxies in front of the server (for client IPs). */
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  /** Shared with the website's server, so it can say which visitor a request is for. */
  siteKey: siteKey || "",
};
