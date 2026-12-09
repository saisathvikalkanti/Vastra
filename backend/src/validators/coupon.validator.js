import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const couponCodeRegex = /^[A-Z0-9_-]+$/;
const validDiscountTypes = ["Percentage", "Flat"];

const couponIdParamSchema = z
  .object({
    couponId: z
      .string({ required_error: "Coupon ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid coupon ID format"),
  })
  .strict();

// Authenticated Users (Customers & Admins)

export const getAvailableCouponsValidator = z.object({
  query: z.object({}).strict(),
});

export const applyCouponPreviewValidator = z.object({
  body: z
    .object({
      code: z
        .string({ required_error: "Coupon code is required" })
        .trim()
        .toUpperCase()
        .min(3, "Coupon code must be at least 3 characters")
        .max(30, "Coupon code must not exceed 30 characters")
        .regex(
          couponCodeRegex,
          "Coupon code can only contain uppercase letters, numbers, hyphens, and underscores"
        ),

      orderAmount: z.coerce
        .number()
        .min(0, "Order amount must be 0 or greater")
        .optional(),
    })
    .strict(),
});

// Only Admins

export const getCouponStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const getAllCouponsAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "expiresAt", "usedCount", "code"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      discountType: z.enum(validDiscountTypes).optional(),
      isActive: z.enum(["true", "false"]).optional(),
      expired: z.enum(["true", "false"]).optional(),
    })
    .strict(),
});

export const getCouponByIdAdminValidator = z.object({
  params: couponIdParamSchema,
});

export const createCouponValidator = z.object({
  body: z
    .object({
      code: z
        .string({ required_error: "Coupon code is required" })
        .trim()
        .toUpperCase()
        .min(3, "Coupon code must be at least 3 characters")
        .max(30, "Coupon code must not exceed 30 characters")
        .regex(
          couponCodeRegex,
          "Coupon code can only contain uppercase letters, numbers, hyphens, and underscores"
        ),

      description: z
        .string()
        .trim()
        .max(300, "Description must not exceed 300 characters")
        .optional()
        .default(""),

      discountType: z.enum(validDiscountTypes, {
        message: "Discount type must be Percentage or Flat",
      }),

      discountValue: z.coerce
        .number({ required_error: "Discount value is required" })
        .min(1, "Discount value must be at least 1"),

      minOrderAmount: z.coerce
        .number()
        .min(0, "Minimum order amount must be 0 or greater")
        .optional()
        .default(0),

      maxDiscountAmount: z.coerce
        .number()
        .min(0, "Maximum discount amount must be 0 or greater")
        .nullable()
        .optional()
        .default(null),

      usageLimit: z.coerce
        .number()
        .int("Usage limit must be a whole number")
        .min(1, "Usage limit must be at least 1")
        .nullable()
        .optional()
        .default(null),

      perUserLimit: z.coerce
        .number()
        .int("Per-user limit must be a whole number")
        .min(1, "Per-user limit must be at least 1")
        .optional()
        .default(1),

      startsAt: z.coerce.date().optional(),

      expiresAt: z.coerce.date({
        required_error: "Expiry date is required",
      }),

      isActive: z.boolean().optional().default(true),
    })
    .strict()
    .refine(
      (data) =>
        data.discountType !== "Percentage" || data.discountValue <= 90,
      {
        message: "Percentage discount cannot exceed 90%",
        path: ["discountValue"],
      }
    )
    .refine(
      (data) => {
        const startDate = data.startsAt || new Date();
        return data.expiresAt > startDate;
      },
      {
        message: "Expiry date must be later than the start date",
        path: ["expiresAt"],
      }
    ),
});

export const updateCouponValidator = z.object({
  params: couponIdParamSchema,
  body: z
    .object({
      code: z
        .string()
        .trim()
        .toUpperCase()
        .min(3, "Coupon code must be at least 3 characters")
        .max(30, "Coupon code must not exceed 30 characters")
        .regex(
          couponCodeRegex,
          "Coupon code can only contain uppercase letters, numbers, hyphens, and underscores"
        )
        .optional(),

      description: z
        .string()
        .trim()
        .max(300, "Description must not exceed 300 characters")
        .optional(),

      discountType: z
        .enum(validDiscountTypes, {
          message: "Discount type must be Percentage or Flat",
        })
        .optional(),

      discountValue: z.coerce
        .number()
        .min(1, "Discount value must be at least 1")
        .optional(),

      minOrderAmount: z.coerce
        .number()
        .min(0, "Minimum order amount must be 0 or greater")
        .optional(),

      maxDiscountAmount: z.coerce
        .number()
        .min(0, "Maximum discount amount must be 0 or greater")
        .nullable()
        .optional(),

      usageLimit: z.coerce
        .number()
        .int("Usage limit must be a whole number")
        .min(1, "Usage limit must be at least 1")
        .nullable()
        .optional(),

      perUserLimit: z.coerce
        .number()
        .int("Per-user limit must be a whole number")
        .min(1, "Per-user limit must be at least 1")
        .optional(),

      startsAt: z.coerce.date().optional(),

      expiresAt: z.coerce.date().optional(),

      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided to update",
    }),
});

export const toggleCouponStatusValidator = z.object({
  params: couponIdParamSchema,
});

export const deleteCouponValidator = z.object({
  params: couponIdParamSchema,
});
