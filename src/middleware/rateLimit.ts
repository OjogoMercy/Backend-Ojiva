import { rateLimit } from "express-rate-limit";
import { env } from "../config/env";

const limiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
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
/** Guards email sending. */
export const otpRequestLimiter = limiter(5);
