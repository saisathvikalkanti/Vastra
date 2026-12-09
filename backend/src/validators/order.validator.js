import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const validOrderStatuses = [
  "Pending",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];
const validPaymentStatuses = ["Pending", "Paid", "Failed", "Refunded"];
const validPaymentMethods = ["COD", "Online"];

const orderIdParamSchema = z
  .object({
    orderId: z
      .string({ required_error: "Order ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid order ID format"),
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

export const placeOrderValidator = z.object({
  body: z
    .object({
      addressId: z
        .string({ required_error: "Shipping address ID is required" })
        .trim()
        .regex(objectIdRegex, "Invalid address ID format"),

      paymentMethod: z
        .enum(validPaymentMethods, {
          message: "Payment method must be COD or Online",
        })
        .optional()
        .default("COD"),

      notes: z
        .string()
        .trim()
        .max(300, "Order notes must not exceed 300 characters")
        .optional()
        .default(""),

      couponCode: z
        .string()
        .trim()
        .toUpperCase()
        .min(3, "Coupon code must be at least 3 characters")
        .max(30, "Coupon code must not exceed 30 characters")
        .optional(),
    })
    .strict(),
});

export const getAllMyOrdersValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "pricing.totalAmount"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      orderStatus: z.enum(validOrderStatuses).optional(),
      paymentStatus: z.enum(validPaymentStatuses).optional(),
      paymentMethod: z.enum(validPaymentMethods).optional(),
    })
    .strict(),
});

export const getMyOrderByIdValidator = z.object({
  params: orderIdParamSchema,
});

export const cancelMyOrderValidator = z.object({
  params: orderIdParamSchema,
  body: z
    .object({
      cancellationReason: z
        .string()
        .trim()
        .max(300, "Cancellation reason must not exceed 300 characters")
        .optional()
        .default(""),
    })
    .strict()
    .optional()
    .default({ cancellationReason: "" }),
});

// Only Admins

export const getOrderStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const getAllOrdersAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "pricing.totalAmount", "orderStatus"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      userId: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid user ID format")
        .optional(),
      orderStatus: z.enum(validOrderStatuses).optional(),
      paymentStatus: z.enum(validPaymentStatuses).optional(),
      paymentMethod: z.enum(validPaymentMethods).optional(),
    })
    .strict(),
});

export const getUserOrdersAdminValidator = z.object({
  params: userIdParamSchema,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "pricing.totalAmount"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      orderStatus: z.enum(validOrderStatuses).optional(),
      paymentStatus: z.enum(validPaymentStatuses).optional(),
    })
    .strict(),
});

export const getOrderByIdAdminValidator = z.object({
  params: orderIdParamSchema,
});

export const updateOrderStatusAdminValidator = z.object({
  params: orderIdParamSchema,
  body: z
    .object({
      orderStatus: z.enum(validOrderStatuses, {
        message:
          "Order status must be Pending, Confirmed, Packed, Shipped, Delivered, or Cancelled",
      }),

      paymentStatus: z
        .enum(validPaymentStatuses, {
          message: "Payment status must be Pending, Paid, Failed, or Refunded",
        })
        .optional(),

      note: z
        .string()
        .trim()
        .max(300, "Note must not exceed 300 characters")
        .optional()
        .default(""),
    })
    .strict(),
});
