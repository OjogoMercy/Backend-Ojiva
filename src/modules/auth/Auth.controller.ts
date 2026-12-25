import { Request, Response } from "express";
import { userIdOf } from "../../middleware/auth";
import authService from "./Auth.services";
import otpService from "./Otp.services";
import * as schemas from "./Auth.schemas";

const register = async (req: Request, res: Response) => {
  const { userName, email, password, code } = schemas.registerSchema.parse(
    req.body ?? {},
  );
  await authService.registerUser(userName, email, password, code);
  res.status(201).json({ message: "User registered successfully" });
};

const login = async (req: Request, res: Response) => {
  const { email, password } = schemas.loginSchema.parse(req.body ?? {});
  const session = await authService.loginUser(email, password);
  res.status(200).json({ message: "Login successful", ...session });
};

const refresh = async (req: Request, res: Response) => {
  const { refreshToken } = schemas.refreshSchema.parse(req.body ?? {});
  res.status(200).json(await authService.refreshSession(refreshToken));
};

const logout = async (req: Request, res: Response) => {
  const { refreshToken } = schemas.refreshSchema.parse(req.body ?? {});
  await authService.logout(refreshToken);
  res.status(204).send();
};

const profile = async (req: Request, res: Response) => {
  res.status(200).json({
    message: "User profile retrieved successfully",
    profile: await authService.getUserProfile(userIdOf(req)),
  });
};

const updateProfile = async (req: Request, res: Response) => {
  const changes = schemas.updateProfileSchema.parse(req.body ?? {});
  res.status(200).json({
    message: "Profile updated successfully",
    profile: await authService.updateProfile(userIdOf(req), changes),
  });
};

const deleteAccount = async (req: Request, res: Response) => {
  const { password } = schemas.deleteAccountSchema.parse(req.body ?? {});
  await authService.deleteAccount(userIdOf(req), password);
  res.status(204).send();
};

const requestOtp = async (req: Request, res: Response) => {
  const { email, type } = schemas.requestOtpSchema.parse(req.body ?? {});
  await otpService.requestOtp(email, type);
  res.status(200).json({
    success: true,
    message: "If the address is eligible, a verification code has been sent.",
  });
};

const verifyOtp = async (req: Request, res: Response) => {
  const { email, type, code } = schemas.verifyOtpSchema.parse(req.body ?? {});
  // Checks only; register and reset-password use the code up.
  await otpService.checkOtp(email, type, code);
  res.status(200).json({ success: true, message: "OTP verified successfully." });
};

const resetPassword = async (req: Request, res: Response) => {
  const { email, code, password } = schemas.resetPasswordSchema.parse(
    req.body ?? {},
  );
  await authService.resetPassword(email, code, password);
  res.status(200).json({ message: "Password reset successfully" });
};

const authController = {
  register,
  login,
  refresh,
  logout,
  profile,
  updateProfile,
  deleteAccount,
  requestOtp,
  verifyOtp,
  resetPassword,
};
export default authController;
