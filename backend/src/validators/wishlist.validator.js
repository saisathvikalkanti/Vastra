import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const validSizes = ["", "XS", "S", "M", "L", "XL", "XXL", "Free Size"];

const productIdParamSchema = z.object({
    productId: z
      .string({ required_error: "Product ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid product ID format"),
  })
  .strict();

const userIdParamSchema = z.object({
    userId: z
      .string({ required_error: "User ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid user ID format"),
  })
  .strict();

// Authenticated Users (Customers & Admins)

export const getMyWishlistValidator = z.object({
  query: z.object({}).strict(),
});

export const getMyWishlistCountValidator = z.object({
  query: z.object({}).strict(),
});

export const checkProductInWishlistValidator = z.object({
  params: productIdParamSchema,
});

export const addItemToWishlistValidator = z.object({
  body: z
    .object({
      productId: z
        .string({ required_error: "Product ID is required" })
        .trim()
        .regex(objectIdRegex, "Invalid product ID format"),
    })
    .strict(),
});

export const moveWishlistItemToCartValidator = z.object({
  params: productIdParamSchema,
  body: z
    .object({
      quantity: z.coerce
        .number()
        .int("Quantity must be a whole number")
        .min(1, "Quantity must be at least 1")
        .max(20, "Quantity cannot exceed 20 per item")
        .optional()
        .default(1),

      size: z
        .enum(validSizes, {
          message: "Size must be XS, S, M, L, XL, XXL, or Free Size",
        })
        .optional()
        .default(""),

      color: z
        .string()
        .trim()
        .max(40, "Color name must not exceed 40 characters")
        .optional()
        .default(""),
    })
    .strict()
    .optional()
    .default({ quantity: 1, size: "", color: "" }),
});

export const removeItemFromWishlistValidator = z.object({
  params: productIdParamSchema,
});

export const clearMyWishlistValidator = z.object({
  query: z.object({}).strict(),
});

// Only Admins

export const getWishlistStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const getAllWishlistsAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z.enum(["createdAt", "updatedAt"]).default("updatedAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      userId: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid user ID format")
        .optional(),
      hasItems: z.enum(["true", "false"]).optional(),
    })
    .strict(),
});

export const getUserWishlistAdminValidator = z.object({
  params: userIdParamSchema,
});
