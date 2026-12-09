import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  getProductReviews,
  createReview,
  getAllMyReviews,
  updateMyReview,
  deleteMyReview,
  getReviewStats,
  getAllReviewsAdmin,
  getReviewByIdAdmin,
  toggleReviewApprovalAdmin,
  deleteReviewByIdAdmin,
} from "../controllers/review.controller.js";
import {
  getProductReviewsValidator,
  createReviewValidator,
  getAllMyReviewsValidator,
  updateMyReviewValidator,
  deleteMyReviewValidator,
  getReviewStatsValidator,
  getAllReviewsAdminValidator,
  getReviewByIdAdminValidator,
  toggleReviewApprovalAdminValidator,
  deleteReviewByIdAdminValidator,
} from "../validators/review.validator.js";

const reviewRoutes = Router();

// Admin-only routes (static paths first)
reviewRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getReviewStatsValidator),
  getReviewStats
);

reviewRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllReviewsAdminValidator),
  getAllReviewsAdmin
);

reviewRoutes.get(
  "/admin/:reviewId",
  authenticate,
  authorize("Admin"),
  validate(getReviewByIdAdminValidator),
  getReviewByIdAdmin
);

reviewRoutes.patch(
  "/admin/:reviewId/toggle-approval",
  authenticate,
  authorize("Admin"),
  validate(toggleReviewApprovalAdminValidator),
  toggleReviewApprovalAdmin
);

reviewRoutes.delete(
  "/admin/:reviewId",
  authenticate,
  authorize("Admin"),
  validate(deleteReviewByIdAdminValidator),
  deleteReviewByIdAdmin
);

// Public storefront route
reviewRoutes.get(
  "/product/:productId",
  validate(getProductReviewsValidator),
  getProductReviews
);

// Authenticated users (Customers & Admins)
reviewRoutes.post(
  "/product/:productId",
  authenticate,
  validate(createReviewValidator),
  createReview
);

reviewRoutes.get(
  "/my",
  authenticate,
  validate(getAllMyReviewsValidator),
  getAllMyReviews
);

reviewRoutes.patch(
  "/:reviewId",
  authenticate,
  validate(updateMyReviewValidator),
  updateMyReview
);

reviewRoutes.delete(
  "/:reviewId",
  authenticate,
  validate(deleteMyReviewValidator),
  deleteMyReview
);

export default reviewRoutes;
