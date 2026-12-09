import {
  MAX_ITEM_QUANTITY,
  PRODUCT_POPULATE_FIELDS,
  getEffectiveUnitPrice,
  resolveVariantSelection,
  getPopulatedCartByUserId,
} from "../helpers/cart.helper.js";
import {
  getPaginationParams,
  buildPagination,
  getStartOfToday,
} from "../helpers/query.helper.js";
import { formatCartResponse } from "../helpers/response.helper.js";
import { checkUserStatus } from "../helpers/user.helper.js";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";

// Authenticated Users (Customers & Admins)

export const getMyCart = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const cart = await getPopulatedCartByUserId(user._id);

    return res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      data: {
        cart: formatCartResponse(cart, user._id),
      },
    });
  } catch (error) {
    console.error("Get my cart error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching cart",
    });
  }
};

export const getMyCartCount = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const cart = await Cart.findOne({ userId: user._id }).select("items");

    const totalItems = cart ? cart.items.length : 0;
    const totalQuantity = cart
      ? cart.items.reduce((sum, item) => sum + item.quantity, 0)
      : 0;

    return res.status(200).json({
      success: true,
      message: "Cart count fetched successfully",
      data: {
        totalItems,
        totalQuantity,
      },
    });
  } catch (error) {
    console.error("Get my cart count error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching cart count",
    });
  }
};

export const addItemToCart = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { productId, quantity, size, color } = req.body;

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

      const populatedCart = await getPopulatedCartByUserId(user._id);

      return res.status(201).json({
        success: true,
        message: "Item added to cart successfully",
        data: {
          cart: formatCartResponse(populatedCart, user._id),
        },
      });
    }

    const existingItem = cart.items.find(
      (item) =>
        item.product.equals(product._id) &&
        item.size === selectedSize &&
        item.color === selectedColor
    );

    let statusCode = 201;

    if (existingItem) {
      const updatedQuantity = existingItem.quantity + quantity;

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

      existingItem.quantity = updatedQuantity;
      existingItem.priceAtAdd = effectivePrice;
      statusCode = 200;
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

    const populatedCart = await getPopulatedCartByUserId(user._id);

    return res.status(statusCode).json({
      success: true,
      message:
        statusCode === 201
          ? "Item added to cart successfully"
          : "Cart item quantity updated successfully",
      data: {
        cart: formatCartResponse(populatedCart, user._id),
      },
    });
  } catch (error) {
    console.error("Add item to cart error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while adding item to cart",
    });
  }
};

export const updateCartItem = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { itemId } = req.params;
    const { quantity, size, color } = req.body;

    const cart = await Cart.findOne({ userId: user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    const cartItem = cart.items.id(itemId);

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    const product = await Product.findById(cartItem.product);

    if (!product || !product.isActive) {
      return res.status(400).json({
        success: false,
        message: "This product is no longer available",
      });
    }

    const nextSize = size !== undefined ? size : cartItem.size;
    const nextColor = color !== undefined ? color : cartItem.color;
    const nextQuantity = quantity !== undefined ? quantity : cartItem.quantity;

    const variantCheck = resolveVariantSelection(product, nextSize, nextColor);

    if (variantCheck.error) {
      return res.status(400).json({
        success: false,
        message: variantCheck.error,
      });
    }

    const { selectedSize, selectedColor } = variantCheck;
    const effectivePrice = getEffectiveUnitPrice(product);

    const duplicateItem = cart.items.find(
      (item) =>
        !item._id.equals(cartItem._id) &&
        item.product.equals(cartItem.product) &&
        item.size === selectedSize &&
        item.color === selectedColor
    );

    if (duplicateItem) {
      const mergedQuantity = duplicateItem.quantity + nextQuantity;

      if (mergedQuantity > MAX_ITEM_QUANTITY) {
        return res.status(400).json({
          success: false,
          message: `You can add at most ${MAX_ITEM_QUANTITY} units of this item`,
        });
      }

      if (mergedQuantity > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} unit(s) available in stock`,
        });
      }

      duplicateItem.quantity = mergedQuantity;
      duplicateItem.priceAtAdd = effectivePrice;
      cart.items.pull(cartItem._id);

      await cart.save();

      const populatedCart = await getPopulatedCartByUserId(user._id);

      return res.status(200).json({
        success: true,
        message: "Cart item updated successfully",
        data: {
          cart: formatCartResponse(populatedCart, user._id),
        },
      });
    }

    const hasChanges =
      nextQuantity !== cartItem.quantity ||
      selectedSize !== cartItem.size ||
      selectedColor !== cartItem.color;

    if (!hasChanges) {
      const populatedCart = await getPopulatedCartByUserId(user._id);

      return res.status(200).json({
        success: true,
        message: "No changes made. All provided values are already up to date",
        data: {
          cart: formatCartResponse(populatedCart, user._id),
        },
      });
    }

    if (nextQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} unit(s) available in stock`,
      });
    }

    cartItem.quantity = nextQuantity;
    cartItem.size = selectedSize;
    cartItem.color = selectedColor;
    cartItem.priceAtAdd = effectivePrice;

    await cart.save();

    const populatedCart = await getPopulatedCartByUserId(user._id);

    return res.status(200).json({
      success: true,
      message: "Cart item updated successfully",
      data: {
        cart: formatCartResponse(populatedCart, user._id),
      },
    });
  } catch (error) {
    console.error("Update cart item error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating cart item",
    });
  }
};

export const removeCartItem = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { itemId } = req.params;

    const cart = await Cart.findOne({ userId: user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    const cartItem = cart.items.id(itemId);

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    cart.items.pull(itemId);
    await cart.save();

    const populatedCart = await getPopulatedCartByUserId(user._id);

    return res.status(200).json({
      success: true,
      message: "Item removed from cart successfully",
      data: {
        cart: formatCartResponse(populatedCart, user._id),
      },
    });
  } catch (error) {
    console.error("Remove cart item error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while removing item from cart",
    });
  }
};

export const clearMyCart = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const cart = await Cart.findOne({ userId: user._id });

    if (!cart || cart.items.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Cart is already empty",
        data: {
          cart: formatCartResponse(cart, user._id),
        },
      });
    }

    cart.items = [];
    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      data: {
        cart: formatCartResponse(cart, user._id),
      },
    });
  } catch (error) {
    console.error("Clear my cart error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while clearing cart",
    });
  }
};

// Only Admins

export const getCartStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [totalCarts, activeCarts, emptyCarts, updatedToday, itemsSummary] =
      await Promise.all([
        Cart.countDocuments(),
        Cart.countDocuments({ "items.0": { $exists: true } }),
        Cart.countDocuments({ items: { $size: 0 } }),
        Cart.countDocuments({ updatedAt: { $gte: startOfToday } }),
        Cart.aggregate([
          { $unwind: "$items" },
          {
            $group: {
              _id: null,
              totalLineItems: { $sum: 1 },
              totalUnits: { $sum: "$items.quantity" },
            },
          },
        ]),
      ]);

    return res.status(200).json({
      success: true,
      message: "Cart statistics fetched successfully",
      data: {
        stats: {
          totalCarts,
          activeCarts,
          emptyCarts,
          totalLineItems: itemsSummary[0]?.totalLineItems || 0,
          totalUnits: itemsSummary[0]?.totalUnits || 0,
          updatedToday,
        },
      },
    });
  } catch (error) {
    console.error("Get cart stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching cart statistics",
    });
  }
};

export const getAllCartsAdmin = async (req, res) => {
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

    const [carts, totalCarts] = await Promise.all([
      Cart.find(filter)
        .populate("userId", "name email phoneNumber")
        .populate("items.product", PRODUCT_POPULATE_FIELDS)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Cart.countDocuments(filter),
    ]);

    const formattedCarts = carts.map((cart) => ({
      ...formatCartResponse(cart, cart.userId?._id || cart.userId),
      user: cart.userId,
    }));

    return res.status(200).json({
      success: true,
      message: "Carts fetched successfully",
      data: {
        carts: formattedCarts,
        pagination: buildPagination({
          totalItems: totalCarts,
          pageNumber,
          limitNumber,
          totalKey: "totalCarts",
        }),
      },
    });
  } catch (error) {
    console.error("Get all carts admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching carts",
    });
  }
};

export const getUserCartAdmin = async (req, res) => {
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

    const cart = await getPopulatedCartByUserId(userId);

    return res.status(200).json({
      success: true,
      message: "User cart fetched successfully",
      data: {
        user: targetUser,
        cart: formatCartResponse(cart, userId),
      },
    });
  } catch (error) {
    console.error("Get user cart admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching user cart",
    });
  }
};

export const clearUserCartAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;

    const targetUser = await User.findById(userId).select("_id");

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const cart = await Cart.findOne({ userId });

    if (!cart || cart.items.length === 0) {
      return res.status(200).json({
        success: true,
        message: "User cart is already empty",
      });
    }

    cart.items = [];
    await cart.save();

    return res.status(200).json({
      success: true,
      message: "User cart cleared successfully",
    });
  } catch (error) {
    console.error("Clear user cart admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while clearing user cart",
    });
  }
};
