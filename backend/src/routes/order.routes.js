import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  placeOrder,
  getAllMyOrders,
  getMyOrderById,
  cancelMyOrder,
  getOrderStats,
  getAllOrdersAdmin,
  getUserOrdersAdmin,
  getOrderByIdAdmin,
  updateOrderStatusAdmin,
} from "../controllers/order.controller.js";
import {
  placeOrderValidator,
  getAllMyOrdersValidator,
  getMyOrderByIdValidator,
  cancelMyOrderValidator,
  getOrderStatsValidator,
  getAllOrdersAdminValidator,
  getUserOrdersAdminValidator,
  getOrderByIdAdminValidator,
  updateOrderStatusAdminValidator,
} from "../validators/order.validator.js";

const orderRoutes = Router();

// Admin-only routes (static paths first)
orderRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getOrderStatsValidator),
  getOrderStats
);

orderRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllOrdersAdminValidator),
  getAllOrdersAdmin
);

orderRoutes.get(
  "/admin/user/:userId",
  authenticate,
  authorize("Admin"),
  validate(getUserOrdersAdminValidator),
  getUserOrdersAdmin
);

orderRoutes.get(
  "/admin/:orderId",
  authenticate,
  authorize("Admin"),
  validate(getOrderByIdAdminValidator),
  getOrderByIdAdmin
);

orderRoutes.patch(
  "/admin/:orderId/status",
  authenticate,
  authorize("Admin"),
  validate(updateOrderStatusAdminValidator),
  updateOrderStatusAdmin
);

// Authenticated users (Customers & Admins)
orderRoutes.post(
  "/",
  authenticate,
  validate(placeOrderValidator),
  placeOrder
);

orderRoutes.get(
  "/",
  authenticate,
  validate(getAllMyOrdersValidator),
  getAllMyOrders
);

orderRoutes.get(
  "/:orderId",
  authenticate,
  validate(getMyOrderByIdValidator),
  getMyOrderById
);

orderRoutes.patch(
  "/:orderId/cancel",
  authenticate,
  validate(cancelMyOrderValidator),
  cancelMyOrder
);

export default orderRoutes;
