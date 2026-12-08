import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const indianPhoneRegex = /^[6-9]\d{9}$/;
const alternatePhoneRegex = /^$|^[6-9]\d{9}$/;
const indianPinRegex = /^[1-9][0-9]{5}$/;

const addressIdParamSchema = z
  .object({
    addressId: z
      .string({ required_error: "Address ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid address ID format"),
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

// Authenticated users (Customers & Admins)

export const createMyAddressValidator = z.object({
  body: z
    .object({
      fullName: z
        .string({ required_error: "Full name is required" })
        .trim()
        .min(3, "Full name must be at least 3 characters")
        .max(75, "Full name must not exceed 75 characters"),

      phoneNumber: z
        .string({ required_error: "Phone number is required" })
        .trim()
        .regex(
          indianPhoneRegex,
          "Provide a valid 10-digit Indian phone number",
        ),

      alternatePhoneNumber: z
        .string()
        .trim()
        .regex(
          alternatePhoneRegex,
          "Provide a valid 10-digit Indian phone number",
        )
        .optional()
        .default(""),

      addressLine1: z
        .string({ required_error: "Address line 1 is required" })
        .trim()
        .min(5, "Address line 1 must be at least 5 characters")
        .max(150, "Address line 1 must not exceed 150 characters"),

      addressLine2: z
        .string()
        .trim()
        .max(150, "Address line 2 must not exceed 150 characters")
        .optional()
        .default(""),

      landmark: z
        .string()
        .trim()
        .max(100, "Landmark must not exceed 100 characters")
        .optional()
        .default(""),

      city: z
        .string({ required_error: "City is required" })
        .trim()
        .min(2, "City must be at least 2 characters")
        .max(75, "City must not exceed 75 characters"),

      state: z
        .string({ required_error: "State is required" })
        .trim()
        .min(2, "State must be at least 2 characters")
        .max(75, "State must not exceed 75 characters"),

      postalCode: z
        .string({ required_error: "Postal code is required" })
        .trim()
        .regex(indianPinRegex, "Provide a valid 6-digit Indian PIN code"),

      country: z
        .string()
        .trim()
        .min(2, "Country must be at least 2 characters")
        .max(75, "Country must not exceed 75 characters")
        .optional()
        .default("India"),

      addressType: z
        .enum(["Home", "Work", "Other"], {
          message: "Address type must be Home, Work, or Other",
        })
        .optional()
        .default("Home"),

      isDefault: z.boolean().optional().default(false),
    })
    .strict(),
});

export const getAllMyAddressesValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "fullName", "city", "addressType"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      addressType: z.enum(["Home", "Work", "Other"]).optional(),
    })
    .strict(),
});

export const getMyDefaultAddressValidator = z.object({
  query: z.object({}).strict(),
});

export const getMyAddressByIdValidator = z.object({
  params: addressIdParamSchema,
});

export const updateMyAddressValidator = z.object({
  params: addressIdParamSchema,
  body: z
    .object({
      fullName: z
        .string()
        .trim()
        .min(3, "Full name must be at least 3 characters")
        .max(75, "Full name must not exceed 75 characters")
        .optional(),

      phoneNumber: z
        .string()
        .trim()
        .regex(indianPhoneRegex, "Provide a valid 10-digit Indian phone number")
        .optional(),

      alternatePhoneNumber: z
        .string()
        .trim()
        .regex(
          alternatePhoneRegex,
          "Provide a valid 10-digit Indian phone number",
        )
        .optional(),

      addressLine1: z
        .string()
        .trim()
        .min(5, "Address line 1 must be at least 5 characters")
        .max(150, "Address line 1 must not exceed 150 characters")
        .optional(),

      addressLine2: z
        .string()
        .trim()
        .max(150, "Address line 2 must not exceed 150 characters")
        .optional(),

      landmark: z
        .string()
        .trim()
        .max(100, "Landmark must not exceed 100 characters")
        .optional(),

      city: z
        .string()
        .trim()
        .min(2, "City must be at least 2 characters")
        .max(75, "City must not exceed 75 characters")
        .optional(),

      state: z
        .string()
        .trim()
        .min(2, "State must be at least 2 characters")
        .max(75, "State must not exceed 75 characters")
        .optional(),

      postalCode: z
        .string()
        .trim()
        .regex(indianPinRegex, "Provide a valid 6-digit Indian PIN code")
        .optional(),

      country: z
        .string()
        .trim()
        .min(2, "Country must be at least 2 characters")
        .max(75, "Country must not exceed 75 characters")
        .optional(),

      addressType: z
        .enum(["Home", "Work", "Other"], {
          message: "Address type must be Home, Work, or Other",
        })
        .optional(),

      isDefault: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided to update",
    }),
});

export const setMyDefaultAddressValidator = z.object({
  params: addressIdParamSchema,
});

export const deleteMyAddressValidator = z.object({
  params: addressIdParamSchema,
});

// Only Admins

export const getAddressStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const getAllAddressesAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum([
          "createdAt",
          "updatedAt",
          "fullName",
          "city",
          "state",
          "addressType",
        ])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      userId: z
        .string()
        .trim()
        .regex(objectIdRegex, "Invalid user ID format")
        .optional(),
      addressType: z.enum(["Home", "Work", "Other"]).optional(),
      isDefault: z.enum(["true", "false"]).optional(),
      city: z.string().trim().max(75).optional(),
      state: z.string().trim().max(75).optional(),
      postalCode: z
        .string()
        .trim()
        .regex(indianPinRegex, "Provide a valid 6-digit Indian PIN code")
        .optional(),
    })
    .strict(),
});

export const getUserAddressesAdminValidator = z.object({
  params: userIdParamSchema,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "fullName", "city", "addressType"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      addressType: z.enum(["Home", "Work", "Other"]).optional(),
    })
    .strict(),
});

export const getAddressByIdAdminValidator = z.object({
  params: addressIdParamSchema,
});

export const deleteAddressByIdAdminValidator = z.object({
  params: addressIdParamSchema,
});
