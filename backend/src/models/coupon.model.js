import mongoose from "mongoose";

const couponUsageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    usedCount: {
      type: Number,
      default: 1,
      min: [1, "Used count must be at least 1"],
    },
  },
  { _id: false }
);

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [3, "Coupon code must be at least 3 characters"],
      maxlength: [30, "Coupon code must not exceed 30 characters"],
      match: [
        /^[A-Z0-9_-]+$/,
        "Coupon code can only contain uppercase letters, numbers, hyphens, and underscores",
      ],
      index: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [300, "Description must not exceed 300 characters"],
    },

    discountType: {
      type: String,
      enum: ["Percentage", "Flat"],
      required: true,
    },

    discountValue: {
      type: Number,
      required: true,
      min: [1, "Discount value must be at least 1"],
    },

    minOrderAmount: {
      type: Number,
      default: 0,
      min: [0, "Minimum order amount must be 0 or greater"],
    },

    maxDiscountAmount: {
      type: Number,
      default: null,
      min: [0, "Maximum discount amount must be 0 or greater"],
    },

    usageLimit: {
      type: Number,
      default: null,
      min: [1, "Usage limit must be at least 1"],
    },

    usedCount: {
      type: Number,
      default: 0,
      min: [0, "Used count must be 0 or greater"],
    },

    perUserLimit: {
      type: Number,
      default: 1,
      min: [1, "Per-user limit must be at least 1"],
    },

    usedBy: {
      type: [couponUsageSchema],
      default: [],
    },

    startsAt: {
      type: Date,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

couponSchema.index({ isActive: 1, expiresAt: 1 });

const Coupon = mongoose.model("Coupon", couponSchema);

export default Coupon;
