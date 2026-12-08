import { checkUserStatus } from "../helpers/access.helper.js";
import { getStartOfToday } from "../helpers/date.helper.js";
import {
  getPaginationParams,
  buildPagination,
} from "../helpers/pagination.helper.js";
import { escapeRegex } from "../helpers/string.helper.js";
import Address from "../models/address.model.js";
import User from "../models/user.model.js";

// Authenticated Users (Customers & Admins)

export const createMyAddress = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const {
      fullName,
      phoneNumber,
      alternatePhoneNumber,
      addressLine1,
      addressLine2,
      landmark,
      city,
      state,
      postalCode,
      country,
      addressType,
      isDefault,
    } = req.body;

    const totalAddressesCount = await Address.countDocuments({
      userId: user._id,
    });

    const shouldBeDefault =
      totalAddressesCount === 0 ? true : Boolean(isDefault);

    if (shouldBeDefault && totalAddressesCount > 0) {
      await Address.updateMany(
        { userId: user._id, isDefault: true },
        { $set: { isDefault: false } },
      );
    }

    const newAddress = await Address.create({
      userId: user._id,
      fullName,
      phoneNumber,
      alternatePhoneNumber,
      addressLine1,
      addressLine2,
      landmark,
      city,
      state,
      postalCode,
      country,
      addressType,
      isDefault: shouldBeDefault,
    });

    return res.status(201).json({
      success: true,
      message: "Address created successfully",
      data: {
        address: newAddress,
      },
    });
  } catch (error) {
    console.error("Create address error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while creating address",
    });
  }
};

export const getAllMyAddresses = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      addressType,
    } = req.query;

    const filter = { userId: user._id };

    if (addressType) {
      filter.addressType = addressType;
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { fullName: { $regex: safeSearch, $options: "i" } },
        { phoneNumber: { $regex: safeSearch, $options: "i" } },
        { addressLine1: { $regex: safeSearch, $options: "i" } },
        { city: { $regex: safeSearch, $options: "i" } },
        { state: { $regex: safeSearch, $options: "i" } },
        { postalCode: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [addresses, totalAddresses] = await Promise.all([
      Address.find(filter)
        .sort({ isDefault: -1, [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Address.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Addresses fetched successfully",
      data: {
        addresses,
        pagination: buildPagination({
          totalItems: totalAddresses,
          pageNumber,
          limitNumber,
          totalKey: "totalAddresses",
        }),
      },
    });
  } catch (error) {
    console.error("Get all addresses error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching addresses",
    });
  }
};

export const getMyDefaultAddress = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const address = await Address.findOne({
      userId: user._id,
      isDefault: true,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Default address not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Default address fetched successfully",
      data: {
        address,
      },
    });
  } catch (error) {
    console.error("Get default address error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching default address",
    });
  }
};

export const getMyAddressById = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { addressId } = req.params;

    const address = await Address.findOne({
      _id: addressId,
      userId: user._id,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Address fetched successfully",
      data: {
        address,
      },
    });
  } catch (error) {
    console.error("Get address error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching address",
    });
  }
};

export const updateMyAddress = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { addressId } = req.params;
    const { isDefault, ...fieldsToUpdate } = req.body;

    const address = await Address.findOne({
      _id: addressId,
      userId: user._id,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    let hasChanges = false;

    for (const [field, value] of Object.entries(fieldsToUpdate)) {
      if (value !== undefined && address[field] !== value) {
        address[field] = value;
        hasChanges = true;
      }
    }

    if (isDefault !== undefined && isDefault !== address.isDefault) {
      if (isDefault === true) {
        await Address.updateMany(
          { userId: user._id, _id: { $ne: address._id }, isDefault: true },
          { $set: { isDefault: false } },
        );
        address.isDefault = true;
        hasChanges = true;
      } else {
        const nextDefaultAddress = await Address.findOne({
          userId: user._id,
          _id: { $ne: address._id },
        }).sort({ createdAt: -1 });

        if (!nextDefaultAddress) {
          return res.status(400).json({
            success: false,
            message: "Cannot unset default on your only address",
          });
        }

        nextDefaultAddress.isDefault = true;
        await nextDefaultAddress.save();

        address.isDefault = false;
        hasChanges = true;
      }
    }

    if (!hasChanges) {
      return res.status(200).json({
        success: true,
        message: "No changes made. All provided values are already up to date",
        data: {
          address,
        },
      });
    }

    await address.save();

    return res.status(200).json({
      success: true,
      message: "Address updated successfully",
      data: {
        address,
      },
    });
  } catch (error) {
    console.error("Update address error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating address",
    });
  }
};

export const setMyDefaultAddress = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { addressId } = req.params;

    const address = await Address.findOne({
      _id: addressId,
      userId: user._id,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    if (address.isDefault) {
      return res.status(200).json({
        success: true,
        message: "This address is already set as your default address",
        data: {
          address,
        },
      });
    }

    await Address.updateMany(
      { userId: user._id, _id: { $ne: address._id }, isDefault: true },
      { $set: { isDefault: false } },
    );

    address.isDefault = true;
    await address.save();

    return res.status(200).json({
      success: true,
      message: "Default address updated successfully",
      data: {
        address,
      },
    });
  } catch (error) {
    console.error("Set default address error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while setting default address",
    });
  }
};

export const deleteMyAddress = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { addressId } = req.params;

    const address = await Address.findOne({
      _id: addressId,
      userId: user._id,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    const wasDefault = address.isDefault;

    await Address.deleteOne({
      _id: address._id,
      userId: user._id,
    });

    if (wasDefault) {
      const nextDefaultAddress = await Address.findOne({
        userId: user._id,
      }).sort({ createdAt: -1 });

      if (nextDefaultAddress) {
        nextDefaultAddress.isDefault = true;
        await nextDefaultAddress.save();
      }
    }

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error("Delete address error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting address",
    });
  }
};

// Only Admins

export const getAddressStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [
      totalAddresses,
      homeAddresses,
      workAddresses,
      otherAddresses,
      defaultAddresses,
      newToday,
    ] = await Promise.all([
      Address.countDocuments(),
      Address.countDocuments({ addressType: "Home" }),
      Address.countDocuments({ addressType: "Work" }),
      Address.countDocuments({ addressType: "Other" }),
      Address.countDocuments({ isDefault: true }),
      Address.countDocuments({ createdAt: { $gte: startOfToday } }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Address statistics fetched successfully",
      data: {
        stats: {
          totalAddresses,
          homeAddresses,
          workAddresses,
          otherAddresses,
          defaultAddresses,
          newToday,
        },
      },
    });
  } catch (error) {
    console.error("Get address stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching address statistics",
    });
  }
};

export const getAllAddressesAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      userId,
      addressType,
      isDefault,
      city,
      state,
      postalCode,
    } = req.query;

    const filter = {};

    if (userId) filter.userId = userId;
    if (addressType) filter.addressType = addressType;
    if (isDefault !== undefined) filter.isDefault = isDefault === "true";
    if (city) filter.city = { $regex: `^${escapeRegex(city)}$`, $options: "i" };
    if (state)
      filter.state = { $regex: `^${escapeRegex(state)}$`, $options: "i" };
    if (postalCode) filter.postalCode = postalCode;

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { fullName: { $regex: safeSearch, $options: "i" } },
        { phoneNumber: { $regex: safeSearch, $options: "i" } },
        { addressLine1: { $regex: safeSearch, $options: "i" } },
        { city: { $regex: safeSearch, $options: "i" } },
        { state: { $regex: safeSearch, $options: "i" } },
        { postalCode: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [addresses, totalAddresses] = await Promise.all([
      Address.find(filter)
        .populate("userId", "name email phoneNumber")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Address.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Addresses fetched successfully",
      data: {
        addresses,
        pagination: buildPagination({
          totalItems: totalAddresses,
          pageNumber,
          limitNumber,
          totalKey: "totalAddresses",
        }),
      },
    });
  } catch (error) {
    console.error("Get all addresses admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching addresses",
    });
  }
};

export const getUserAddressesAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;
    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      addressType,
    } = req.query;

    const targetUser = await User.findById(userId).select(
      "name email phoneNumber"
    );

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const filter = { userId };

    if (addressType) {
      filter.addressType = addressType;
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [addresses, totalAddresses] = await Promise.all([
      Address.find(filter)
        .sort({ isDefault: -1, [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Address.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "User addresses fetched successfully",
      data: {
        user: targetUser,
        addresses,
        pagination: buildPagination({
          totalItems: totalAddresses,
          pageNumber,
          limitNumber,
          totalKey: "totalAddresses",
        }),
      },
    });
  } catch (error) {
    console.error("Get user addresses admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching user addresses",
    });
  }
};

export const getAddressByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { addressId } = req.params;

    const address = await Address.findById(addressId).populate(
      "userId",
      "name email phoneNumber",
    );

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Address fetched successfully",
      data: {
        address,
      },
    });
  } catch (error) {
    console.error("Get address by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching address",
    });
  }
};

export const deleteAddressByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { addressId } = req.params;

    const address = await Address.findById(addressId);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    const wasDefault = address.isDefault;
    const ownerId = address.userId;

    await Address.findByIdAndDelete(address._id);

    if (wasDefault) {
      const nextDefaultAddress = await Address.findOne({
        userId: ownerId,
      }).sort({ createdAt: -1 });

      if (nextDefaultAddress) {
        nextDefaultAddress.isDefault = true;
        await nextDefaultAddress.save();
      }
    }

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error("Delete address admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting address",
    });
  }
};
