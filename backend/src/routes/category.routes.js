import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import upload from "../middlewares/upload.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  getAllCategories,
  getCategoryBySlug,
  getCategoryById,
  createCategory,
  getAllCategoriesAdmin,
  getCategoryByIdAdmin,
  getCategoryStats,
  updateCategory,
  updateCategoryImage,
  deleteCategoryImage,
  toggleCategoryStatus,
  deleteCategory,
} from "../controllers/category.controller.js";
import {
  getAllCategoriesValidator,
  getCategoryBySlugValidator,
  getCategoryByIdValidator,
  createCategoryValidator,
  getAllCategoriesAdminValidator,
  getCategoryByIdAdminValidator,
  getCategoryStatsValidator,
  updateCategoryValidator,
  updateCategoryImageValidator,
  deleteCategoryImageValidator,
  toggleCategoryStatusValidator,
  deleteCategoryValidator,
} from "../validators/category.validator.js";

const categoryRoutes = Router();

// Admin-only routes (static paths first)
categoryRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getCategoryStatsValidator),
  getCategoryStats
);

categoryRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllCategoriesAdminValidator),
  getAllCategoriesAdmin
);

categoryRoutes.get(
  "/admin/:categoryId",
  authenticate,
  authorize("Admin"),
  validate(getCategoryByIdAdminValidator),
  getCategoryByIdAdmin
);

categoryRoutes.post(
  "/",
  authenticate,
  authorize("Admin"),
  upload.single("image"),
  validate(createCategoryValidator),
  createCategory
);

categoryRoutes.patch(
  "/:categoryId",
  authenticate,
  authorize("Admin"),
  validate(updateCategoryValidator),
  updateCategory
);

categoryRoutes.patch(
  "/:categoryId/image",
  authenticate,
  authorize("Admin"),
  validate(updateCategoryImageValidator),
  upload.single("image"),
  updateCategoryImage
);

categoryRoutes.delete(
  "/:categoryId/image",
  authenticate,
  authorize("Admin"),
  validate(deleteCategoryImageValidator),
  deleteCategoryImage
);

categoryRoutes.patch(
  "/:categoryId/toggle-status",
  authenticate,
  authorize("Admin"),
  validate(toggleCategoryStatusValidator),
  toggleCategoryStatus
);

categoryRoutes.delete(
  "/:categoryId",
  authenticate,
  authorize("Admin"),
  validate(deleteCategoryValidator),
  deleteCategory
);

// Public storefront routes
categoryRoutes.get(
  "/",
  validate(getAllCategoriesValidator),
  getAllCategories
);

categoryRoutes.get(
  "/slug/:slug",
  validate(getCategoryBySlugValidator),
  getCategoryBySlug
);

categoryRoutes.get(
  "/:categoryId",
  validate(getCategoryByIdValidator),
  getCategoryById
);

export default categoryRoutes;
