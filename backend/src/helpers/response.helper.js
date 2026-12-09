import { getEffectiveUnitPrice } from "./cart.helper.js";

export const getSafeUser = (user) => {
  if (!user) return null;

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber,
    avatar: user.avatar,
    role: user.role,
    gender: user.gender,
    isEmailVerified: user.isEmailVerified,
    requestedUpdateEmail: user.requestedUpdateEmail || null,
    isUserActive: user.isUserActive,
    isUserSuspended: user.isUserSuspended,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

export const formatCartResponse = (cart, userId) => {
  if (!cart) {
    return {
      _id: null,
      userId,
      items: [],
      summary: {
        totalItems: 0,
        totalQuantity: 0,
        subtotal: 0,
        totalDiscount: 0,
        totalAmount: 0,
        hasUnavailableItems: false,
      },
      createdAt: null,
      updatedAt: null,
    };
  }

  let totalQuantity = 0;
  let subtotal = 0;
  let totalDiscount = 0;
  let totalAmount = 0;
  let hasUnavailableItems = false;

  const formattedItems = cart.items
    .filter((item) => Boolean(item.product))
    .map((item) => {
      const product = item.product;
      const originalPrice = product.price;
      const unitPrice = getEffectiveUnitPrice(product);
      const itemSubtotal = unitPrice * item.quantity;
      const itemDiscount = (originalPrice - unitPrice) * item.quantity;
      const isAvailable = product.isActive && product.stock >= item.quantity;

      if (!isAvailable) {
        hasUnavailableItems = true;
      }

      totalQuantity += item.quantity;
      subtotal += originalPrice * item.quantity;
      totalDiscount += itemDiscount;
      totalAmount += itemSubtotal;

      return {
        _id: item._id,
        product: {
          _id: product._id,
          name: product.name,
          slug: product.slug,
          brand: product.brand,
          sku: product.sku,
          price: product.price,
          discountPrice: product.discountPrice,
          stock: product.stock,
          image: product.images?.[0]?.secureUrl || "",
          isActive: product.isActive,
        },
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        priceAtAdd: item.priceAtAdd,
        unitPrice,
        itemSubtotal,
        itemDiscount,
        isAvailable,
        availableStock: product.stock,
      };
    });

  return {
    _id: cart._id,
    userId: cart.userId,
    items: formattedItems,
    summary: {
      totalItems: formattedItems.length,
      totalQuantity,
      subtotal,
      totalDiscount,
      totalAmount,
      hasUnavailableItems,
    },
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
};

export const formatWishlistResponse = (wishlist, userId) => {
  if (!wishlist) {
    return {
      _id: null,
      userId,
      items: [],
      totalItems: 0,
      createdAt: null,
      updatedAt: null,
    };
  }

  const formattedItems = wishlist.items
    .filter((item) => Boolean(item.product))
    .map((item) => {
      const product = item.product;
      const unitPrice = getEffectiveUnitPrice(product);
      const inStock = product.stock > 0;
      const isAvailable = product.isActive && inStock;

      return {
        _id: item._id,
        product: {
          _id: product._id,
          name: product.name,
          slug: product.slug,
          brand: product.brand,
          sku: product.sku,
          price: product.price,
          discountPrice: product.discountPrice,
          unitPrice,
          stock: product.stock,
          sizes: product.sizes,
          colors: product.colors,
          image: product.images?.[0]?.secureUrl || "",
          averageRating: product.averageRating,
          numReviews: product.numReviews,
          isActive: product.isActive,
        },
        inStock,
        isAvailable,
        addedAt: item.addedAt,
      };
    });

  return {
    _id: wishlist._id,
    userId: wishlist.userId,
    items: formattedItems,
    totalItems: formattedItems.length,
    createdAt: wishlist.createdAt,
    updatedAt: wishlist.updatedAt,
  };
};
