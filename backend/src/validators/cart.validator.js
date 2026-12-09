import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const validSizes = ["", "XS", "S", "M", "L", "XL", "XXL", "Free Size"];

const itemIdParamSchema = z
  .object({
    itemId: z
      .string({ required_error: "Cart item ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid cart item ID format"),
  })
  .strict();

const userIdParamSchema = z
  .object({
    userId: z
      .string({ required_error: "User ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid user ID format"),
  })
  .strict();

// Authenticated Users (Customers & Admins)

export const getMyCartValidator = z.object({
  query: z.object({}).strict(),
});

export const getMyCartCountValidator = z.object({
  query: z.object({}).strict(),
});

export const addItemToCartValidator = z.object({
  body: z
    .object({
      productId: z
        .string({ required_error: "Product ID is required" })
        .trim()
        .regex(objectIdRegex, "Invalid product ID format"),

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
    .strict(),
});

export const updateCartItemValidator = z.object({
  params: itemIdParamSchema,
  body: z
    .object({
      quantity: z.coerce
        .number()
        .int("Quantity must be a whole number")
        .min(1, "Quantity must be at least 1")
        .max(20, "Quantity cannot exceed 20 per item")
        .optional(),

      size: z
        .enum(validSizes, {
          message: "Size must be XS, S, M, L, XL, XXL, or Free Size",
        })
        .optional(),

      color: z
        .string()
        .trim()
        .max(40, "Color name must not exceed 40 characters")
        .optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided to update",
    }),
});

export const removeCartItemValidator = z.object({
  params: itemIdParamSchema,
});

export const clearMyCartValidator = z.object({
  query: z.object({}).strict(),
});

// Only Admins

export const getCartStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const getAllCartsAdminValidator = z.object({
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

export const getUserCartAdminValidator = z.object({
  params: userIdParamSchema,
});

export const clearUserCartAdminValidator = z.object({
  params: userIdParamSchema,
});
