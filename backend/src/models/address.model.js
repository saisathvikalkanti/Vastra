import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: [3, "Full name must be at least 3 characters"],
      maxlength: [75, "Full name must not exceed 75 characters"],
    },

    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, "Provide a valid 10-digit Indian phone number"],
    },

    alternatePhoneNumber: {
      type: String,
      default: "",
      trim: true,
      match: [
        /^$|^[6-9]\d{9}$/,
        "Provide a valid 10-digit Indian phone number",
      ],
    },

    addressLine1: {
      type: String,
      required: true,
      trim: true,
      minlength: [5, "Address line 1 must be at least 5 characters"],
      maxlength: [150, "Address line 1 must not exceed 150 characters"],
    },

    addressLine2: {
      type: String,
      default: "",
      trim: true,
      maxlength: [150, "Address line 2 must not exceed 150 characters"],
    },

    landmark: {
      type: String,
      default: "",
      trim: true,
      maxlength: [100, "Landmark must not exceed 100 characters"],
    },

    city: {
      type: String,
      required: true,
      trim: true,
      minlength: [2, "City must be at least 2 characters"],
      maxlength: [75, "City must not exceed 75 characters"],
    },

    state: {
      type: String,
      required: true,
      trim: true,
      minlength: [2, "State must be at least 2 characters"],
      maxlength: [75, "State must not exceed 75 characters"],
    },

    postalCode: {
      type: String,
      required: true,
      trim: true,
      match: [/^[1-9][0-9]{5}$/, "Provide a valid 6-digit Indian PIN code"],
    },

    country: {
      type: String,
      required: true,
      trim: true,
      minlength: [2, "Country must be at least 2 characters"],
      maxlength: [75, "Country must not exceed 75 characters"],
      default: "India",
    },

    addressType: {
      type: String,
      enum: ["Home", "Work", "Other"],
      default: "Home",
    },

    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

addressSchema.index({ userId: 1, isDefault: 1 });
addressSchema.index({ userId: 1, createdAt: -1 });

const Address = mongoose.model("Address", addressSchema);

export default Address;
