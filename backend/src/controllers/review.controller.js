import {
  escapeRegex,
  getPaginationParams,
  buildPagination,
  getStartOfToday,
} from "../helpers/query.helper.js";
import {
  recalculateProductRating,
  getProductRatingBreakdown,
  checkVerifiedPurchase,
} from "../helpers/review.helper.js";
import { checkUserStatus } from "../helpers/user.helper.js";
import Product from "../models/product.model.js";
import Review from "../models/review.model.js";

// Public (Storefront)

export const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      rating,
      verifiedOnly,
    } = req.query;

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    }).select("name slug averageRating numReviews");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const filter = { product: product._id, isApproved: true };

    if (rating !== undefined) filter.rating = Number(rating);
    if (verifiedOnly === "true") filter.isVerifiedPurchase = true;

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [reviews, totalReviews, ratingBreakdown] = await Promise.all([
      Review.find(filter)
        .populate("userId", "name avatar")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Review.countDocuments(filter),
      getProductRatingBreakdown(product._id),
    ]);

    return res.status(200).json({
      success: true,
      message: "Product reviews fetched successfully",
      data: {
        product,
        ratingBreakdown,
        reviews,
        pagination: buildPagination({
          totalItems: totalReviews,
          pageNumber,
          limitNumber,
          totalKey: "totalReviews",
        }),
      },
    });
  } catch (error) {
    console.error("Get product reviews error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching product reviews",
    });
  }
};

// Authenticated Users (Customers & Admins)

export const createReview = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { productId } = req.params;
    const { rating, title, comment } = req.body;

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or unavailable",
      });
    }

    const existingReview = await Review.findOne({
      product: product._id,
      userId: user._id,
    });

    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    const isVerifiedPurchase = await checkVerifiedPurchase(
      user._id,
      product._id
    );

    const newReview = await Review.create({
      userId: user._id,
      product: product._id,
      rating,
      title,
      comment,
      isVerifiedPurchase,
    });

    await recalculateProductRating(product._id);
    await newReview.populate("userId", "name avatar");

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      data: {
        review: newReview,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    console.error("Create review error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while submitting review",
    });
  }
};

export const getAllMyReviews = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      rating,
    } = req.query;

    const filter = { userId: user._id };

    if (rating !== undefined) filter.rating = Number(rating);

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [reviews, totalReviews] = await Promise.all([
      Review.find(filter)
        .populate("product", "name slug images price discountPrice")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Review.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Your reviews fetched successfully",
      data: {
        reviews,
        pagination: buildPagination({
          totalItems: totalReviews,
          pageNumber,
          limitNumber,
          totalKey: "totalReviews",
        }),
      },
    });
  } catch (error) {
    console.error("Get all my reviews error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching your reviews",
    });
  }
};

export const updateMyReview = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { reviewId } = req.params;
    const { rating, title, comment } = req.body;

    const review = await Review.findOne({
      _id: reviewId,
      userId: user._id,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    let hasChanges = false;
    let ratingChanged = false;

    if (rating !== undefined && rating !== review.rating) {
      review.rating = rating;
      hasChanges = true;
      ratingChanged = true;
    }

    if (title !== undefined && title !== review.title) {
      review.title = title;
      hasChanges = true;
    }

    if (comment !== undefined && comment !== review.comment) {
      review.comment = comment;
      hasChanges = true;
    }

    if (!hasChanges) {
      return res.status(200).json({
        success: true,
        message: "No changes made. All provided values are already up to date",
        data: {
          review,
        },
      });
    }

    await review.save();

    if (ratingChanged) {
      await recalculateProductRating(review.product);
    }

    return res.status(200).json({
      success: true,
      message: "Review updated successfully",
      data: {
        review,
      },
    });
  } catch (error) {
    console.error("Update my review error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating review",
    });
  }
};

export const deleteMyReview = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { reviewId } = req.params;

    const review = await Review.findOne({
      _id: reviewId,
      userId: user._id,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    const productId = review.product;

    await Review.findByIdAndDelete(review._id);
    await recalculateProductRating(productId);

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("Delete my review error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting review",
    });
  }
};

// Only Admins

export const getReviewStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [
      totalReviews,
      approvedReviews,
      hiddenReviews,
      verifiedPurchaseReviews,
      newToday,
      avgAgg,
    ] = await Promise.all([
      Review.countDocuments(),
      Review.countDocuments({ isApproved: true }),
      Review.countDocuments({ isApproved: false }),
      Review.countDocuments({ isVerifiedPurchase: true }),
      Review.countDocuments({ createdAt: { $gte: startOfToday } }),
      Review.aggregate([
        { $match: { isApproved: true } },
        { $group: { _id: null, average: { $avg: "$rating" } } },
      ]),
    ]);

    const averagePlatformRating = avgAgg[0]
      ? Math.round(avgAgg[0].average * 10) / 10
      : 0;

    return res.status(200).json({
      success: true,
      message: "Review statistics fetched successfully",
      data: {
        stats: {
          totalReviews,
          approvedReviews,
          hiddenReviews,
          verifiedPurchaseReviews,
          averagePlatformRating,
          newToday,
        },
      },
    });
  } catch (error) {
    console.error("Get review stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching review statistics",
    });
  }
};

export const getAllReviewsAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      product,
      userId,
      rating,
      isApproved,
      isVerifiedPurchase,
    } = req.query;

    const filter = {};

    if (product) filter.product = product;
    if (userId) filter.userId = userId;
    if (rating !== undefined) filter.rating = Number(rating);
    if (isApproved !== undefined) filter.isApproved = isApproved === "true";
    if (isVerifiedPurchase !== undefined) {
      filter.isVerifiedPurchase = isVerifiedPurchase === "true";
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { comment: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [reviews, totalReviews] = await Promise.all([
      Review.find(filter)
        .populate("userId", "name email avatar")
        .populate("product", "name slug sku")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Review.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Reviews fetched successfully",
      data: {
        reviews,
        pagination: buildPagination({
          totalItems: totalReviews,
          pageNumber,
          limitNumber,
          totalKey: "totalReviews",
        }),
      },
    });
  } catch (error) {
    console.error("Get all reviews admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching reviews",
    });
  }
};

export const getReviewByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { reviewId } = req.params;

    const review = await Review.findById(reviewId)
      .populate("userId", "name email avatar")
      .populate("product", "name slug sku");

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review fetched successfully",
      data: {
        review,
      },
    });
  } catch (error) {
    console.error("Get review by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching review",
    });
  }
};

export const toggleReviewApprovalAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { reviewId } = req.params;
    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    review.isApproved = !review.isApproved;
    await review.save();
    await recalculateProductRating(review.product);

    return res.status(200).json({
      success: true,
      message: review.isApproved
        ? "Review approved successfully"
        : "Review hidden successfully",
      data: {
        review,
      },
    });
  } catch (error) {
    console.error("Toggle review approval admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating review approval status",
    });
  }
};

export const deleteReviewByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { reviewId } = req.params;
    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    const productId = review.product;

    await Review.findByIdAndDelete(review._id);
    await recalculateProductRating(productId);

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("Delete review by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting review",
    });
  }
};
