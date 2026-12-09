import mongoose from "mongoose";

const productImageSchema = new mongoose.Schema({
  publicId: {
    type: String,
    required: true,
  },
  secureUrl: {
    type: String,
    required: true,
  },
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
      maxlength: [150, "Product name must not exceed 150 characters"],
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [2, "Slug must be at least 2 characters"],
      maxlength: [180, "Slug must not exceed 180 characters"],
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug can only contain lowercase letters, numbers, and hyphens",
      ],
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [2000, "Description must not exceed 2000 characters"],
    },

    brand: {
      type: String,
      default: "Vastra",
      trim: true,
      minlength: [2, "Brand must be at least 2 characters"],
      maxlength: [75, "Brand must not exceed 75 characters"],
    },

    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [3, "SKU must be at least 3 characters"],
      maxlength: [50, "SKU must not exceed 50 characters"],
      match: [
        /^[A-Z0-9-]+$/,
        "SKU can only contain uppercase letters, numbers, and hyphens",
      ],
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },

    price: {
      type: Number,
      required: true,
      min: [0, "Price must be 0 or greater"],
    },

    discountPrice: {
      type: Number,
      default: null,
      min: [0, "Discount price must be 0 or greater"],
    },

    stock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Stock must be 0 or greater"],
    },

    sizes: {
      type: [String],
      enum: ["XS", "S", "M", "L", "XL", "XXL", "Free Size"],
      default: [],
    },

    colors: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [40, "Color name must not exceed 40 characters"],
        },
      ],
      default: [],
    },

    fabric: {
      type: String,
      default: "",
      trim: true,
      maxlength: [75, "Fabric must not exceed 75 characters"],
    },

    gender: {
      type: String,
      enum: ["Men", "Women", "Unisex", "Kids"],
      default: "Unisex",
      index: true,
    },

    images: {
      type: [productImageSchema],
      default: [],
    },

    averageRating: {
      type: Number,
      default: 0,
      min: [0, "Average rating must be between 0 and 5"],
      max: [5, "Average rating must be between 0 and 5"],
    },

    numReviews: {
      type: Number,
      default: 0,
      min: [0, "Number of reviews must be 0 or greater"],
    },

    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true },
);

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ price: 1, isActive: 1 });
productSchema.index({ isFeatured: 1, isActive: 1 });
productSchema.index({ createdAt: -1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
