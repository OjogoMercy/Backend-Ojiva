import { z } from "zod";
import { clearableString, email, requiredString } from "../../utils/validation";

const otpType = z.enum(["REGISTRATION", "RESET_PASSWORD"], {
  error: "Invalid OTP type provided",
});
const code = requiredString("Code", 6);
// The app's sign-up screen requires 6 characters.
const newPassword = z
  .string({ error: "Password is required" })
  .min(6, "Password must be at least 6 characters")
  .max(128, "Password is too long");
const password = z
  .string({ error: "Password is required" })
  .min(1, "Password is required")
  .max(128, "Password is too long");
const refreshToken = requiredString("Refresh token", 200);

export const registerSchema = z.object({
  userName: requiredString("User name"),
  email,
  password: newPassword,
  code: code.optional(),
});
export const loginSchema = z.object({ email, password });
export const requestOtpSchema = z.object({ email, type: otpType });
export const verifyOtpSchema = z.object({ email, type: otpType, code });
export const resetPasswordSchema = z.object({
  email,
  code,
  password: newPassword,
});
export const refreshSchema = z.object({ refreshToken });
export const updateProfileSchema = z
  .object({
    userName: requiredString("User name").optional(),
    phone: clearableString("Phone number", 30),
    email: email.optional(),
    // Needed only to change the email address.
    password: password.optional(),
    code: code.optional(),
  })
  .refine(
    ({ userName, phone, email }) =>
      [userName, phone, email].some((value) => value !== undefined),
    "Please provide at least one field to update",
  );
export const deleteAccountSchema = z.object({ password });
