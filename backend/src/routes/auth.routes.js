import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import upload from "../middlewares/upload.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  register,
  verifyEmail,
  resendEmailVerification,
  login,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  logout,
  changePassword,
} from "../controllers/auth.controller.js";
import {
  registerValidator,
  verifyEmailValidator,
  resendEmailVerificationValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  getCurrentUserValidator,
  changePasswordValidator,
} from "../validators/auth.validator.js";

const authRoutes = Router();

// Public routes
authRoutes.post(
  "/register",
  upload.single("avatar"),
  validate(registerValidator),
  register,
);

authRoutes.post(
  "/verify-email/:token",
  validate(verifyEmailValidator),
  verifyEmail,
);

authRoutes.post(
  "/resend-verification",
  validate(resendEmailVerificationValidator),
  resendEmailVerification,
);

authRoutes.post("/login", validate(loginValidator), login);

authRoutes.post(
  "/forgot-password",
  validate(forgotPasswordValidator),
  forgotPassword,
);

authRoutes.post(
  "/reset-password/:token",
  validate(resetPasswordValidator),
  resetPassword,
);

// Authenticated routes
authRoutes.get(
  "/me",
  authenticate,
  validate(getCurrentUserValidator),
  getCurrentUser,
);

authRoutes.post("/logout", authenticate, logout);

authRoutes.patch(
  "/change-password",
  authenticate,
  validate(changePasswordValidator),
  changePassword,
);

export default authRoutes;
