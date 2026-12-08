import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const categoryIdParamSchema = z
  .object({
    categoryId: z
      .string({ required_error: "Category ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid category ID format"),
  })
  .strict();

const booleanField = z.preprocess((val) => {
  if (val === "true") return true;
  if (val === "false") return false;
  return val;
}, z.boolean());

const parentCategoryField = z.preprocess((val) => {
  if (val === "" || val === "null") return null;
  return val;
}, z.string().trim().regex(objectIdRegex, "Invalid parent category ID format").nullable());

const optionalSlugField = z.preprocess((val) => {
  if (val === "") return undefined;
  return val;
}, z.string().trim().toLowerCase().min(2, "Slug must be at least 2 characters").max(100, "Slug must not exceed 100 characters").regex(slugRegex, "Slug can only contain lowercase letters, numbers, and hyphens").optional());

const displayOrderField = z.preprocess(
  (val) => {
    if (val === "") return undefined;
    return val;
  },
  z.coerce
    .number()
    .int("Display order must be a whole number")
    .min(0, "Display order must be 0 or greater"),
);

// Public (Storefront)

export const getAllCategoriesValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "name", "displayOrder"])
        .default("displayOrder"),
      order: z.enum(["asc", "desc"]).default("asc"),
      search: z.string().trim().max(75).optional(),
      parentCategory: z
        .string()
        .trim()
        .refine((val) => val === "root" || objectIdRegex.test(val), {
          message: "Parent category must be 'root' or a valid category ID",
        })
        .optional(),
    })
    .strict(),
});

export const getCategoryBySlugValidator = z.object({
  params: z
    .object({
      slug: z
        .string({ required_error: "Category slug is required" })
        .trim()
        .toLowerCase()
        .min(2, "Slug must be at least 2 characters")
        .max(100, "Slug must not exceed 100 characters")
        .regex(
          slugRegex,
          "Slug can only contain lowercase letters, numbers, and hyphens",
        ),
    })
    .strict(),
});

export const getCategoryByIdValidator = z.object({
  params: categoryIdParamSchema,
});

// Only Admins

export const createCategoryValidator = z.object({
  body: z
    .object({
      name: z
        .string({ required_error: "Category name is required" })
        .trim()
        .min(2, "Category name must be at least 2 characters")
        .max(75, "Category name must not exceed 75 characters"),

      slug: optionalSlugField,

      description: z
        .string()
        .trim()
        .max(500, "Description must not exceed 500 characters")
        .optional()
        .default(""),

      parentCategory: parentCategoryField.optional().default(null),

      isActive: booleanField.optional().default(true),

      displayOrder: displayOrderField.optional().default(0),
    })
    .strict(),
});

export const getAllCategoriesAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "name", "displayOrder"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      isActive: z.enum(["true", "false"]).optional(),
      parentCategory: z
        .string()
        .trim()
        .refine((val) => val === "root" || objectIdRegex.test(val), {
          message: "Parent category must be 'root' or a valid category ID",
        })
        .optional(),
    })
    .strict(),
});

export const getCategoryByIdAdminValidator = z.object({
  params: categoryIdParamSchema,
});

export const getCategoryStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const updateCategoryValidator = z.object({
  params: categoryIdParamSchema,
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Category name must be at least 2 characters")
        .max(75, "Category name must not exceed 75 characters")
        .optional(),

      slug: z
        .string()
        .trim()
        .toLowerCase()
        .min(2, "Slug must be at least 2 characters")
        .max(100, "Slug must not exceed 100 characters")
        .regex(
          slugRegex,
          "Slug can only contain lowercase letters, numbers, and hyphens",
        )
        .optional(),

      description: z
        .string()
        .trim()
        .max(500, "Description must not exceed 500 characters")
        .optional(),

      parentCategory: parentCategoryField.optional(),

      isActive: booleanField.optional(),

      displayOrder: displayOrderField.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided to update",
    }),
});

export const updateCategoryImageValidator = z.object({
  params: categoryIdParamSchema,
});

export const deleteCategoryImageValidator = z.object({
  params: categoryIdParamSchema,
});

export const toggleCategoryStatusValidator = z.object({
  params: categoryIdParamSchema,
});

export const deleteCategoryValidator = z.object({
  params: categoryIdParamSchema,
});
