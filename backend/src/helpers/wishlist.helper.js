import Wishlist from "../models/wishlist.model.js";

export const WISHLIST_PRODUCT_POPULATE_FIELDS ="name slug brand sku price discountPrice stock sizes colors images averageRating numReviews isActive";

export const getPopulatedWishlistByUserId = async (userId) => {
  const wishlist = await Wishlist.findOne({ userId }).populate(
    "items.product",
    WISHLIST_PRODUCT_POPULATE_FIELDS
  );

  if (!wishlist) return null;

  const validItems = wishlist.items.filter((item) => Boolean(item.product));

  if (validItems.length !== wishlist.items.length) {
    wishlist.items = validItems;
    await wishlist.save();
  }

  return wishlist;
};