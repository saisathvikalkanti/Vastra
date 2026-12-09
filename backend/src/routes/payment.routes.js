import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  initiatePayment,
  verifyPayment,
  markPaymentFailed,
  getAllMyPayments,
  getMyPaymentById,
  getPaymentStats,
  getAllPaymentsAdmin,
  markCodPaymentCollectedAdmin,
  refundPaymentAdmin,
} from "../controllers/payment.controller.js";
import {
  initiatePaymentValidator,
  verifyPaymentValidator,
  markPaymentFailedValidator,
  getAllMyPaymentsValidator,
  getMyPaymentByIdValidator,
  getPaymentStatsValidator,
  getAllPaymentsAdminValidator,
  markCodPaymentCollectedAdminValidator,
  refundPaymentAdminValidator,
} from "../validators/payment.validator.js";

const paymentRoutes = Router();

// Admin-only routes (static paths first)
paymentRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getPaymentStatsValidator),
  getPaymentStats
);

paymentRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllPaymentsAdminValidator),
  getAllPaymentsAdmin
);

paymentRoutes.patch(
  "/admin/order/:orderId/cod-collect",
  authenticate,
  authorize("Admin"),
  validate(markCodPaymentCollectedAdminValidator),
  markCodPaymentCollectedAdmin
);

paymentRoutes.post(
  "/admin/:paymentId/refund",
  authenticate,
  authorize("Admin"),
  validate(refundPaymentAdminValidator),
  refundPaymentAdmin
);

// Authenticated users (Customers & Admins)
paymentRoutes.post(
  "/initiate",
  authenticate,
  validate(initiatePaymentValidator),
  initiatePayment
);

paymentRoutes.post(
  "/verify",
  authenticate,
  validate(verifyPaymentValidator),
  verifyPayment
);

paymentRoutes.post(
  "/fail",
  authenticate,
  validate(markPaymentFailedValidator),
  markPaymentFailed
);

paymentRoutes.get(
  "/",
  authenticate,
  validate(getAllMyPaymentsValidator),
  getAllMyPayments
);

paymentRoutes.get(
  "/:paymentId",
  authenticate,
  validate(getMyPaymentByIdValidator),
  getMyPaymentById
);

export default paymentRoutes;
