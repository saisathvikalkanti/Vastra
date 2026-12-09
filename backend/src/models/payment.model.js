import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
      min: [0, "Payment amount must be 0 or greater"],
    },

    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      trim: true,
    },

    paymentMethod: {
      type: String,
      enum: ["COD", "Online"],
      required: true,
      index: true,
    },

    paymentChannel: {
      type: String,
      enum: ["Cash", "UPI", "Card", "NetBanking", "Wallet"],
      default: "Cash",
    },

    provider: {
      type: String,
      default: "VastraPay",
      trim: true,
    },

    gatewayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },

    transactionId: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },

    status: {
      type: String,
      enum: ["Initiated", "Paid", "Failed", "Refunded"],
      default: "Initiated",
      index: true,
    },

    failureReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: [300, "Failure reason must not exceed 300 characters"],
    },

    refundAmount: {
      type: Number,
      default: 0,
      min: [0, "Refund amount must be 0 or greater"],
    },

    refundReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: [300, "Refund reason must not exceed 300 characters"],
    },

    paidAt: {
      type: Date,
      default: null,
    },

    refundedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ orderId: 1, status: 1 });
paymentSchema.index({ status: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
