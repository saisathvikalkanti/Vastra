import { z } from "zod";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const indianPhoneRegex = /^[6-9]\d{9}$/;
const cryptoTokenRegex = /^[0-9a-fA-F]{64}$/;

export const registerValidator = z.object({
  body: z
    .object({
      name: z
        .string({ required_error: "Name is required" })
        .trim()
        .min(3, "Name must be at least 3 characters")
        .max(75, "Name must not exceed 75 characters"),

      email: z
        .string({ required_error: "Email is required" })
        .trim()
        .toLowerCase()
        .regex(emailRegex, "Provide a valid email address"),

      phoneNumber: z
        .string({ required_error: "Phone number is required" })
        .trim()
        .regex(
          indianPhoneRegex,
          "Provide a valid 10-digit Indian phone number",
        ),

      password: z
        .string({ required_error: "Password is required" })
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password must not exceed 128 characters"),

      gender: z.preprocess(
        (val) => (val === "" ? undefined : val),
        z
          .enum(["Male", "Female", "Others", "Prefer not to say"], {
            message:
              "Gender must be Male, Female, Others, or Prefer not to say",
          })
          .optional()
          .default("Prefer not to say"),
      ),
    })
    .strict(),
});

export const verifyEmailValidator = z.object({
  params: z
    .object({
      token: z
        .string({ required_error: "Verification token is required" })
        .trim()
        .regex(cryptoTokenRegex, "Invalid or malformed verification token"),
    })
    .strict(),
});

export const resendEmailVerificationValidator = z.object({
  body: z
    .object({
      email: z
        .string({ required_error: "Email is required" })
        .trim()
        .toLowerCase()
        .regex(emailRegex, "Provide a valid email address"),
    })
    .strict(),
});

export const loginValidator = z.object({
  body: z
    .object({
      email: z
        .string({ required_error: "Email is required" })
        .trim()
        .toLowerCase()
        .regex(emailRegex, "Provide a valid email address"),

      password: z
        .string({ required_error: "Password is required" })
        .min(1, "Password is required")
        .max(128, "Password must not exceed 128 characters"),
    })
    .strict(),
});

export const getCurrentUserValidator = z.object({
  query: z.object({}).strict(),
});

export const forgotPasswordValidator = z.object({
  body: z
    .object({
      email: z
        .string({ required_error: "Email is required" })
        .trim()
        .toLowerCase()
        .regex(emailRegex, "Provide a valid email address"),
    })
    .strict(),
});

export const resetPasswordValidator = z.object({
  params: z
    .object({
      token: z
        .string({ required_error: "Reset token is required" })
        .trim()
        .regex(cryptoTokenRegex, "Invalid or malformed reset token"),
    })
    .strict(),
  body: z
    .object({
      password: z
        .string({ required_error: "New password is required" })
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password must not exceed 128 characters"),

      confirmPassword: z.string({
        required_error: "Confirm password is required",
      }),
    })
    .strict()
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }),
});

export const changePasswordValidator = z.object({
  body: z
    .object({
      currentPassword: z
        .string({ required_error: "Current password is required" })
        .min(1, "Current password is required")
        .max(128, "Password must not exceed 128 characters"),

      newPassword: z
        .string({ required_error: "New password is required" })
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password must not exceed 128 characters"),

      confirmPassword: z.string({
        required_error: "Confirm password is required",
      }),
    })
    .strict()
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: "New password must be different from current password",
      path: ["newPassword"],
    }),
});
