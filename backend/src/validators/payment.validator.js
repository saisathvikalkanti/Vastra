import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const hexSignatureRegex = /^[0-9a-fA-F]{64}$/;

const validPaymentMethods = ["COD", "Online"];
const validPaymentChannels = ["Cash", "UPI", "Card", "NetBanking", "Wallet"];
const validPaymentStatuses = ["Initiated", "Paid", "Failed", "Refunded"];

const paymentIdParamSchema = z
  .object({
    paymentId: z
      .string({ required_error: "Payment ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid payment ID format"),
  })
  .strict();

const orderIdParamSchema = z
  .object({
    orderId: z
      .string({ required_error: "Order ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid order ID format"),
  })
  .strict();

// Authenticated Users (Customers & Admins)

export const initiatePaymentValidator = z.object({
  body: z
    .object({
      orderId: z
        .string({ required_error: "Order ID is required" })
        .trim()
        .regex(objectIdRegex, "Invalid order ID format"),

      paymentChannel: z
        .enum(validPaymentChannels, {
          message:
            "Payment channel must be Cash, UPI, Card, NetBanking, or Wallet",
        })
        .optional(),
    })
    .strict(),
});

export const verifyPaymentValidator = z.object({
  body: z
    .object({
      gatewayOrderId: z
        .string({ required_error: "Gateway order ID is required" })
        .trim()
        .min(5, "Invalid gateway order ID")
        .max(100, "Invalid gateway order ID"),

      transactionId: z
        .string({ required_error: "Transaction ID is required" })
        .trim()
        .min(5, "Invalid transaction ID")
        .max(100, "Invalid transaction ID"),

      signature: z
        .string({ required_error: "Payment signature is required" })
        .trim()
        .regex(hexSignatureRegex, "Invalid payment signature format"),
    })
    .strict(),
});

export const markPaymentFailedValidator = z.object({
  body: z
    .object({
      gatewayOrderId: z
        .string({ required_error: "Gateway order ID is required" })
        .trim()
        .min(5, "Invalid gateway order ID")
        .max(100, "Invalid gateway order ID"),

      failureReason: z
        .string()
        .trim()
        .max(300, "Failure reason must not exceed 300 characters")
        .optional()
        .default(""),
    })
    .strict(),
});

export const getAllMyPaymentsValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z.enum(["createdAt", "updatedAt", "amount"]).default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      status: z.enum(validPaymentStatuses).optional(),
      paymentMethod: z.enum(validPaymentMethods).optional(),
      paymentChannel: z.enum(validPaymentChannels).optional(),
    })
    .strict(),
});

export const getMyPaymentByIdValidator = z.object({
  params: paymentIdParamSchema,
});

// Only Admins

export const getPaymentStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const getAllPaymentsAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z.enum(["createdAt", "updatedAt", "amount"]).default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      userId: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid user ID format")
        .optional(),
      orderId: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid order ID format")
        .optional(),
      status: z.enum(validPaymentStatuses).optional(),
      paymentMethod: z.enum(validPaymentMethods).optional(),
      paymentChannel: z.enum(validPaymentChannels).optional(),
    })
    .strict(),
});

export const markCodPaymentCollectedAdminValidator = z.object({
  params: orderIdParamSchema,
  body: z
    .object({
      note: z
        .string()
        .trim()
        .max(300, "Note must not exceed 300 characters")
        .optional()
        .default(""),
    })
    .strict()
    .optional()
    .default({ note: "" }),
});

export const refundPaymentAdminValidator = z.object({
  params: paymentIdParamSchema,
  body: z
    .object({
      refundReason: z
        .string()
        .trim()
        .max(300, "Refund reason must not exceed 300 characters")
        .optional()
        .default(""),
    })
    .strict()
    .optional()
    .default({ refundReason: "" }),
});
