import { Router } from "express";
import authController from "./Auth.controller";
import { verifyToken } from "../../middleware/auth";
import {
  authLimiter,
  otpRequestLimiter,
  refreshLimiter,
} from "../../middleware/rateLimit";

const router = Router();

router.post("/register", authLimiter, authController.register);
router.post("/login", authLimiter, authController.login);
router.post("/refresh", refreshLimiter, authController.refresh);
router.post("/logout", authController.logout);
router.post("/requestOtp", otpRequestLimiter, authController.requestOtp);
router.post("/verifyOtp", authLimiter, authController.verifyOtp);
router.post("/reset-password", authLimiter, authController.resetPassword);
router.get("/profile", verifyToken, authController.profile);
router.patch("/profile", verifyToken, authLimiter, authController.updateProfile);
router.delete("/profile", verifyToken, authLimiter, authController.deleteAccount);

export default router;
