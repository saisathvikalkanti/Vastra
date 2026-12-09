import Cart from "../models/cart.model.js";

export const MAX_ITEM_QUANTITY = 20;

export const PRODUCT_POPULATE_FIELDS ="name slug brand sku price discountPrice stock sizes colors images isActive";

export const getEffectiveUnitPrice = (product) =>
  product.discountPrice !== null ? product.discountPrice : product.price;

export const resolveVariantSelection = (product, size = "", color = "") => {
  let selectedSize = "";
  let selectedColor = "";

  if (product.sizes && product.sizes.length > 0) {
    if (!size) {
      return {
        error: `Please select a size. Available sizes: ${product.sizes.join(", ")}`,
      };
    }

    if (!product.sizes.includes(size)) {
      return {
        error: `Selected size '${size}' is not available for this product`,
      };
    }

    selectedSize = size;
  }

  if (product.colors && product.colors.length > 0) {
    if (!color) {
      return {
        error: `Please select a color. Available colors: ${product.colors.join(", ")}`,
      };
    }

    const matchedColor = product.colors.find(
      (c) => c.toLowerCase() === color.toLowerCase()
    );

    if (!matchedColor) {
      return {
        error: `Selected color '${color}' is not available for this product`,
      };
    }

    selectedColor = matchedColor;
  }

  return { selectedSize, selectedColor };
};

export const getPopulatedCartByUserId = async (userId) => {
  const cart = await Cart.findOne({ userId }).populate(
    "items.product",
    PRODUCT_POPULATE_FIELDS
  );

  if (!cart) return null;

  const validItems = cart.items.filter((item) => Boolean(item.product));

  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }

  return cart;
};
