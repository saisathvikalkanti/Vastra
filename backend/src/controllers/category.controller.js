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
import Category from "../models/category.model.js";
import Product from "../models/product.model.js";

// Public (Storefront)

export const getAllCategories = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      sortBy = "displayOrder",
      order = "asc",
      search,
      parentCategory,
    } = req.query;

    const filter = { isActive: true };

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { slug: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    if (parentCategory === "root") {
      filter.parentCategory = null;
    } else if (parentCategory) {
      filter.parentCategory = parentCategory;
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [categories, totalCategories] = await Promise.all([
      Category.find(filter)
        .populate("parentCategory", "name slug")
        .sort({ [sortBy]: sortOrder, createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),
      Category.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: {
        categories,
        pagination: buildPagination({
          totalItems: totalCategories,
          pageNumber,
          limitNumber,
          totalKey: "totalCategories",
        }),
      },
    });
  } catch (error) {
    console.error("Get all categories error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching categories",
    });
  }
};

export const getCategoryBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const category = await Category.findOne({
      slug,
      isActive: true,
    }).populate("parentCategory", "name slug");

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const subCategories = await Category.find({
      parentCategory: category._id,
      isActive: true,
    }).sort({ displayOrder: 1, name: 1 });

    return res.status(200).json({
      success: true,
      message: "Category fetched successfully",
      data: {
        category,
        subCategories,
      },
    });
  } catch (error) {
    console.error("Get category by slug error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching category",
    });
  }
};

export const getCategoryById = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const category = await Category.findOne({
      _id: categoryId,
      isActive: true,
    }).populate("parentCategory", "name slug");

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const subCategories = await Category.find({
      parentCategory: category._id,
      isActive: true,
    }).sort({ displayOrder: 1, name: 1 });

    return res.status(200).json({
      success: true,
      message: "Category fetched successfully",
      data: {
        category,
        subCategories,
      },
    });
  } catch (error) {
    console.error("Get category by ID error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching category",
    });
  }
};

// Only Admins

export const createCategory = async (req, res) => {
  let uploadedImageId = "";

  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { name, slug, description, parentCategory, isActive, displayOrder } =
      req.body;

    const finalSlug = slug || generateSlug(name);

    if (!finalSlug || finalSlug.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Unable to generate a valid slug from the category name",
      });
    }

    const existingCategory = await Category.findOne({
      $or: [
        { name: { $regex: `^${escapeRegex(name)}$`, $options: "i" } },
        { slug: finalSlug },
      ],
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: "Category with this name or slug already exists",
      });
    }

    if (parentCategory) {
      const parentExists = await Category.findById(parentCategory);

      if (!parentExists) {
        return res.status(404).json({
          success: false,
          message: "Parent category not found",
        });
      }
    }

    let imageData = {
      publicId: "",
      secureUrl: "",
    };

    if (req.file) {
      imageData = await uploadToCloudinary(
        req.file.buffer,
        "Vastra/categories"
      );
      uploadedImageId = imageData.publicId;
    }

    const newCategory = await Category.create({
      name,
      slug: finalSlug,
      description,
      image: imageData,
      parentCategory: parentCategory || null,
      isActive,
      displayOrder,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: {
        category: newCategory,
      },
    });
  } catch (error) {
    if (uploadedImageId) {
      await deleteFromCloudinary(uploadedImageId).catch((err) =>
        console.error("Failed to cleanup Cloudinary category image:", err)
      );
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Category with this name or slug already exists",
      });
    }

    console.error("Create category error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while creating category",
    });
  }
};

export const getAllCategoriesAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      isActive,
      parentCategory,
    } = req.query;

    const filter = {};

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { slug: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    if (parentCategory === "root") {
      filter.parentCategory = null;
    } else if (parentCategory) {
      filter.parentCategory = parentCategory;
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [categories, totalCategories] = await Promise.all([
      Category.find(filter)
        .populate("parentCategory", "name slug isActive")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Category.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: {
        categories,
        pagination: buildPagination({
          totalItems: totalCategories,
          pageNumber,
          limitNumber,
          totalKey: "totalCategories",
        }),
      },
    });
  } catch (error) {
    console.error("Get all categories admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching categories",
    });
  }
};

export const getCategoryByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { categoryId } = req.params;

    const category = await Category.findById(categoryId).populate(
      "parentCategory",
      "name slug isActive"
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const subCategories = await Category.find({
      parentCategory: category._id,
    }).sort({ displayOrder: 1, name: 1 });

    return res.status(200).json({
      success: true,
      message: "Category fetched successfully",
      data: {
        category,
        subCategories,
      },
    });
  } catch (error) {
    console.error("Get category by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching category",
    });
  }
};

export const getCategoryStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [
      totalCategories,
      activeCategories,
      inactiveCategories,
      rootCategories,
      subCategories,
      newToday,
    ] = await Promise.all([
      Category.countDocuments(),
      Category.countDocuments({ isActive: true }),
      Category.countDocuments({ isActive: false }),
      Category.countDocuments({ parentCategory: null }),
      Category.countDocuments({ parentCategory: { $ne: null } }),
      Category.countDocuments({ createdAt: { $gte: startOfToday } }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Category statistics fetched successfully",
      data: {
        stats: {
          totalCategories,
          activeCategories,
          inactiveCategories,
          rootCategories,
          subCategories,
          newToday,
        },
      },
    });
  } catch (error) {
    console.error("Get category stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching category statistics",
    });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { categoryId } = req.params;
    const { name, slug, description, parentCategory, isActive, displayOrder } =
      req.body;

    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    let hasChanges = false;

    if (name !== undefined && name !== category.name) {
      const existingName = await Category.findOne({
        _id: { $ne: category._id },
        name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
      });

      if (existingName) {
        return res.status(409).json({
          success: false,
          message: "Category with this name already exists",
        });
      }

      category.name = name;
      hasChanges = true;
    }

    if (slug !== undefined && slug !== category.slug) {
      const existingSlug = await Category.findOne({
        _id: { $ne: category._id },
        slug,
      });

      if (existingSlug) {
        return res.status(409).json({
          success: false,
          message: "Category with this slug already exists",
        });
      }

      category.slug = slug;
      hasChanges = true;
    }

    if (description !== undefined && description !== category.description) {
      category.description = description;
      hasChanges = true;
    }

    if (isActive !== undefined && isActive !== category.isActive) {
      category.isActive = isActive;
      hasChanges = true;
    }

    if (displayOrder !== undefined && displayOrder !== category.displayOrder) {
      category.displayOrder = displayOrder;
      hasChanges = true;
    }

    if (parentCategory !== undefined) {
      const currentParentId = category.parentCategory
        ? category.parentCategory.toString()
        : null;

      if (parentCategory !== currentParentId) {
        if (parentCategory !== null) {
          if (parentCategory === categoryId) {
            return res.status(400).json({
              success: false,
              message: "A category cannot be its own parent",
            });
          }

          const parentDoc = await Category.findById(parentCategory);

          if (!parentDoc) {
            return res.status(404).json({
              success: false,
              message: "Parent category not found",
            });
          }

          let ancestorId = parentDoc.parentCategory;
          while (ancestorId) {
            if (ancestorId.equals(category._id)) {
              return res.status(400).json({
                success: false,
                message: "Circular parent category relationship is not allowed",
              });
            }

            const ancestor = await Category.findById(ancestorId).select(
              "parentCategory"
            );
            ancestorId = ancestor ? ancestor.parentCategory : null;
          }
        }

        category.parentCategory = parentCategory;
        hasChanges = true;
      }
    }

    if (!hasChanges) {
      return res.status(200).json({
        success: true,
        message: "No changes made. All provided values are already up to date",
        data: {
          category,
        },
      });
    }

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: {
        category,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Category with this name or slug already exists",
      });
    }

    console.error("Update category error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating category",
    });
  }
};

export const updateCategoryImage = async (req, res) => {
  let uploadedImageId = "";

  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Category image file is required",
      });
    }

    const { categoryId } = req.params;
    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const oldImageId = category.image?.publicId || "";

    const uploadedImage = await uploadToCloudinary(
      req.file.buffer,
      "Vastra/categories"
    );
    uploadedImageId = uploadedImage.publicId;

    category.image = {
      publicId: uploadedImage.publicId,
      secureUrl: uploadedImage.secureUrl,
    };

    await category.save();

    if (oldImageId) {
      await deleteFromCloudinary(oldImageId).catch((err) =>
        console.error("Failed to delete old Cloudinary category image:", err)
      );
    }

    return res.status(200).json({
      success: true,
      message: "Category image updated successfully",
      data: {
        category,
      },
    });
  } catch (error) {
    if (uploadedImageId) {
      await deleteFromCloudinary(uploadedImageId).catch((err) =>
        console.error("Failed to cleanup new Cloudinary category image:", err)
      );
    }

    console.error("Update category image error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating category image",
    });
  }
};

export const deleteCategoryImage = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { categoryId } = req.params;
    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const oldImageId = category.image?.publicId;

    if (!oldImageId) {
      return res.status(400).json({
        success: false,
        message: "No category image found to delete",
      });
    }

    category.image = {
      publicId: "",
      secureUrl: "",
    };

    await category.save();

    await deleteFromCloudinary(oldImageId).catch((err) =>
      console.error("Failed to delete Cloudinary category image:", err)
    );

    return res.status(200).json({
      success: true,
      message: "Category image deleted successfully",
      data: {
        category,
      },
    });
  } catch (error) {
    console.error("Delete category image error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting category image",
    });
  }
};

export const toggleCategoryStatus = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { categoryId } = req.params;
    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    category.isActive = !category.isActive;
    await category.save();

    return res.status(200).json({
      success: true,
      message: category.isActive
        ? "Category activated successfully"
        : "Category deactivated successfully",
      data: {
        category,
      },
    });
  } catch (error) {
    console.error("Toggle category status error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating category status",
    });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { categoryId } = req.params;
    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const subCategoriesCount = await Category.countDocuments({
      parentCategory: category._id,
    });

    if (subCategoriesCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete category with existing subcategories. Please delete or reassign them first",
      });
    }

    const productsCount = await Product.countDocuments({
      category: category._id,
    });

    if (productsCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete category with existing products. Please delete or reassign them first",
      });
    }

    const imageId = category.image?.publicId;

    await Category.findByIdAndDelete(category._id);

    if (imageId) {
      await deleteFromCloudinary(imageId).catch((err) =>
        console.error("Failed to delete Cloudinary category image:", err)
      );
    }

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    console.error("Delete category error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting category",
    });
  }
};
