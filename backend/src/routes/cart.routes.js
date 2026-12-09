import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  getMyCart,
  getMyCartCount,
  addItemToCart,
  updateCartItem,
  removeCartItem,
  clearMyCart,
  getCartStats,
  getAllCartsAdmin,
  getUserCartAdmin,
  clearUserCartAdmin,
} from "../controllers/cart.controller.js";
import {
  getMyCartValidator,
  getMyCartCountValidator,
  addItemToCartValidator,
  updateCartItemValidator,
  removeCartItemValidator,
  clearMyCartValidator,
  getCartStatsValidator,
  getAllCartsAdminValidator,
  getUserCartAdminValidator,
  clearUserCartAdminValidator,
} from "../validators/cart.validator.js";

const cartRoutes = Router();

// Admin-only routes (static paths first)
cartRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getCartStatsValidator),
  getCartStats
);

cartRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllCartsAdminValidator),
  getAllCartsAdmin
);

cartRoutes.get(
  "/admin/user/:userId",
  authenticate,
  authorize("Admin"),
  validate(getUserCartAdminValidator),
  getUserCartAdmin
);

cartRoutes.delete(
  "/admin/user/:userId",
  authenticate,
  authorize("Admin"),
  validate(clearUserCartAdminValidator),
  clearUserCartAdmin
);

// Authenticated users (Customers & Admins)
cartRoutes.get("/", authenticate, validate(getMyCartValidator), getMyCart);

cartRoutes.get(
  "/count",
  authenticate,
  validate(getMyCartCountValidator),
  getMyCartCount
);

cartRoutes.post(
  "/items",
  authenticate,
  validate(addItemToCartValidator),
  addItemToCart
);

cartRoutes.patch(
  "/items/:itemId",
  authenticate,
  validate(updateCartItemValidator),
  updateCartItem
);

cartRoutes.delete(
  "/items/:itemId",
  authenticate,
  validate(removeCartItemValidator),
  removeCartItem
);

cartRoutes.delete(
  "/",
  authenticate,
  validate(clearMyCartValidator),
  clearMyCart
);

export default cartRoutes;
