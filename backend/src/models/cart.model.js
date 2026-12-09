import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },

  quantity: {
    type: Number,
    required: true,
    min: [1, "Quantity must be at least 1"],
    max: [20, "Quantity cannot exceed 20 per item"],
    default: 1,
  },

  size: {
    type: String,
    enum: ["", "XS", "S", "M", "L", "XL", "XXL", "Free Size"],
    default: "",
  },

  color: {
    type: String,
    default: "",
    trim: true,
    maxlength: [40, "Color name must not exceed 40 characters"],
  },

  priceAtAdd: {
    type: Number,
    required: true,
    min: [0, "Price must be 0 or greater"],
  },
});

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

cartSchema.index({ "items.product": 1 });
cartSchema.index({ updatedAt: -1 });

const Cart = mongoose.model("Cart", cartSchema);

export default Cart;
