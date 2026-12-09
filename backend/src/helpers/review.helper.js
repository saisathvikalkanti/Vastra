import mongoose from "mongoose";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import Review from "../models/review.model.js";

export const recalculateProductRating = async (productId) => {
  const objectId =
    typeof productId === "string"
      ? new mongoose.Types.ObjectId(productId)
      : productId;

  const stats = await Review.aggregate([
    { $match: { product: objectId, isApproved: true } },
    {
      $group: {
        _id: "$product",
        numReviews: { $sum: 1 },
        averageRating: { $avg: "$rating" },
      },
    },
  ]);

  const numReviews = stats[0]?.numReviews || 0;
  const averageRating = stats[0]
    ? Math.round(stats[0].averageRating * 10) / 10
    : 0;

  await Product.findByIdAndUpdate(objectId, {
    numReviews,
    averageRating,
  });

  return { numReviews, averageRating };
};

export const getProductRatingBreakdown = async (productId) => {
  const objectId =
    typeof productId === "string"
      ? new mongoose.Types.ObjectId(productId)
      : productId;

  const grouped = await Review.aggregate([
    { $match: { product: objectId, isApproved: true } },
    {
      $group: {
        _id: "$rating",
        count: { $sum: 1 },
      },
    },
  ]);

  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  for (const item of grouped) {
    if (breakdown[item._id] !== undefined) {
      breakdown[item._id] = item.count;
    }
  }

  return breakdown;
};

export const checkVerifiedPurchase = async (userId, productId) => {
  const deliveredOrder = await Order.exists({
    userId,
    "items.product": productId,
    orderStatus: "Delivered",
  });

  return Boolean(deliveredOrder);
};

export const cleanupUserReviews = async (userId) => {
  const reviewedProductIds = await Review.distinct("product", { userId });

  if (reviewedProductIds.length === 0) return;

  await Review.deleteMany({ userId });

  await Promise.all(
    reviewedProductIds.map((productId) =>
      recalculateProductRating(productId).catch((err) =>
        console.error(`Failed to recalculate rating for ${productId}:`, err)
      )
    )
  );
};
