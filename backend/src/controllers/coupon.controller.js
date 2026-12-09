import { getPopulatedCartByUserId } from "../helpers/cart.helper.js";
import { validateAndCalculateCoupon } from "../helpers/coupon.helper.js";
import {
  escapeRegex,
  getPaginationParams,
  buildPagination,
  getStartOfToday,
} from "../helpers/query.helper.js";
import { formatCartResponse } from "../helpers/response.helper.js";
import { checkUserStatus } from "../helpers/user.helper.js";
import Coupon from "../models/coupon.model.js";

// Authenticated Users (Customers & Admins)

export const getAvailableCoupons = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const now = new Date();

    const coupons = await Coupon.find({
      isActive: true,
      startsAt: { $lte: now },
      expiresAt: { $gte: now },
      $or: [
        { usageLimit: null },
        { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
      ],
    })
      .select("-usedBy")
      .sort({ expiresAt: 1 });

    return res.status(200).json({
      success: true,
      message: "Available coupons fetched successfully",
      data: {
        coupons,
      },
    });
  } catch (error) {
    console.error("Get available coupons error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching available coupons",
    });
  }
};

export const applyCouponPreview = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { code, orderAmount } = req.body;

    let orderNetAmount = orderAmount;

    if (orderNetAmount === undefined) {
      const cart = await getPopulatedCartByUserId(user._id);

      if (!cart || cart.items.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Your cart is empty. Add items or provide an orderAmount",
        });
      }

      const formattedCart = formatCartResponse(cart, user._id);
      orderNetAmount = formattedCart.summary.totalAmount;
    }

    const result = await validateAndCalculateCoupon({
      code,
      userId: user._id,
      orderNetAmount,
    });

    if (result.error) {
      return res.status(result.statusCode || 400).json({
        success: false,
        message: result.error,
      });
    }

    const { coupon, discountAmount } = result;
    const finalAmount = Math.max(0, orderNetAmount - discountAmount);

    return res.status(200).json({
      success: true,
      message: "Coupon applied successfully",
      data: {
        coupon: {
          _id: coupon._id,
          code: coupon.code,
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          maxDiscountAmount: coupon.maxDiscountAmount,
          minOrderAmount: coupon.minOrderAmount,
          expiresAt: coupon.expiresAt,
        },
        orderAmount: orderNetAmount,
        discountAmount,
        finalAmount,
      },
    });
  } catch (error) {
    console.error("Apply coupon preview error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while applying coupon",
    });
  }
};

// Only Admins

export const getCouponStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const now = new Date();
    const startOfToday = getStartOfToday();

    const [
      totalCoupons,
      activeCoupons,
      inactiveCoupons,
      expiredCoupons,
      newToday,
      redemptionsAgg,
    ] = await Promise.all([
      Coupon.countDocuments(),
      Coupon.countDocuments({ isActive: true, expiresAt: { $gte: now } }),
      Coupon.countDocuments({ isActive: false }),
      Coupon.countDocuments({ expiresAt: { $lt: now } }),
      Coupon.countDocuments({ createdAt: { $gte: startOfToday } }),
      Coupon.aggregate([
        { $group: { _id: null, total: { $sum: "$usedCount" } } },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      message: "Coupon statistics fetched successfully",
      data: {
        stats: {
          totalCoupons,
          activeCoupons,
          inactiveCoupons,
          expiredCoupons,
          totalRedemptions: redemptionsAgg[0]?.total || 0,
          newToday,
        },
      },
    });
  } catch (error) {
    console.error("Get coupon stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching coupon statistics",
    });
  }
};

export const getAllCouponsAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      discountType,
      isActive,
      expired,
    } = req.query;

    const filter = {};
    const now = new Date();

    if (discountType) filter.discountType = discountType;
    if (isActive !== undefined) filter.isActive = isActive === "true";

    if (expired === "true") {
      filter.expiresAt = { $lt: now };
    } else if (expired === "false") {
      filter.expiresAt = { $gte: now };
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { code: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [coupons, totalCoupons] = await Promise.all([
      Coupon.find(filter)
        .select("-usedBy")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Coupon.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Coupons fetched successfully",
      data: {
        coupons,
        pagination: buildPagination({
          totalItems: totalCoupons,
          pageNumber,
          limitNumber,
          totalKey: "totalCoupons",
        }),
      },
    });
  } catch (error) {
    console.error("Get all coupons admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching coupons",
    });
  }
};

export const getCouponByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { couponId } = req.params;
    const coupon = await Coupon.findById(couponId).populate(
      "usedBy.userId",
      "name email"
    );

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon fetched successfully",
      data: {
        coupon,
      },
    });
  } catch (error) {
    console.error("Get coupon by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching coupon",
    });
  }
};

export const createCoupon = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      usageLimit,
      perUserLimit,
      startsAt,
      expiresAt,
      isActive,
    } = req.body;

    const existingCoupon = await Coupon.findOne({ code });

    if (existingCoupon) {
      return res.status(409).json({
        success: false,
        message: "Coupon with this code already exists",
      });
    }

    const newCoupon = await Coupon.create({
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount:
        discountType === "Percentage" ? maxDiscountAmount : null,
      usageLimit,
      perUserLimit,
      startsAt: startsAt || new Date(),
      expiresAt,
      isActive,
    });

    return res.status(201).json({
      success: true,
      message: "Coupon created successfully",
      data: {
        coupon: newCoupon,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Coupon with this code already exists",
      });
    }

    console.error("Create coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while creating coupon",
    });
  }
};

export const updateCoupon = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { couponId } = req.params;
    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      usageLimit,
      perUserLimit,
      startsAt,
      expiresAt,
      isActive,
    } = req.body;

    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    const nextDiscountType =
      discountType !== undefined ? discountType : coupon.discountType;
    const nextDiscountValue =
      discountValue !== undefined ? discountValue : coupon.discountValue;

    if (nextDiscountType === "Percentage" && nextDiscountValue > 90) {
      return res.status(400).json({
        success: false,
        message: "Percentage discount cannot exceed 90%",
      });
    }

    const nextStartsAt = startsAt !== undefined ? startsAt : coupon.startsAt;
    const nextExpiresAt =
      expiresAt !== undefined ? expiresAt : coupon.expiresAt;

    if (nextExpiresAt <= nextStartsAt) {
      return res.status(400).json({
        success: false,
        message: "Expiry date must be later than the start date",
      });
    }

    let hasChanges = false;

    if (code !== undefined && code !== coupon.code) {
      const existingCode = await Coupon.findOne({
        _id: { $ne: coupon._id },
        code,
      });

      if (existingCode) {
        return res.status(409).json({
          success: false,
          message: "Coupon with this code already exists",
        });
      }

      coupon.code = code;
      hasChanges = true;
    }

    if (description !== undefined && description !== coupon.description) {
      coupon.description = description;
      hasChanges = true;
    }

    if (discountType !== undefined && discountType !== coupon.discountType) {
      coupon.discountType = discountType;
      if (discountType === "Flat") {
        coupon.maxDiscountAmount = null;
      }
      hasChanges = true;
    }

    if (discountValue !== undefined && discountValue !== coupon.discountValue) {
      coupon.discountValue = discountValue;
      hasChanges = true;
    }

    if (
      minOrderAmount !== undefined &&
      minOrderAmount !== coupon.minOrderAmount
    ) {
      coupon.minOrderAmount = minOrderAmount;
      hasChanges = true;
    }

    if (
      maxDiscountAmount !== undefined &&
      maxDiscountAmount !== coupon.maxDiscountAmount
    ) {
      coupon.maxDiscountAmount =
        coupon.discountType === "Percentage" ? maxDiscountAmount : null;
      hasChanges = true;
    }

    if (usageLimit !== undefined && usageLimit !== coupon.usageLimit) {
      coupon.usageLimit = usageLimit;
      hasChanges = true;
    }

    if (perUserLimit !== undefined && perUserLimit !== coupon.perUserLimit) {
      coupon.perUserLimit = perUserLimit;
      hasChanges = true;
    }

    if (
      startsAt !== undefined &&
      startsAt.getTime() !== coupon.startsAt.getTime()
    ) {
      coupon.startsAt = startsAt;
      hasChanges = true;
    }

    if (
      expiresAt !== undefined &&
      expiresAt.getTime() !== coupon.expiresAt.getTime()
    ) {
      coupon.expiresAt = expiresAt;
      hasChanges = true;
    }

    if (isActive !== undefined && isActive !== coupon.isActive) {
      coupon.isActive = isActive;
      hasChanges = true;
    }

    if (!hasChanges) {
      return res.status(200).json({
        success: true,
        message: "No changes made. All provided values are already up to date",
        data: {
          coupon,
        },
      });
    }

    await coupon.save();

    return res.status(200).json({
      success: true,
      message: "Coupon updated successfully",
      data: {
        coupon,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Coupon with this code already exists",
      });
    }

    console.error("Update coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating coupon",
    });
  }
};

export const toggleCouponStatus = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { couponId } = req.params;
    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    coupon.isActive = !coupon.isActive;
    await coupon.save();

    return res.status(200).json({
      success: true,
      message: coupon.isActive
        ? "Coupon activated successfully"
        : "Coupon deactivated successfully",
      data: {
        coupon,
      },
    });
  } catch (error) {
    console.error("Toggle coupon status error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating coupon status",
    });
  }
};

export const deleteCoupon = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { couponId } = req.params;
    const coupon = await Coupon.findByIdAndDelete(couponId);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon deleted successfully",
    });
  } catch (error) {
    console.error("Delete coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting coupon",
    });
  }
};
