import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  getMyWishlist,
  getMyWishlistCount,
  checkProductInWishlist,
  addItemToWishlist,
  moveWishlistItemToCart,
  removeItemFromWishlist,
  clearMyWishlist,
  getWishlistStats,
  getAllWishlistsAdmin,
  getUserWishlistAdmin,
} from "../controllers/wishlist.controller.js";
import {
  getMyWishlistValidator,
  getMyWishlistCountValidator,
  checkProductInWishlistValidator,
  addItemToWishlistValidator,
  moveWishlistItemToCartValidator,
  removeItemFromWishlistValidator,
  clearMyWishlistValidator,
  getWishlistStatsValidator,
  getAllWishlistsAdminValidator,
  getUserWishlistAdminValidator,
} from "../validators/wishlist.validator.js";

const wishlistRoutes = Router();

// Admin-only routes (static paths first)
wishlistRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getWishlistStatsValidator),
  getWishlistStats
);

wishlistRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllWishlistsAdminValidator),
  getAllWishlistsAdmin
);

wishlistRoutes.get(
  "/admin/user/:userId",
  authenticate,
  authorize("Admin"),
  validate(getUserWishlistAdminValidator),
  getUserWishlistAdmin
);

// Authenticated users (Customers & Admins)
wishlistRoutes.get(
  "/",
  authenticate,
  validate(getMyWishlistValidator),
  getMyWishlist
);

wishlistRoutes.get(
  "/count",
  authenticate,
  validate(getMyWishlistCountValidator),
  getMyWishlistCount
);

wishlistRoutes.get(
  "/check/:productId",
  authenticate,
  validate(checkProductInWishlistValidator),
  checkProductInWishlist
);

wishlistRoutes.post(
  "/items",
  authenticate,
  validate(addItemToWishlistValidator),
  addItemToWishlist
);

wishlistRoutes.post(
  "/items/:productId/move-to-cart",
  authenticate,
  validate(moveWishlistItemToCartValidator),
  moveWishlistItemToCart
);

wishlistRoutes.delete(
  "/items/:productId",
  authenticate,
  validate(removeItemFromWishlistValidator),
  removeItemFromWishlist
);

wishlistRoutes.delete(
  "/",
  authenticate,
  validate(clearMyWishlistValidator),
  clearMyWishlist
);

export default wishlistRoutes;
