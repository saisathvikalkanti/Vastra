import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import upload from "../middlewares/upload.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  getMyProfile,
  updateMyProfile,
  updateMyAvatar,
  deleteMyAvatar,
  requestMyEmailChange,
  verifyMyChangedEmail,
  cancelMyEmailChange,
  toggleMyActiveness,
  deleteMyAccount,
  getUserStats,
  getAllUsersAdmin,
  getUserByIdAdmin,
  updateUserRoleAdmin,
  toggleUserSuspensionAdmin,
  toggleUserActivenessAdmin,
  deleteUserByIdAdmin,
} from "../controllers/user.controller.js";
import {
  getMyProfileValidator,
  updateMyProfileValidator,
  requestMyEmailChangeValidator,
  verifyMyChangedEmailValidator,
  cancelMyEmailChangeValidator,
  toggleMyActivenessValidator,
  deleteMyAccountValidator,
  getUserStatsValidator,
  getAllUsersAdminValidator,
  getUserByIdAdminValidator,
  updateUserRoleAdminValidator,
  toggleUserSuspensionAdminValidator,
  toggleUserActivenessAdminValidator,
  deleteUserByIdAdminValidator,
} from "../validators/user.validator.js";

const userRoutes = Router();

// Admin-only routes (static paths first)
userRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getUserStatsValidator),
  getUserStats
);

userRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllUsersAdminValidator),
  getAllUsersAdmin
);

userRoutes.get(
  "/admin/:userId",
  authenticate,
  authorize("Admin"),
  validate(getUserByIdAdminValidator),
  getUserByIdAdmin
);

userRoutes.patch(
  "/admin/:userId/role",
  authenticate,
  authorize("Admin"),
  validate(updateUserRoleAdminValidator),
  updateUserRoleAdmin
);

userRoutes.patch(
  "/admin/:userId/toggle-suspension",
  authenticate,
  authorize("Admin"),
  validate(toggleUserSuspensionAdminValidator),
  toggleUserSuspensionAdmin
);

userRoutes.patch(
  "/admin/:userId/toggle-activeness",
  authenticate,
  authorize("Admin"),
  validate(toggleUserActivenessAdminValidator),
  toggleUserActivenessAdmin
);

userRoutes.delete(
  "/admin/:userId",
  authenticate,
  authorize("Admin"),
  validate(deleteUserByIdAdminValidator),
  deleteUserByIdAdmin
);

// Authenticated users (Customers & Admins)
userRoutes.get(
  "/profile",
  authenticate,
  validate(getMyProfileValidator),
  getMyProfile
);

userRoutes.patch(
  "/profile",
  authenticate,
  validate(updateMyProfileValidator),
  updateMyProfile
);

userRoutes.patch(
  "/avatar",
  authenticate,
  upload.single("avatar"),
  updateMyAvatar
);

userRoutes.delete("/avatar", authenticate, deleteMyAvatar);

userRoutes.post(
  "/request-email-change",
  authenticate,
  validate(requestMyEmailChangeValidator),
  requestMyEmailChange
);

userRoutes.post(
  "/verify-email-change/:token",
  authenticate,
  validate(verifyMyChangedEmailValidator),
  verifyMyChangedEmail
);

userRoutes.delete(
  "/cancel-email-change",
  authenticate,
  validate(cancelMyEmailChangeValidator),
  cancelMyEmailChange
);

userRoutes.patch(
  "/toggle-activeness",
  authenticate,
  validate(toggleMyActivenessValidator),
  toggleMyActiveness
);

userRoutes.delete(
  "/account",
  authenticate,
  validate(deleteMyAccountValidator),
  deleteMyAccount
);

export default userRoutes;
