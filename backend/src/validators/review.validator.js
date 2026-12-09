import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const productIdParamSchema = z
  .object({
    productId: z
      .string({ required_error: "Product ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid product ID format"),
  })
  .strict();

const reviewIdParamSchema = z
  .object({
    reviewId: z
      .string({ required_error: "Review ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid review ID format"),
  })
  .strict();

const optionalRatingFilter = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z.coerce
    .number()
    .int("Rating filter must be a whole number")
    .min(1, "Rating must be between 1 and 5")
    .max(5, "Rating must be between 1 and 5")
    .optional()
);

// Public (Storefront)

export const getProductReviewsValidator = z.object({
  params: productIdParamSchema,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z.enum(["createdAt", "rating"]).default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      rating: optionalRatingFilter,
      verifiedOnly: z.enum(["true", "false"]).optional(),
    })
    .strict(),
});

// Authenticated Users (Customers & Admins)

export const createReviewValidator = z.object({
  params: productIdParamSchema,
  body: z
    .object({
      rating: z.coerce
        .number({ required_error: "Rating is required" })
        .int("Rating must be a whole number")
        .min(1, "Rating must be at least 1")
        .max(5, "Rating cannot exceed 5"),

      title: z
        .string()
        .trim()
        .max(100, "Review title must not exceed 100 characters")
        .optional()
        .default(""),

      comment: z
        .string({ required_error: "Review comment is required" })
        .trim()
        .min(5, "Review comment must be at least 5 characters")
        .max(1000, "Review comment must not exceed 1000 characters"),
    })
    .strict(),
});

export const getAllMyReviewsValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z.enum(["createdAt", "updatedAt", "rating"]).default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      rating: optionalRatingFilter,
    })
    .strict(),
});

export const updateMyReviewValidator = z.object({
  params: reviewIdParamSchema,
  body: z
    .object({
      rating: z.coerce
        .number()
        .int("Rating must be a whole number")
        .min(1, "Rating must be at least 1")
        .max(5, "Rating cannot exceed 5")
        .optional(),

      title: z
        .string()
        .trim()
        .max(100, "Review title must not exceed 100 characters")
        .optional(),

      comment: z
        .string()
        .trim()
        .min(5, "Review comment must be at least 5 characters")
        .max(1000, "Review comment must not exceed 1000 characters")
        .optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided to update",
    }),
});

export const deleteMyReviewValidator = z.object({
  params: reviewIdParamSchema,
});

// Only Admins

export const getReviewStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const getAllReviewsAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z.enum(["createdAt", "updatedAt", "rating"]).default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      product: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid product ID format")
        .optional(),
      userId: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid user ID format")
        .optional(),
      rating: optionalRatingFilter,
      isApproved: z.enum(["true", "false"]).optional(),
      isVerifiedPurchase: z.enum(["true", "false"]).optional(),
    })
    .strict(),
});

export const getReviewByIdAdminValidator = z.object({
  params: reviewIdParamSchema,
});

export const toggleReviewApprovalAdminValidator = z.object({
  params: reviewIdParamSchema,
});

export const deleteReviewByIdAdminValidator = z.object({
  params: reviewIdParamSchema,
});
