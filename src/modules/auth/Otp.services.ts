import argon from "argon2";
import crypto from "crypto";
import { OtpType } from "@prisma/client";
import { prisma } from "../../../prismaClient";
import { sendOtpEmail } from "../../services/MailService";
import { AppError } from "../../utils/AppError";

const EXPIRY_MS = 10 * 60 * 1000;
const COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

/**
 * Creates a code and emails it. The response and the cooldown are the same
 * whether or not the account exists, so this cannot be used to find accounts.
 */
const requestOtp = async (email: string, type: OtpType) => {
  await prisma.otp.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const recent = await prisma.otp.findFirst({
    where: {
      email,
      type,
      createdAt: { gt: new Date(Date.now() - COOLDOWN_MS) },
    },
  });
  if (recent) {
    throw new AppError(
      "Please wait 60 seconds before requesting another code.",
      429,
    );
  }

  const code = crypto.randomInt(100000, 1000000).toString();
  const codeHash = await argon.hash(code, {
    type: argon.argon2id,
    timeCost: 4,
    memoryCost: 19456,
  });

  await prisma.otp.deleteMany({ where: { email, type } });
  const record = await prisma.otp.create({
    data: { email, type, codeHash, expiresAt: new Date(Date.now() + EXPIRY_MS) },
  });

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });
  const shouldSend = type === "REGISTRATION" ? !user : Boolean(user);
  if (!shouldSend) return;

  try {
    await sendOtpEmail(email, code);
  } catch (error) {
    console.error("Could not send OTP email:", error);
    // Remove the code so the user can retry straight away.
    await prisma.otp.deleteMany({ where: { id: record.id } });
    throw new AppError("Could not send the verification email", 502);
  }
};

/** Checks a code, counting the attempt. Returns the record id. */
const checkOtp = async (email: string, type: OtpType, code: string) => {
  const record = await prisma.otp.findFirst({
    where: { email, type, expiresAt: { gt: new Date() } },
  });
  if (!record) {
    throw new AppError("OTP has expired or does not exist", 404);
  }

  // Count the attempt before checking, so parallel guesses cannot slip past.
  const { count } = await prisma.otp.updateMany({
    where: { id: record.id, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (count === 0) {
    throw new AppError("Too many attempts, request a new code", 429);
  }

  if (!(await argon.verify(record.codeHash, code))) {
    throw new AppError("OTP is not valid", 400);
  }
  return record.id;
};

/** Checks a code and uses it up. */
const consumeOtp = async (email: string, type: OtpType, code: string) => {
  const id = await checkOtp(email, type, code);
  const { count } = await prisma.otp.deleteMany({ where: { id } });
  if (count === 0) {
    throw new AppError("OTP has expired or does not exist", 404);
  }
};

const otpService = { requestOtp, checkOtp, consumeOtp };
export default otpService;
