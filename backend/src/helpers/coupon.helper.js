import Coupon from "../models/coupon.model.js";

export const calculateCouponDiscount = (coupon, orderNetAmount) => {
  if (!coupon || orderNetAmount <= 0) return 0;

  let discount = 0;

  if (coupon.discountType === "Percentage") {
    discount = Math.round((orderNetAmount * coupon.discountValue) / 100);
    if (
      coupon.maxDiscountAmount !== null &&
      discount > coupon.maxDiscountAmount
    ) {
      discount = coupon.maxDiscountAmount;
    }
  } else {
    discount = coupon.discountValue;
  }

  return Math.min(discount, orderNetAmount);
};

export const validateAndCalculateCoupon = async ({
  code,
  userId,
  orderNetAmount,
}) => {
  const normalizedCode = code.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalizedCode });

  if (!coupon) {
    return { error: "Invalid coupon code", statusCode: 404 };
  }

  if (!coupon.isActive) {
    return { error: "This coupon is currently inactive", statusCode: 400 };
  }

  const now = new Date();

  if (coupon.startsAt && now < coupon.startsAt) {
    return { error: "This coupon is not active yet", statusCode: 400 };
  }

  if (now > coupon.expiresAt) {
    return { error: "This coupon has expired", statusCode: 400 };
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return {
      error: "This coupon has reached its maximum usage limit",
      statusCode: 400,
    };
  }

  const userUsage = coupon.usedBy.find((entry) =>
    entry.userId.equals(userId)
  );

  if (userUsage && userUsage.usedCount >= coupon.perUserLimit) {
    return {
      error: "You have already used this coupon the maximum number of times",
      statusCode: 400,
    };
  }

  if (orderNetAmount < coupon.minOrderAmount) {
    return {
      error: `Minimum order amount of ₹${coupon.minOrderAmount} is required to apply this coupon`,
      statusCode: 400,
    };
  }

  const discountAmount = calculateCouponDiscount(coupon, orderNetAmount);

  return {
    coupon,
    discountAmount,
  };
};

export const recordCouponUsage = async (couponId, userId) => {
  const coupon = await Coupon.findById(couponId);
  if (!coupon) return;

  coupon.usedCount += 1;

  const existingEntry = coupon.usedBy.find((entry) =>
    entry.userId.equals(userId)
  );

  if (existingEntry) {
    existingEntry.usedCount += 1;
  } else {
    coupon.usedBy.push({ userId, usedCount: 1 });
  }

  await coupon.save();
};

export const releaseCouponUsage = async (couponId, userId) => {
  if (!couponId) return;

  try {
    const coupon = await Coupon.findById(couponId);
    if (!coupon) return;

    if (coupon.usedCount > 0) {
      coupon.usedCount -= 1;
    }

    const entryIndex = coupon.usedBy.findIndex((entry) =>
      entry.userId.equals(userId)
    );

    if (entryIndex !== -1) {
      if (coupon.usedBy[entryIndex].usedCount > 1) {
        coupon.usedBy[entryIndex].usedCount -= 1;
      } else {
        coupon.usedBy.splice(entryIndex, 1);
      }
    }

    await coupon.save();
  } catch (error) {
    console.error(`Failed to release coupon usage for ${couponId}:`, error);
  }
};
