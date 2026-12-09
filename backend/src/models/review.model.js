import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },

    rating: {
      type: Number,
      required: true,
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating cannot exceed 5"],
    },

    title: {
      type: String,
      default: "",
      trim: true,
      maxlength: [100, "Review title must not exceed 100 characters"],
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: [5, "Review comment must be at least 5 characters"],
      maxlength: [1000, "Review comment must not exceed 1000 characters"],
    },

    isVerifiedPurchase: {
      type: Boolean,
      default: false,
    },

    isApproved: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ product: 1, userId: 1 }, { unique: true });
reviewSchema.index({ product: 1, isApproved: 1, createdAt: -1 });

const Review = mongoose.model("Review", reviewSchema);

export default Review;
