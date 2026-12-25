import { createHash, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { env } from "../config/env";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Every website visitor reaches us from the website's own server, so it sends each visitor's address.
 * Believed only with the shared key; otherwise anyone could invent addresses to escape the limits.
 */
const visitorKey = (req: Request) => {
  const visitor = req.get("X-Visitor-IP") ?? "";
  const isFromSite =
    env.siteKey !== "" &&
    timingSafeEqual(digest(req.get("X-Site-Key") ?? ""), digest(env.siteKey));
  const address = isFromSite && isIP(visitor) ? visitor : req.ip;
  return ipKeyGenerator(address ?? "");
};

const limiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    keyGenerator: visitorKey,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    // Tests send many requests from one address.
    skip: () => env.isTest && process.env.TEST_RATE_LIMIT !== "true",
    message: {
      status: "error",
      message: "Too many attempts, please try again later",
    },
  });

/** Guards password and code guessing. */
export const authLimiter = limiter(30);
/** Higher, because apps renew by themselves and refresh tokens cannot be guessed. */
export const refreshLimiter = limiter(300);
/** Guards email sending. */
export const otpRequestLimiter = limiter(5);
