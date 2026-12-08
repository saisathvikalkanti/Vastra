import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: [3, "Name must be at least 3 characters"],
      maxlength: [75, "Name must not exceed 75 characters"],
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
        "Provide a valid email address",
      ],
    },

    phoneNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, "Provide a valid 10-digit Indian phone number"],
    },

    password: {
      type: String,
      required: true,
      minlength: [8, "Password must be at least 8 characters"],
      maxlength: [128, "Password must not exceed 128 characters"],
      select: false,
    },

    avatar: {
      publicId: {
        type: String,
        default: "",
      },
      secureUrl: {
        type: String,
        default: "",
      },
    },

    role: {
      type: String,
      enum: ["Customer", "Admin"],
      default: "Customer",
    },

    gender: {
      type: String,
      enum: ["Male", "Female", "Others", "Prefer not to say"],
      default: "Prefer not to say",
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    emailVerificationToken: {
      type: String,
      default: null,
      select: false,
    },

    emailVerificationTokenExpiry: {
      type: Date,
      default: null,
      select: false,
    },

    passwordResetToken: {
      type: String,
      default: null,
      select: false,
    },

    passwordResetTokenExpiry: {
      type: Date,
      default: null,
      select: false,
    },

    requestedUpdateEmail: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
        "Provide a valid email address",
      ],
    },

    emailChangeToken: {
      type: String,
      default: null,
      select: false,
    },

    emailChangeTokenExpiry: {
      type: Date,
      default: null,
      select: false,
    },

    isUserActive: {
      type: Boolean,
      default: true,
    },

    isUserSuspended: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, isUserActive: 1, isUserSuspended: 1 });
userSchema.index(
  { requestedUpdateEmail: 1 },
  {
    unique: true,
    partialFilterExpression: { requestedUpdateEmail: { $type: "string" } },
  }
);

const User = mongoose.model("User", userSchema);

export default User;
