import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const indianPhoneRegex = /^[6-9]\d{9}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const cryptoTokenRegex = /^[0-9a-fA-F]{64}$/;

const userIdParamSchema = z.object({
    userId: z
      .string({ required_error: "User ID is required" })
      .trim()
      .regex(objectIdRegex, "Invalid user ID format"),
  })
  .strict();

// Authenticated users (Customers & Admins)

export const getMyProfileValidator = z.object({
  query: z.object({}).strict(),
});

export const updateMyProfileValidator = z.object({
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(3, "Name must be at least 3 characters")
        .max(75, "Name must not exceed 75 characters")
        .optional(),

      phoneNumber: z
        .string()
        .trim()
        .regex(
          indianPhoneRegex,
          "Provide a valid 10-digit Indian phone number"
        )
        .optional(),

      gender: z
        .enum(["Male", "Female", "Others", "Prefer not to say"], {
          message: "Gender must be Male, Female, Others, or Prefer not to say",
        })
        .optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided to update",
    }),
});

export const requestMyEmailChangeValidator = z.object({
  body: z
    .object({
      newEmail: z
        .string({ required_error: "New email is required" })
        .trim()
        .toLowerCase()
        .regex(emailRegex, "Provide a valid email address"),
    })
    .strict(),
});

export const verifyMyChangedEmailValidator = z.object({
  params: z
    .object({
      token: z
        .string({ required_error: "Verification token is required" })
        .trim()
        .regex(cryptoTokenRegex, "Invalid or malformed verification token"),
    })
    .strict(),
});

export const cancelMyEmailChangeValidator = z.object({
  query: z.object({}).strict(),
});

export const toggleMyActivenessValidator = z.object({
  body: z
    .object({
      password: z
        .string({ required_error: "Password is required" })
        .min(1, "Password is required"),
    })
    .strict(),
});

export const deleteMyAccountValidator = z.object({
  body: z
    .object({
      password: z
        .string({ required_error: "Password is required" })
        .min(1, "Password is required to delete your account"),
    })
    .strict(),
});

// Only Admins

export const getUserStatsValidator = z.object({
  query: z.object({}).strict(),
});

export const getAllUsersAdminValidator = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(["createdAt", "updatedAt", "name", "email"])
        .default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
      search: z.string().trim().max(75).optional(),
      role: z.enum(["Customer", "Admin"]).optional(),
      isUserActive: z.enum(["true", "false"]).optional(),
      isUserSuspended: z.enum(["true", "false"]).optional(),
      isEmailVerified: z.enum(["true", "false"]).optional(),
    })
    .strict(),
});

export const getUserByIdAdminValidator = z.object({
  params: userIdParamSchema,
});

export const updateUserRoleAdminValidator = z.object({
  params: userIdParamSchema,
  body: z
    .object({
      role: z.enum(["Customer", "Admin"], {
        message: "Role must be Customer or Admin",
      }),
    })
    .strict(),
});

export const toggleUserSuspensionAdminValidator = z.object({
  params: userIdParamSchema,
});

export const toggleUserActivenessAdminValidator = z.object({
  params: userIdParamSchema,
});

export const deleteUserByIdAdminValidator = z.object({
  params: userIdParamSchema,
});
