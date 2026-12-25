import jwt from "jsonwebtoken";
import argon from "argon2";
import crypto from "crypto";
import { prisma } from "../../../prismaClient";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import otpService from "./Otp.services";

const REFRESH_TOKEN_MS = 30 * 24 * 60 * 60 * 1000;
const PASSWORD_HASH_OPTIONS = {
  type: argon.argon2id,
  timeCost: 4,
  memoryCost: 65536,
  parallelism: 1,
};

// Verified when no account matches, so both failures take similar time.
const dummyHash = argon.hash("no-such-account", PASSWORD_HASH_OPTIONS);

const findByEmail = (email: string) =>
  prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });

const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

const issueTokens = async (userId: string, email: string) => {
  const token = jwt.sign({ userId, email }, env.jwtSecret, { expiresIn: "1d" });
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
    },
  });
  return { token, refreshToken };
};

const registerUser = async (
  userName: string,
  email: string,
  password: string,
  code?: string,
) => {
  if (env.requireEmailVerification) {
    if (!code) throw new AppError("Verification code is required", 400);
    await otpService.consumeOtp(email, "REGISTRATION", code);
  }
  if (await findByEmail(email)) {
    throw new AppError("This email already exists", 409);
  }
  await prisma.user.create({
    data: {
      userName,
      email,
      password: await argon.hash(password, PASSWORD_HASH_OPTIONS),
    },
  });
};

const loginUser = async (email: string, password: string) => {
  const user = await findByEmail(email);
  const match = await argon.verify(user?.password ?? (await dummyHash), password);
  if (!user || !match) {
    throw new AppError("Invalid email or password", 401);
  }

  await prisma.refreshToken.deleteMany({
    where: { userId: user.id, expiresAt: { lt: new Date() } },
  });
  const tokens = await issueTokens(user.id, user.email);
  return { ...tokens, userId: user.id, userName: user.userName };
};

/** Swaps a refresh token for a new pair; each token works only once. */
const refreshSession = async (refreshToken: string) => {
  const invalid = new AppError("Invalid or expired refresh token", 401);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(refreshToken) },
    include: { user: true },
  });
  if (!stored) throw invalid;

  const { count } = await prisma.refreshToken.deleteMany({
    where: { id: stored.id, expiresAt: { gt: new Date() } },
  });
  if (count === 0) throw invalid;

  return issueTokens(stored.user.id, stored.user.email);
};

const logout = async (refreshToken: string) => {
  await prisma.refreshToken.deleteMany({
    where: { tokenHash: hashToken(refreshToken) },
  });
};

const resetPassword = async (email: string, code: string, password: string) => {
  await otpService.consumeOtp(email, "RESET_PASSWORD", code);
  const user = await findByEmail(email);
  if (!user) throw new AppError("OTP has expired or does not exist", 404);

  await prisma.user.update({
    where: { id: user.id },
    data: { password: await argon.hash(password, PASSWORD_HASH_OPTIONS) },
  });
  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
};

const getUserProfile = async (userId: string) => {
  const profile = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      userName: true,
      id: true,
      email: true,
      phone: true,
      children: true,
    },
  });
  if (!profile) throw new AppError("User profile not found", 404);
  return profile;
};

type ProfileChanges = {
  userName?: string;
  phone?: string | null;
  email?: string;
  password?: string;
  code?: string;
};

/** Changing the sign-in email needs the password, and a code if verification is on. */
const updateProfile = async (
  userId: string,
  { userName, phone, email, password, code }: ProfileChanges,
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("User profile not found", 404);

  if (email && email !== user.email.toLowerCase()) {
    // 403, not 401: the app signs the user out on any 401.
    if (!password || !(await argon.verify(user.password, password))) {
      throw new AppError("Enter your current password to change your email", 403);
    }
    if (env.requireEmailVerification) {
      if (!code) throw new AppError("Verification code is required", 400);
      await otpService.consumeOtp(email, "REGISTRATION", code);
    }
    if (await findByEmail(email)) {
      throw new AppError("This email already exists", 409);
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: { userName, phone, email },
  });
  return getUserProfile(userId);
};

/** Removes the account; children and their records go with it. */
const deleteAccount = async (userId: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("User profile not found", 404);
  if (!(await argon.verify(user.password, password))) {
    // 403, not 401: the app signs the user out on any 401.
    throw new AppError("Incorrect password", 403);
  }
  await prisma.otp.deleteMany({
    where: { email: { equals: user.email, mode: "insensitive" } },
  });
  await prisma.user.delete({ where: { id: userId } });
};

const authService = {
  registerUser,
  loginUser,
  refreshSession,
  logout,
  resetPassword,
  getUserProfile,
  updateProfile,
  deleteAccount,
};
export default authService;
