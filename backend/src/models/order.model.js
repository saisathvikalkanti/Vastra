import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },

  name: {
    type: String,
    required: true,
    trim: true,
  },

  slug: {
    type: String,
    required: true,
    trim: true,
  },

  sku: {
    type: String,
    required: true,
    trim: true,
  },

  image: {
    type: String,
    default: "",
  },

  size: {
    type: String,
    default: "",
  },

  color: {
    type: String,
    default: "",
    trim: true,
  },

  quantity: {
    type: Number,
    required: true,
    min: [1, "Quantity must be at least 1"],
  },

  price: {
    type: Number,
    required: true,
    min: [0, "Price must be 0 or greater"],
  },

  unitPrice: {
    type: Number,
    required: true,
    min: [0, "Unit price must be 0 or greater"],
  },

  itemSubtotal: {
    type: Number,
    required: true,
    min: [0, "Item subtotal must be 0 or greater"],
  },
});

const shippingAddressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    alternatePhoneNumber: { type: String, default: "", trim: true },
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, default: "", trim: true },
    landmark: { type: String, default: "", trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, default: "India", trim: true },
    addressType: {
      type: String,
      enum: ["Home", "Work", "Other"],
      default: "Home",
    },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: [
      "Pending",
      "Confirmed",
      "Packed",
      "Shipped",
      "Delivered",
      "Cancelled",
    ],
    required: true,
  },

  note: {
    type: String,
    default: "",
    trim: true,
    maxlength: [300, "Note must not exceed 300 characters"],
  },

  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "Order must contain at least one item",
      },
    },

    shippingAddress: {
      type: shippingAddressSnapshotSchema,
      required: true,
    },

    pricing: {
      subtotal: {
        type: Number,
        required: true,
        min: [0, "Subtotal must be 0 or greater"],
      },
      productDiscount: {
        type: Number,
        default: 0,
        min: [0, "Product discount must be 0 or greater"],
      },
      couponDiscount: {
        type: Number,
        default: 0,
        min: [0, "Coupon discount must be 0 or greater"],
      },
      shippingCharge: {
        type: Number,
        default: 0,
        min: [0, "Shipping charge must be 0 or greater"],
      },
      totalAmount: {
        type: Number,
        required: true,
        min: [0, "Total amount must be 0 or greater"],
      },
    },

    coupon: {
      couponId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Coupon",
        default: null,
      },
      code: {
        type: String,
        default: "",
        trim: true,
      },
      discountAmount: {
        type: Number,
        default: 0,
        min: [0, "Coupon discount amount must be 0 or greater"],
      },
    },

    paymentMethod: {
      type: String,
      enum: ["COD", "Online"],
      default: "COD",
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending",
      index: true,
    },

    paymentDetails: {
      provider: {
        type: String,
        default: "",
        trim: true,
      },
      transactionId: {
        type: String,
        default: "",
        trim: true,
      },
      paidAt: {
        type: Date,
        default: null,
      },
    },

    orderStatus: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Packed",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
      index: true,
    },

    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: [300, "Order notes must not exceed 300 characters"],
    },

    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },

    deliveredAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: [300, "Cancellation reason must not exceed 300 characters"],
    },
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
