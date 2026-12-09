import {
  MAX_ITEM_QUANTITY,
  getEffectiveUnitPrice,
  resolveVariantSelection,
  getPopulatedCartByUserId,
} from "../helpers/cart.helper.js";
import {
  getPaginationParams,
  buildPagination,
  getStartOfToday,
} from "../helpers/query.helper.js";
import {
  formatCartResponse,
  formatWishlistResponse,
} from "../helpers/response.helper.js";
import { checkUserStatus } from "../helpers/user.helper.js";
import {
  WISHLIST_PRODUCT_POPULATE_FIELDS,
  getPopulatedWishlistByUserId,
} from "../helpers/wishlist.helper.js";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import Wishlist from "../models/wishlist.model.js";

// Authenticated Users (Customers & Admins)

export const getMyWishlist = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const wishlist = await getPopulatedWishlistByUserId(user._id);

    return res.status(200).json({
      success: true,
      message: "Wishlist fetched successfully",
      data: {
        wishlist: formatWishlistResponse(wishlist, user._id),
      },
    });
  } catch (error) {
    console.error("Get my wishlist error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching wishlist",
    });
  }
};

export const getMyWishlistCount = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const wishlist = await Wishlist.findOne({ userId: user._id }).select(
      "items"
    );

    const totalItems = wishlist ? wishlist.items.length : 0;

    return res.status(200).json({
      success: true,
      message: "Wishlist count fetched successfully",
      data: {
        totalItems,
      },
    });
  } catch (error) {
    console.error("Get my wishlist count error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching wishlist count",
    });
  }
};

export const checkProductInWishlist = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { productId } = req.params;

    const wishlist = await Wishlist.findOne({
      userId: user._id,
      "items.product": productId,
    }).select("_id");

    return res.status(200).json({
      success: true,
      message: "Wishlist status checked successfully",
      data: {
        isWishlisted: Boolean(wishlist),
      },
    });
  } catch (error) {
    console.error("Check product in wishlist error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while checking wishlist status",
    });
  }
};

export const addItemToWishlist = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { productId } = req.body;

    const product = await Product.findById(productId);

    if (!product || !product.isActive) {
      return res.status(404).json({
        success: false,
        message: "Product not found or unavailable",
      });
    }

    let wishlist = await Wishlist.findOne({ userId: user._id });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        userId: user._id,
        items: [{ product: product._id }],
      });

      const populatedWishlist = await getPopulatedWishlistByUserId(user._id);

      return res.status(201).json({
        success: true,
        message: "Product added to wishlist successfully",
        data: {
          wishlist: formatWishlistResponse(populatedWishlist, user._id),
        },
      });
    }

    const alreadyExists = wishlist.items.some((item) =>
      item.product.equals(product._id)
    );

    if (alreadyExists) {
      return res.status(409).json({
        success: false,
        message: "Product is already in your wishlist",
      });
    }

    wishlist.items.push({ product: product._id });
    await wishlist.save();

    const populatedWishlist = await getPopulatedWishlistByUserId(user._id);

    return res.status(201).json({
      success: true,
      message: "Product added to wishlist successfully",
      data: {
        wishlist: formatWishlistResponse(populatedWishlist, user._id),
      },
    });
  } catch (error) {
    console.error("Add item to wishlist error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while adding product to wishlist",
    });
  }
};

export const moveWishlistItemToCart = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { productId } = req.params;
    const { quantity = 1, size = "", color = "" } = req.body || {};

    const wishlist = await Wishlist.findOne({ userId: user._id });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: "Wishlist not found",
      });
    }

    const wishlistItem = wishlist.items.find((item) =>
      item.product.equals(productId)
    );

    if (!wishlistItem) {
      return res.status(404).json({
        success: false,
        message: "Product not found in your wishlist",
      });
    }

    const product = await Product.findById(productId);

    if (!product || !product.isActive) {
      return res.status(404).json({
        success: false,
        message: "Product not found or unavailable",
      });
    }

    if (product.stock <= 0) {
      return res.status(400).json({
        success: false,
        message: "Product is currently out of stock",
      });
    }

    const variantCheck = resolveVariantSelection(product, size, color);

    if (variantCheck.error) {
      return res.status(400).json({
        success: false,
        message: variantCheck.error,
      });
    }

    const { selectedSize, selectedColor } = variantCheck;
    const effectivePrice = getEffectiveUnitPrice(product);

    let cart = await Cart.findOne({ userId: user._id });

    if (!cart) {
      if (quantity > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} unit(s) available in stock`,
        });
      }

      cart = await Cart.create({
        userId: user._id,
        items: [
          {
            product: product._id,
            quantity,
            size: selectedSize,
            color: selectedColor,
            priceAtAdd: effectivePrice,
          },
        ],
      });
    } else {
      const existingCartItem = cart.items.find(
        (item) =>
          item.product.equals(product._id) &&
          item.size === selectedSize &&
          item.color === selectedColor
      );

      if (existingCartItem) {
        const updatedQuantity = existingCartItem.quantity + quantity;

        if (updatedQuantity > MAX_ITEM_QUANTITY) {
          return res.status(400).json({
            success: false,
            message: `You can add at most ${MAX_ITEM_QUANTITY} units of this item`,
          });
        }

        if (updatedQuantity > product.stock) {
          return res.status(400).json({
            success: false,
            message: `Only ${product.stock} unit(s) available in stock`,
          });
        }

        existingCartItem.quantity = updatedQuantity;
        existingCartItem.priceAtAdd = effectivePrice;
      } else {
        if (quantity > product.stock) {
          return res.status(400).json({
            success: false,
            message: `Only ${product.stock} unit(s) available in stock`,
          });
        }

        cart.items.push({
          product: product._id,
          quantity,
          size: selectedSize,
          color: selectedColor,
          priceAtAdd: effectivePrice,
        });
      }

      await cart.save();
    }

    wishlist.items.pull(wishlistItem._id);
    await wishlist.save();

    const [populatedWishlist, populatedCart] = await Promise.all([
      getPopulatedWishlistByUserId(user._id),
      getPopulatedCartByUserId(user._id),
    ]);

    return res.status(200).json({
      success: true,
      message: "Product moved from wishlist to cart successfully",
      data: {
        wishlist: formatWishlistResponse(populatedWishlist, user._id),
        cart: formatCartResponse(populatedCart, user._id),
      },
    });
  } catch (error) {
    console.error("Move wishlist item to cart error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while moving product to cart",
    });
  }
};

export const removeItemFromWishlist = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { productId } = req.params;

    const wishlist = await Wishlist.findOne({ userId: user._id });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: "Wishlist not found",
      });
    }

    const wishlistItem = wishlist.items.find((item) =>
      item.product.equals(productId)
    );

    if (!wishlistItem) {
      return res.status(404).json({
        success: false,
        message: "Product not found in your wishlist",
      });
    }

    wishlist.items.pull(wishlistItem._id);
    await wishlist.save();

    const populatedWishlist = await getPopulatedWishlistByUserId(user._id);

    return res.status(200).json({
      success: true,
      message: "Product removed from wishlist successfully",
      data: {
        wishlist: formatWishlistResponse(populatedWishlist, user._id),
      },
    });
  } catch (error) {
    console.error("Remove item from wishlist error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while removing product from wishlist",
    });
  }
};

export const clearMyWishlist = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const wishlist = await Wishlist.findOne({ userId: user._id });

    if (!wishlist || wishlist.items.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Wishlist is already empty",
        data: {
          wishlist: formatWishlistResponse(wishlist, user._id),
        },
      });
    }

    wishlist.items = [];
    await wishlist.save();

    return res.status(200).json({
      success: true,
      message: "Wishlist cleared successfully",
      data: {
        wishlist: formatWishlistResponse(wishlist, user._id),
      },
    });
  } catch (error) {
    console.error("Clear my wishlist error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while clearing wishlist",
    });
  }
};

// Only Admins

export const getWishlistStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [
      totalWishlists,
      activeWishlists,
      emptyWishlists,
      updatedToday,
      itemsSummary,
    ] = await Promise.all([
      Wishlist.countDocuments(),
      Wishlist.countDocuments({ "items.0": { $exists: true } }),
      Wishlist.countDocuments({ items: { $size: 0 } }),
      Wishlist.countDocuments({ updatedAt: { $gte: startOfToday } }),
      Wishlist.aggregate([
        { $unwind: "$items" },
        {
          $group: {
            _id: null,
            totalWishlistedItems: { $sum: 1 },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      message: "Wishlist statistics fetched successfully",
      data: {
        stats: {
          totalWishlists,
          activeWishlists,
          emptyWishlists,
          totalWishlistedItems: itemsSummary[0]?.totalWishlistedItems || 0,
          updatedToday,
        },
      },
    });
  } catch (error) {
    console.error("Get wishlist stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching wishlist statistics",
    });
  }
};

export const getAllWishlistsAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "updatedAt",
      order = "desc",
      userId,
      hasItems,
    } = req.query;

    const filter = {};

    if (userId) filter.userId = userId;
    if (hasItems === "true") {
      filter["items.0"] = { $exists: true };
    } else if (hasItems === "false") {
      filter.items = { $size: 0 };
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [wishlists, totalWishlists] = await Promise.all([
      Wishlist.find(filter)
        .populate("userId", "name email phoneNumber")
        .populate("items.product", WISHLIST_PRODUCT_POPULATE_FIELDS)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Wishlist.countDocuments(filter),
    ]);

    const formattedWishlists = wishlists.map((wishlist) => ({
      ...formatWishlistResponse(wishlist, wishlist.userId?._id || wishlist.userId),
      user: wishlist.userId,
    }));

    return res.status(200).json({
      success: true,
      message: "Wishlists fetched successfully",
      data: {
        wishlists: formattedWishlists,
        pagination: buildPagination({
          totalItems: totalWishlists,
          pageNumber,
          limitNumber,
          totalKey: "totalWishlists",
        }),
      },
    });
  } catch (error) {
    console.error("Get all wishlists admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching wishlists",
    });
  }
};

export const getUserWishlistAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;

    const targetUser = await User.findById(userId).select(
      "name email phoneNumber"
    );

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const wishlist = await getPopulatedWishlistByUserId(userId);

    return res.status(200).json({
      success: true,
      message: "User wishlist fetched successfully",
      data: {
        user: targetUser,
        wishlist: formatWishlistResponse(wishlist, userId),
      },
    });
  } catch (error) {
    console.error("Get user wishlist admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching user wishlist",
    });
  }
};
