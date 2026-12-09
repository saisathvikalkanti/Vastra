import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../helpers/cloudinary.helper.js";
import {
  escapeRegex,
  generateSlug,
  getPaginationParams,
  buildPagination,
  getStartOfToday,
} from "../helpers/query.helper.js";
import { checkUserStatus } from "../helpers/user.helper.js";
import Cart from "../models/cart.model.js";
import Category from "../models/category.model.js";
import Product from "../models/product.model.js";
import Review from "../models/review.model.js";
import Wishlist from "../models/wishlist.model.js";

const MAX_PRODUCT_IMAGES = 6;
const LOW_STOCK_THRESHOLD = 10;

// Public (Storefront)

export const getAllProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      category,
      gender,
      size,
      color,
      brand,
      isFeatured,
      inStock,
      minPrice,
      maxPrice,
    } = req.query;

    const filter = { isActive: true };

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { slug: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { brand: { $regex: safeSearch, $options: "i" } },
        { sku: { $regex: safeSearch, $options: "i" } },
        { fabric: { $regex: safeSearch, $options: "i" } },
      ];
    }

    if (category) filter.category = category;
    if (gender) filter.gender = gender;
    if (size) filter.sizes = size;
    if (color) {
      filter.colors = { $regex: `^${escapeRegex(color)}$`, $options: "i" };
    }
    if (brand) {
      filter.brand = { $regex: `^${escapeRegex(brand)}$`, $options: "i" };
    }
    if (isFeatured !== undefined) filter.isFeatured = isFeatured === "true";

    if (inStock === "true") {
      filter.stock = { $gt: 0 };
    } else if (inStock === "false") {
      filter.stock = 0;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: {
        products,
        pagination: buildPagination({
          totalItems: totalProducts,
          pageNumber,
          limitNumber,
          totalKey: "totalProducts",
        }),
      },
    });
  } catch (error) {
    console.error("Get all products error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching products",
    });
  }
};

export const getFeaturedProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
    } = req.query;

    const filter = { isActive: true, isFeatured: true };

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Featured products fetched successfully",
      data: {
        products,
        pagination: buildPagination({
          totalItems: totalProducts,
          pageNumber,
          limitNumber,
          totalKey: "totalProducts",
        }),
      },
    });
  } catch (error) {
    console.error("Get featured products error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching featured products",
    });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const product = await Product.findOne({
      slug,
      isActive: true,
    }).populate("category", "name slug");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Get product by slug error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching product",
    });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    }).populate("category", "name slug");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Get product by ID error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching product",
    });
  }
};

// Only Admins

export const createProduct = async (req, res) => {
  const uploadedImageIds = [];

  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      name,
      slug,
      description,
      brand,
      sku,
      category,
      price,
      discountPrice,
      stock,
      sizes,
      colors,
      fabric,
      gender,
      isFeatured,
      isActive,
    } = req.body;

    const finalSlug = slug || generateSlug(name);

    if (!finalSlug || finalSlug.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Unable to generate a valid slug from the product name",
      });
    }

    const existingProduct = await Product.findOne({
      $or: [{ slug: finalSlug }, { sku }],
    });

    if (existingProduct) {
      return res.status(409).json({
        success: false,
        message: "Product with this slug or SKU already exists",
      });
    }

    const categoryExists = await Category.findById(category);

    if (!categoryExists) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const files = req.files || [];

    if (files.length > MAX_PRODUCT_IMAGES) {
      return res.status(400).json({
        success: false,
        message: `You can upload at most ${MAX_PRODUCT_IMAGES} images per product`,
      });
    }

    const images = [];

    for (const file of files) {
      const uploadedImage = await uploadToCloudinary(
        file.buffer,
        "Vastra/products"
      );
      uploadedImageIds.push(uploadedImage.publicId);
      images.push({
        publicId: uploadedImage.publicId,
        secureUrl: uploadedImage.secureUrl,
      });
    }

    const newProduct = await Product.create({
      name,
      slug: finalSlug,
      description,
      brand,
      sku,
      category,
      price,
      discountPrice,
      stock,
      sizes: [...new Set(sizes)],
      colors: [...new Set(colors)],
      fabric,
      gender,
      images,
      isFeatured,
      isActive,
    });

    await newProduct.populate("category", "name slug");

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: {
        product: newProduct,
      },
    });
  } catch (error) {
    if (uploadedImageIds.length > 0) {
      await Promise.all(
        uploadedImageIds.map((publicId) =>
          deleteFromCloudinary(publicId).catch((err) =>
            console.error("Failed to cleanup Cloudinary product image:", err)
          )
        )
      );
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Product with this slug or SKU already exists",
      });
    }

    console.error("Create product error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while creating product",
    });
  }
};

export const getAllProductsAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      category,
      gender,
      brand,
      isActive,
      isFeatured,
      inStock,
      minPrice,
      maxPrice,
    } = req.query;

    const filter = {};

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { slug: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { brand: { $regex: safeSearch, $options: "i" } },
        { sku: { $regex: safeSearch, $options: "i" } },
        { fabric: { $regex: safeSearch, $options: "i" } },
      ];
    }

    if (category) filter.category = category;
    if (gender) filter.gender = gender;
    if (brand) {
      filter.brand = { $regex: `^${escapeRegex(brand)}$`, $options: "i" };
    }
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (isFeatured !== undefined) filter.isFeatured = isFeatured === "true";

    if (inStock === "true") {
      filter.stock = { $gt: 0 };
    } else if (inStock === "false") {
      filter.stock = 0;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug isActive")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: {
        products,
        pagination: buildPagination({
          totalItems: totalProducts,
          pageNumber,
          limitNumber,
          totalKey: "totalProducts",
        }),
      },
    });
  } catch (error) {
    console.error("Get all products admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching products",
    });
  }
};

export const getProductByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { productId } = req.params;

    const product = await Product.findById(productId).populate(
      "category",
      "name slug isActive"
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Get product by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching product",
    });
  }
};

export const getProductStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [
      totalProducts,
      activeProducts,
      inactiveProducts,
      featuredProducts,
      outOfStockProducts,
      lowStockProducts,
      newToday,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: false }),
      Product.countDocuments({ isFeatured: true }),
      Product.countDocuments({ stock: 0 }),
      Product.countDocuments({
        stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD },
      }),
      Product.countDocuments({ createdAt: { $gte: startOfToday } }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Product statistics fetched successfully",
      data: {
        stats: {
          totalProducts,
          activeProducts,
          inactiveProducts,
          featuredProducts,
          outOfStockProducts,
          lowStockProducts,
          newToday,
        },
      },
    });
  } catch (error) {
    console.error("Get product stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching product statistics",
    });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { productId } = req.params;
    const {
      name,
      slug,
      description,
      brand,
      sku,
      category,
      price,
      discountPrice,
      stock,
      sizes,
      colors,
      fabric,
      gender,
      isFeatured,
      isActive,
    } = req.body;

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const nextPrice = price !== undefined ? price : product.price;
    const nextDiscountPrice =
      discountPrice !== undefined ? discountPrice : product.discountPrice;

    if (nextDiscountPrice !== null && nextDiscountPrice >= nextPrice) {
      return res.status(400).json({
        success: false,
        message: "Discount price must be less than the regular price",
      });
    }

    let hasChanges = false;

    if (name !== undefined && name !== product.name) {
      product.name = name;
      hasChanges = true;
    }

    if (slug !== undefined && slug !== product.slug) {
      const existingSlug = await Product.findOne({
        _id: { $ne: product._id },
        slug,
      });

      if (existingSlug) {
        return res.status(409).json({
          success: false,
          message: "Product with this slug already exists",
        });
      }

      product.slug = slug;
      hasChanges = true;
    }

    if (sku !== undefined && sku !== product.sku) {
      const existingSku = await Product.findOne({
        _id: { $ne: product._id },
        sku,
      });

      if (existingSku) {
        return res.status(409).json({
          success: false,
          message: "Product with this SKU already exists",
        });
      }

      product.sku = sku;
      hasChanges = true;
    }

    if (category !== undefined && category !== product.category.toString()) {
      const categoryExists = await Category.findById(category);

      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      product.category = category;
      hasChanges = true;
    }

    if (description !== undefined && description !== product.description) {
      product.description = description;
      hasChanges = true;
    }

    if (brand !== undefined && brand !== product.brand) {
      product.brand = brand;
      hasChanges = true;
    }

    if (price !== undefined && price !== product.price) {
      product.price = price;
      hasChanges = true;
    }

    if (
      discountPrice !== undefined &&
      discountPrice !== product.discountPrice
    ) {
      product.discountPrice = discountPrice;
      hasChanges = true;
    }

    if (stock !== undefined && stock !== product.stock) {
      product.stock = stock;
      hasChanges = true;
    }

    if (sizes !== undefined) {
      const uniqueSizes = [...new Set(sizes)];
      if (JSON.stringify(uniqueSizes) !== JSON.stringify(product.sizes)) {
        product.sizes = uniqueSizes;
        hasChanges = true;
      }
    }

    if (colors !== undefined) {
      const uniqueColors = [...new Set(colors)];
      if (JSON.stringify(uniqueColors) !== JSON.stringify(product.colors)) {
        product.colors = uniqueColors;
        hasChanges = true;
      }
    }

    if (fabric !== undefined && fabric !== product.fabric) {
      product.fabric = fabric;
      hasChanges = true;
    }

    if (gender !== undefined && gender !== product.gender) {
      product.gender = gender;
      hasChanges = true;
    }

    if (isFeatured !== undefined && isFeatured !== product.isFeatured) {
      product.isFeatured = isFeatured;
      hasChanges = true;
    }

    if (isActive !== undefined && isActive !== product.isActive) {
      product.isActive = isActive;
      hasChanges = true;
    }

    if (!hasChanges) {
      return res.status(200).json({
        success: true,
        message: "No changes made. All provided values are already up to date",
        data: {
          product,
        },
      });
    }

    await product.save();
    await product.populate("category", "name slug isActive");

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Product with this slug or SKU already exists",
      });
    }

    console.error("Update product error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating product",
    });
  }
};

export const addProductImages = async (req, res) => {
  const uploadedImageIds = [];

  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const files = req.files || [];

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one product image file is required",
      });
    }

    const { productId } = req.params;
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.images.length + files.length > MAX_PRODUCT_IMAGES) {
      return res.status(400).json({
        success: false,
        message: `A product can have at most ${MAX_PRODUCT_IMAGES} images`,
      });
    }

    for (const file of files) {
      const uploadedImage = await uploadToCloudinary(
        file.buffer,
        "Vastra/products"
      );
      uploadedImageIds.push(uploadedImage.publicId);
      product.images.push({
        publicId: uploadedImage.publicId,
        secureUrl: uploadedImage.secureUrl,
      });
    }

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product images added successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    if (uploadedImageIds.length > 0) {
      await Promise.all(
        uploadedImageIds.map((publicId) =>
          deleteFromCloudinary(publicId).catch((err) =>
            console.error("Failed to cleanup Cloudinary product image:", err)
          )
        )
      );
    }

    console.error("Add product images error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while adding product images",
    });
  }
};

export const deleteProductImage = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { productId, imageId } = req.params;
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const targetImage = product.images.id(imageId);

    if (!targetImage) {
      return res.status(404).json({
        success: false,
        message: "Product image not found",
      });
    }

    const oldPublicId = targetImage.publicId;

    product.images.pull(imageId);
    await product.save();

    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId).catch((err) =>
        console.error("Failed to delete Cloudinary product image:", err)
      );
    }

    return res.status(200).json({
      success: true,
      message: "Product image deleted successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Delete product image error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting product image",
    });
  }
};

export const updateProductStock = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { productId } = req.params;
    const { stock } = req.body;

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.stock === stock) {
      return res.status(200).json({
        success: true,
        message: "No changes made. Stock is already up to date",
        data: {
          product,
        },
      });
    }

    product.stock = stock;
    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product stock updated successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Update product stock error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating product stock",
    });
  }
};

export const toggleProductStatus = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { productId } = req.params;
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    product.isActive = !product.isActive;
    await product.save();

    return res.status(200).json({
      success: true,
      message: product.isActive
        ? "Product activated successfully"
        : "Product deactivated successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Toggle product status error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating product status",
    });
  }
};

export const toggleProductFeatured = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { productId } = req.params;
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    product.isFeatured = !product.isFeatured;
    await product.save();

    return res.status(200).json({
      success: true,
      message: product.isFeatured
        ? "Product marked as featured successfully"
        : "Product removed from featured successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Toggle product featured error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating product featured status",
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { productId } = req.params;
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const imageIds = product.images
      .map((img) => img.publicId)
      .filter(Boolean);

    await Promise.all([
      Cart.updateMany(
        { "items.product": product._id },
        { $pull: { items: { product: product._id } } }
      ),
      Wishlist.updateMany(
        { "items.product": product._id },
        { $pull: { items: { product: product._id } } }
      ),
      Review.deleteMany({ product: product._id }),
      Product.findByIdAndDelete(product._id),
    ]);

    if (imageIds.length > 0) {
      await Promise.all(
        imageIds.map((publicId) =>
          deleteFromCloudinary(publicId).catch((err) =>
            console.error("Failed to delete Cloudinary product image:", err)
          )
        )
      );
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete product error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting product",
    });
  }
};
