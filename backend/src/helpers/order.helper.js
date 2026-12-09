import crypto from "crypto";
import Product from "../models/product.model.js";

export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_CHARGE = 79;

export const CANCELLABLE_BY_CUSTOMER_STATUSES = ["Pending", "Confirmed"];

export const ALLOWED_STATUS_TRANSITIONS = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Packed", "Cancelled"],
  Packed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

export const generateOrderNumber = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const randomDigits = crypto.randomInt(100000, 999999);

  return `VAS-${year}${month}${day}-${randomDigits}`;
};

export const buildShippingAddressSnapshot = (address) => ({
  fullName: address.fullName,
  phoneNumber: address.phoneNumber,
  alternatePhoneNumber: address.alternatePhoneNumber || "",
  addressLine1: address.addressLine1,
  addressLine2: address.addressLine2 || "",
  landmark: address.landmark || "",
  city: address.city,
  state: address.state,
  postalCode: address.postalCode,
  country: address.country || "India",
  addressType: address.addressType || "Home",
});

export const calculateOrderPricing = (orderItems, couponDiscount = 0) => {
  let subtotal = 0;
  let productDiscount = 0;

  for (const item of orderItems) {
    subtotal += item.price * item.quantity;
    productDiscount += (item.price - item.unitPrice) * item.quantity;
  }

  const netAmount = Math.max(0, subtotal - productDiscount - couponDiscount);
  const shippingCharge =
    netAmount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_CHARGE;
  const totalAmount = netAmount + shippingCharge;

  return {
    subtotal,
    productDiscount,
    couponDiscount,
    shippingCharge,
    totalAmount,
  };
};

export const restoreOrderStock = async (items) => {
  if (!items || items.length === 0) return;

  await Promise.all(
    items.map((item) =>
      Product.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity } }
      ).catch((err) =>
        console.error(`Failed to restore stock for product ${item.product}:`, err)
      )
    )
  );
};
