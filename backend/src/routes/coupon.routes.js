import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  getAvailableCoupons,
  applyCouponPreview,
  getCouponStats,
  getAllCouponsAdmin,
  getCouponByIdAdmin,
  createCoupon,
  updateCoupon,
  toggleCouponStatus,
  deleteCoupon,
} from "../controllers/coupon.controller.js";
import {
  getAvailableCouponsValidator,
  applyCouponPreviewValidator,
  getCouponStatsValidator,
  getAllCouponsAdminValidator,
  getCouponByIdAdminValidator,
  createCouponValidator,
  updateCouponValidator,
  toggleCouponStatusValidator,
  deleteCouponValidator,
} from "../validators/coupon.validator.js";

const couponRoutes = Router();

// Admin-only routes (static paths first)
couponRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getCouponStatsValidator),
  getCouponStats
);

couponRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllCouponsAdminValidator),
  getAllCouponsAdmin
);

couponRoutes.get(
  "/admin/:couponId",
  authenticate,
  authorize("Admin"),
  validate(getCouponByIdAdminValidator),
  getCouponByIdAdmin
);

couponRoutes.post(
  "/",
  authenticate,
  authorize("Admin"),
  validate(createCouponValidator),
  createCoupon
);

couponRoutes.patch(
  "/:couponId",
  authenticate,
  authorize("Admin"),
  validate(updateCouponValidator),
  updateCoupon
);

couponRoutes.patch(
  "/:couponId/toggle-status",
  authenticate,
  authorize("Admin"),
  validate(toggleCouponStatusValidator),
  toggleCouponStatus
);

couponRoutes.delete(
  "/:couponId",
  authenticate,
  authorize("Admin"),
  validate(deleteCouponValidator),
  deleteCoupon
);

// Authenticated users (Customers & Admins)
couponRoutes.get(
  "/available",
  authenticate,
  validate(getAvailableCouponsValidator),
  getAvailableCoupons
);

couponRoutes.post(
  "/apply",
  authenticate,
  validate(applyCouponPreviewValidator),
  applyCouponPreview
);

export default couponRoutes;
