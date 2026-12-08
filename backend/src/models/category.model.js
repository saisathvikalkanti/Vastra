import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [75, "Category name must not exceed 75 characters"],
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [2, "Slug must be at least 2 characters"],
      maxlength: [100, "Slug must not exceed 100 characters"],
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug can only contain lowercase letters, numbers, and hyphens",
      ],
    },

    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description must not exceed 500 characters"],
    },

    image: {
      publicId: {
        type: String,
        default: "",
      },
      secureUrl: {
        type: String,
        default: "",
      },
    },

    parentCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    displayOrder: {
      type: Number,
      default: 0,
      min: [0, "Display order must be 0 or greater"],
    },
  },
  { timestamps: true },
);

categorySchema.index({ parentCategory: 1, isActive: 1 });
categorySchema.index({ displayOrder: 1, createdAt: -1 });

const Category = mongoose.model("Category", categorySchema);

export default Category;
