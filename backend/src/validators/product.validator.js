import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const skuRegex = /^[A-Z0-9-]+$/;

const validSizes = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];
const validGenders = ["Men", "Women", "Unisex", "Kids"];

const productIdParamSchema = z.object({
    productId: z
      .string({ required_error: "Product ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid product ID format"),
  })
  .strict();

const booleanField = z.preprocess((val) => {
  if (val === "true") return true;
  if (val === "false") return false;
  return val;
}, z.boolean());

const optionalSlugField = z.preprocess(
  (val) => {
    if (val === "") return undefined;
    return val;
  },
  z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(180, "Slug must not exceed 180 characters")
    .regex(
      slugRegex,
      "Slug can only contain lowercase letters, numbers, and hyphens"
    )
    .optional()
);

const nullableDiscountPriceField = z.preprocess(
  (val) => {
    if (val === "" || val === "null") return null;
    return val;
  },
  z.coerce
    .number()
    .min(0, "Discount price must be 0 or greater")
    .nullable()
);

const parseArrayField = (val) => {
  if (val === undefined || val === null || val === "") return undefined;
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    if (trimmed.startsWith("[")) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return val;
      }
    }
    return trimmed
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return val;
};

const sizesField = z.preprocess(
  parseArrayField,
  z.array(
    z.enum(validSizes, {
      message: "Size must be XS, S, M, L, XL, XXL, or Free Size",
    })
  )
);

const colorsField = z.preprocess(
  parseArrayField,
  z.array(
    z
      .string()
      .trim()
      .min(1, "Color cannot be empty")
      .max(40, "Color name must not exceed 40 characters")
  )
);

const optionalNumberField = (schema) => z.preprocess((val) => (val === "" ? undefined : val), schema);

// Public (Storefront)

export const getAllProductsValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "name", "price", "averageRating"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      category: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid category ID format")
        .optional(),
      gender: z.enum(validGenders).optional(),
      size: z.enum(validSizes).optional(),
      color: z.string().trim().max(40).optional(),
      brand: z.string().trim().max(75).optional(),
      isFeatured: z.enum(["true", "false"]).optional(),
      inStock: z.enum(["true", "false"]).optional(),
      minPrice: optionalNumberField(z.coerce.number().min(0).optional()),
      maxPrice: optionalNumberField(z.coerce.number().min(0).optional()),
    })
    .strict()
    .refine(
      (data) =>
        data.minPrice === undefined ||
        data.maxPrice === undefined ||
        data.minPrice <= data.maxPrice,
      {
        message: "minPrice cannot be greater than maxPrice",
        path: ["minPrice"],
      }
    ),
});

export const getFeaturedProductsValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "name", "price", "averageRating"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
    })
    .strict(),
});

export const getProductBySlugValidator = z.object({
  params: z
    .object({
      slug: z
        .string({ required_error: "Product slug is required" })
        .trim()
        .toLowerCase()
        .min(2, "Slug must be at least 2 characters")
        .max(180, "Slug must not exceed 180 characters")
        .regex(
          slugRegex,
          "Slug can only contain lowercase letters, numbers, and hyphens"
        ),
    })
    .strict(),
});

export const getProductByIdValidator = z.object({
  params: productIdParamSchema,
});

// Only Admins

export const createProductValidator = z.object({
  body: z
    .object({
      name: z
        .string({ required_error: "Product name is required" })
        .trim()
        .min(2, "Product name must be at least 2 characters")
        .max(150, "Product name must not exceed 150 characters"),

      slug: optionalSlugField,

      description: z
        .string({ required_error: "Description is required" })
        .trim()
        .min(10, "Description must be at least 10 characters")
        .max(2000, "Description must not exceed 2000 characters"),

      brand: z
        .string()
        .trim()
        .min(2, "Brand must be at least 2 characters")
        .max(75, "Brand must not exceed 75 characters")
        .optional()
        .default("Vastra"),

      sku: z
        .string({ required_error: "SKU is required" })
        .trim()
        .toUpperCase()
        .min(3, "SKU must be at least 3 characters")
        .max(50, "SKU must not exceed 50 characters")
        .regex(
          skuRegex,
          "SKU can only contain uppercase letters, numbers, and hyphens"
        ),

      category: z
        .string({ required_error: "Category ID is required" })
        .trim()
        .regex(objectIdRegex, "Invalid category ID format"),

      price: z.coerce
        .number({ required_error: "Price is required" })
        .min(0, "Price must be 0 or greater"),

      discountPrice: nullableDiscountPriceField.optional().default(null),

      stock: optionalNumberField(
        z.coerce
          .number()
          .int("Stock must be a whole number")
          .min(0, "Stock must be 0 or greater")
      )
        .optional()
        .default(0),

      sizes: sizesField.optional().default([]),

      colors: colorsField.optional().default([]),

      fabric: z
        .string()
        .trim()
        .max(75, "Fabric must not exceed 75 characters")
        .optional()
        .default(""),

      gender: z
        .preprocess(
          (val) => (val === "" ? undefined : val),
          z
            .enum(validGenders, {
              message: "Gender must be Men, Women, Unisex, or Kids",
            })
            .optional()
            .default("Unisex")
        ),

      isFeatured: booleanField.optional().default(false),

      isActive: booleanField.optional().default(true),
    })
    .strict()
    .refine(
      (data) =>
        data.discountPrice === null || data.discountPrice < data.price,
      {
        message: "Discount price must be less than the regular price",
        path: ["discountPrice"],
      }
    ),
});

export const getAllProductsAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "name", "price", "stock", "averageRating"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      category: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid category ID format")
        .optional(),
      gender: z.enum(validGenders).optional(),
      brand: z.string().trim().max(75).optional(),
      isActive: z.enum(["true", "false"]).optional(),
      isFeatured: z.enum(["true", "false"]).optional(),
      inStock: z.enum(["true", "false"]).optional(),
      minPrice: optionalNumberField(z.coerce.number().min(0).optional()),
      maxPrice: optionalNumberField(z.coerce.number().min(0).optional()),
    })
    .strict()
    .refine(
      (data) =>
        data.minPrice === undefined ||
        data.maxPrice === undefined ||
        data.minPrice <= data.maxPrice,
      {
        message: "minPrice cannot be greater than maxPrice",
        path: ["minPrice"],
      }
    ),
});

export const getProductByIdAdminValidator = z.object({
  params: productIdParamSchema,
});

export const getProductStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const updateProductValidator = z.object({
  params: productIdParamSchema,
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Product name must be at least 2 characters")
        .max(150, "Product name must not exceed 150 characters")
        .optional(),

      slug: z
        .string()
        .trim()
        .toLowerCase()
        .min(2, "Slug must be at least 2 characters")
        .max(180, "Slug must not exceed 180 characters")
        .regex(
          slugRegex,
          "Slug can only contain lowercase letters, numbers, and hyphens"
        )
        .optional(),

      description: z
        .string()
        .trim()
        .min(10, "Description must be at least 10 characters")
        .max(2000, "Description must not exceed 2000 characters")
        .optional(),

      brand: z
        .string()
        .trim()
        .min(2, "Brand must be at least 2 characters")
        .max(75, "Brand must not exceed 75 characters")
        .optional(),

      sku: z
        .string()
        .trim()
        .toUpperCase()
        .min(3, "SKU must be at least 3 characters")
        .max(50, "SKU must not exceed 50 characters")
        .regex(
          skuRegex,
          "SKU can only contain uppercase letters, numbers, and hyphens"
        )
        .optional(),

      category: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid category ID format")
        .optional(),

      price: z.coerce
        .number()
        .min(0, "Price must be 0 or greater")
        .optional(),

      discountPrice: nullableDiscountPriceField.optional(),

      stock: z.coerce
        .number()
        .int("Stock must be a whole number")
        .min(0, "Stock must be 0 or greater")
        .optional(),

      sizes: sizesField.optional(),

      colors: colorsField.optional(),

      fabric: z
        .string()
        .trim()
        .max(75, "Fabric must not exceed 75 characters")
        .optional(),

      gender: z
        .enum(validGenders, {
          message: "Gender must be Men, Women, Unisex, or Kids",
        })
        .optional(),

      isFeatured: booleanField.optional(),

      isActive: booleanField.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided to update",
    }),
});

export const addProductImagesValidator = z.object({
  params: productIdParamSchema,
});

export const deleteProductImageValidator = z.object({
  params: z
    .object({
      productId: z
        .string({ required_error: "Product ID is required" })
        .trim()
        .regex(objectIdRegex, "Invalid product ID format"),
      imageId: z
        .string({ required_error: "Image ID is required" })
        .trim()
        .regex(objectIdRegex, "Invalid image ID format"),
    })
    .strict(),
});

export const updateProductStockValidator = z.object({
  params: productIdParamSchema,
  body: z
    .object({
      stock: z.coerce
        .number({ required_error: "Stock is required" })
        .int("Stock must be a whole number")
        .min(0, "Stock must be 0 or greater"),
    })
    .strict(),
});

export const toggleProductStatusValidator = z.object({
  params: productIdParamSchema,
});

export const toggleProductFeaturedValidator = z.object({
  params: productIdParamSchema,
});

export const deleteProductValidator = z.object({
  params: productIdParamSchema,
});
