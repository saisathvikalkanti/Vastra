import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import upload from "../middlewares/upload.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  getAllProducts,
  getFeaturedProducts,
  getProductBySlug,
  getProductById,
  createProduct,
  getAllProductsAdmin,
  getProductByIdAdmin,
  getProductStats,
  updateProduct,
  addProductImages,
  deleteProductImage,
  updateProductStock,
  toggleProductStatus,
  toggleProductFeatured,
  deleteProduct,
} from "../controllers/product.controller.js";
import {
  getAllProductsValidator,
  getFeaturedProductsValidator,
  getProductBySlugValidator,
  getProductByIdValidator,
  createProductValidator,
  getAllProductsAdminValidator,
  getProductByIdAdminValidator,
  getProductStatsValidator,
  updateProductValidator,
  addProductImagesValidator,
  deleteProductImageValidator,
  updateProductStockValidator,
  toggleProductStatusValidator,
  toggleProductFeaturedValidator,
  deleteProductValidator,
} from "../validators/product.validator.js";

const productRoutes = Router();

// Admin-only routes (static paths first)
productRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getProductStatsValidator),
  getProductStats,
);

productRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllProductsAdminValidator),
  getAllProductsAdmin,
);

productRoutes.get(
  "/admin/:productId",
  authenticate,
  authorize("Admin"),
  validate(getProductByIdAdminValidator),
  getProductByIdAdmin,
);

productRoutes.post(
  "/",
  authenticate,
  authorize("Admin"),
  upload.array("images", 6),
  validate(createProductValidator),
  createProduct,
);

productRoutes.patch(
  "/:productId",
  authenticate,
  authorize("Admin"),
  validate(updateProductValidator),
  updateProduct,
);

productRoutes.post(
  "/:productId/images",
  authenticate,
  authorize("Admin"),
  validate(addProductImagesValidator),
  upload.array("images", 6),
  addProductImages,
);

productRoutes.delete(
  "/:productId/images/:imageId",
  authenticate,
  authorize("Admin"),
  validate(deleteProductImageValidator),
  deleteProductImage,
);

productRoutes.patch(
  "/:productId/stock",
  authenticate,
  authorize("Admin"),
  validate(updateProductStockValidator),
  updateProductStock,
);

productRoutes.patch(
  "/:productId/toggle-status",
  authenticate,
  authorize("Admin"),
  validate(toggleProductStatusValidator),
  toggleProductStatus,
);

productRoutes.patch(
  "/:productId/toggle-featured",
  authenticate,
  authorize("Admin"),
  validate(toggleProductFeaturedValidator),
  toggleProductFeatured,
);

productRoutes.delete(
  "/:productId",
  authenticate,
  authorize("Admin"),
  validate(deleteProductValidator),
  deleteProduct,
);

// Public storefront routes
productRoutes.get("/", validate(getAllProductsValidator), getAllProducts);

productRoutes.get(
  "/featured",
  validate(getFeaturedProductsValidator),
  getFeaturedProducts,
);

productRoutes.get(
  "/slug/:slug",
  validate(getProductBySlugValidator),
  getProductBySlug,
);

productRoutes.get(
  "/:productId",
  validate(getProductByIdValidator),
  getProductById,
);

export default productRoutes;
