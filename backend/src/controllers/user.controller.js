import envConfig from "../config/env.config.js";
import {
  comparePassword,
  generateCryptoToken,
  hashCryptoToken,
  getFrontendUrl,
  getCookieOptions,
} from "../helpers/auth.helper.js";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../helpers/cloudinary.helper.js";
import {
  updateEmailTemplate,
  accountSuspensionTemplate,
} from "../helpers/emailTemplate.helper.js";
import { sendEmail, sendNotificationEmail } from "../helpers/mailer.helper.js";
import {
  escapeRegex,
  getPaginationParams,
  buildPagination,
  getStartOfToday,
} from "../helpers/query.helper.js";
import { getSafeUser } from "../helpers/response.helper.js";
import { cleanupUserReviews } from "../helpers/review.helper.js";
import {
  EMAIL_CHANGE_EXPIRY_MS,
  checkUserStatus,
  countOtherActiveAdmins,
} from "../helpers/user.helper.js";
import Address from "../models/address.model.js";
import Cart from "../models/cart.model.js";
import User from "../models/user.model.js";
import Wishlist from "../models/wishlist.model.js";

// Authenticated Users (Customers & Admins)

export const getMyProfile = async (req, res) => {
  try {
    const user = req.user;

    if (!checkUserStatus(user, res, { requireActive: false })) return;

    return res.status(200).json({
      success: true,
      message: "User profile fetched successfully",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    console.error("Get user profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching user profile",
    });
  }
};

export const updateMyProfile = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { name, phoneNumber, gender } = req.body;
    let hasChanges = false;

    if (name !== undefined && name !== user.name) {
      user.name = name;
      hasChanges = true;
    }

    if (phoneNumber !== undefined && phoneNumber !== user.phoneNumber) {
      const existingPhone = await User.findOne({
        phoneNumber,
        _id: { $ne: user._id },
      });

      if (existingPhone) {
        return res.status(409).json({
          success: false,
          message: "Phone number is already in use by another account",
        });
      }

      user.phoneNumber = phoneNumber;
      hasChanges = true;
    }

    if (gender !== undefined && gender !== user.gender) {
      user.gender = gender;
      hasChanges = true;
    }

    if (!hasChanges) {
      return res.status(200).json({
        success: true,
        message: "No changes made. All provided values are already up to date",
        data: {
          user: getSafeUser(user),
        },
      });
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User profile updated successfully",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Phone number is already in use by another account",
      });
    }

    console.error("Update user profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating user profile",
    });
  }
};

export const updateMyAvatar = async (req, res) => {
  let uploadedAvatarId = "";

  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Avatar file is required",
      });
    }

    const oldAvatarId = user.avatar?.publicId || "";

    const uploadedAvatar = await uploadToCloudinary(
      req.file.buffer,
      "Vastra/avatars"
    );
    uploadedAvatarId = uploadedAvatar.publicId;

    user.avatar = {
      publicId: uploadedAvatar.publicId,
      secureUrl: uploadedAvatar.secureUrl,
    };

    await user.save();

    if (oldAvatarId) {
      await deleteFromCloudinary(oldAvatarId).catch((err) =>
        console.error("Failed to delete old Cloudinary avatar:", err)
      );
    }

    return res.status(200).json({
      success: true,
      message: "Avatar updated successfully",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    if (uploadedAvatarId) {
      await deleteFromCloudinary(uploadedAvatarId).catch((err) =>
        console.error("Failed to cleanup new Cloudinary avatar:", err)
      );
    }

    console.error("Update user avatar error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating avatar",
    });
  }
};

export const deleteMyAvatar = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const oldAvatarId = user.avatar?.publicId;

    if (!oldAvatarId) {
      return res.status(400).json({
        success: false,
        message: "No avatar found to delete",
      });
    }

    user.avatar = {
      publicId: "",
      secureUrl: "",
    };

    await user.save();

    await deleteFromCloudinary(oldAvatarId).catch((err) =>
      console.error("Failed to delete Cloudinary avatar:", err)
    );

    return res.status(200).json({
      success: true,
      message: "Avatar deleted successfully",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    console.error("Delete user avatar error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting avatar",
    });
  }
};

export const requestMyEmailChange = async (req, res) => {
  try {
    const { newEmail } = req.body;

    const user = await User.findById(req.user._id).select(
      "+emailChangeToken +emailChangeTokenExpiry"
    );

    if (!checkUserStatus(user, res)) return;

    if (newEmail === user.email) {
      return res.status(409).json({
        success: false,
        message: "This email is already associated with your account",
      });
    }

    const userWithSameEmail = await User.findOne({
      _id: { $ne: user._id },
      $or: [
        { email: newEmail },
        {
          requestedUpdateEmail: newEmail,
          emailChangeTokenExpiry: { $gt: Date.now() },
        },
      ],
    });

    if (userWithSameEmail) {
      return res.status(409).json({
        success: false,
        message:
          "Another user is already associated with or verifying this email",
      });
    }

    await User.updateMany(
      {
        requestedUpdateEmail: newEmail,
        emailChangeTokenExpiry: { $lte: Date.now() },
      },
      {
        $set: {
          requestedUpdateEmail: null,
          emailChangeToken: null,
          emailChangeTokenExpiry: null,
        },
      }
    );

    const previousRequestedEmail = user.requestedUpdateEmail;
    const previousToken = user.emailChangeToken;
    const previousTokenExpiry = user.emailChangeTokenExpiry;

    const verificationToken = generateCryptoToken();
    const hashedVerificationToken = hashCryptoToken(verificationToken);
    const verificationTokenExpiry = new Date(
      Date.now() + EMAIL_CHANGE_EXPIRY_MS
    );

    user.requestedUpdateEmail = newEmail;
    user.emailChangeToken = hashedVerificationToken;
    user.emailChangeTokenExpiry = verificationTokenExpiry;

    await user.save();

    const verificationUrl = getFrontendUrl(
      "verify-email-change",
      verificationToken
    );
    const { subject, text, html } = updateEmailTemplate({
      name: user.name,
      verificationUrl,
      appName: envConfig.APP_NAME,
      expiryMinutes: 60,
    });

    try {
      await sendEmail({
        to:
          envConfig.NODE_ENV === "development"
            ? envConfig.SMTP_USER
            : newEmail,
        subject,
        html,
        text,
      });
    } catch (emailError) {
      console.error("Failed to send email change verification:", emailError);

      user.requestedUpdateEmail = previousRequestedEmail;
      user.emailChangeToken = previousToken;
      user.emailChangeTokenExpiry = previousTokenExpiry;
      await user.save().catch((err) =>
        console.error("Failed to rollback email change request:", err)
      );

      return res.status(500).json({
        success: false,
        message: "Failed to send verification email. Please try again later",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Verification link sent to your new email address. Please check your inbox",
    });
  } catch (error) {
    console.error("Request email change error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while requesting email change",
    });
  }
};

export const verifyMyChangedEmail = async (req, res) => {
  try {
    if (!checkUserStatus(req.user, res)) return;

    const { token } = req.params;
    const hashedVerificationToken = hashCryptoToken(token);

    const user = await User.findOne({
      emailChangeToken: hashedVerificationToken,
      emailChangeTokenExpiry: { $gt: Date.now() },
    });

    if (!user || !user.requestedUpdateEmail) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification token",
      });
    }

    if (!checkUserStatus(user, res)) return;

    if (!user._id.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "This verification token does not belong to the logged-in user",
      });
    }

    const emailAlreadyTaken = await User.findOne({
      email: user.requestedUpdateEmail,
      _id: { $ne: user._id },
    });

    if (emailAlreadyTaken) {
      user.requestedUpdateEmail = null;
      user.emailChangeToken = null;
      user.emailChangeTokenExpiry = null;
      await user.save();

      return res.status(409).json({
        success: false,
        message: "This email address is already in use by another account",
      });
    }

    user.email = user.requestedUpdateEmail;
    user.isEmailVerified = true;
    user.requestedUpdateEmail = null;
    user.emailChangeToken = null;
    user.emailChangeTokenExpiry = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email address updated and verified successfully",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    console.error("Verify changed email error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while verifying email change",
    });
  }
};

export const cancelMyEmailChange = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    if (!user.requestedUpdateEmail) {
      return res.status(400).json({
        success: false,
        message: "No pending email change request found",
      });
    }

    user.requestedUpdateEmail = null;
    user.emailChangeToken = null;
    user.emailChangeTokenExpiry = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Pending email change request cancelled successfully",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    console.error("Cancel email change error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while cancelling email change request",
    });
  }
};

export const toggleMyActiveness = async (req, res) => {
  try {
    const { password } = req.body;

    const user = await User.findById(req.user._id).select("+password");

    if (!checkUserStatus(user, res, { requireActive: false })) return;

    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    if (user.isUserActive) {
      if (user.role === "Admin") {
        const otherActiveAdmins = await countOtherActiveAdmins(user._id);

        if (otherActiveAdmins === 0) {
          return res.status(409).json({
            success: false,
            message:
              "Cannot deactivate your account unless at least one other active admin remains",
          });
        }
      }

      user.isUserActive = false;
      user.requestedUpdateEmail = null;
      user.emailChangeToken = null;
      user.emailChangeTokenExpiry = null;

      await user.save();
      res.clearCookie("jwtToken", getCookieOptions());

      return res.status(200).json({
        success: true,
        message: "Account deactivated successfully",
        data: {
          user: getSafeUser(user),
        },
      });
    }

    user.isUserActive = true;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Account reactivated successfully",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    console.error("Toggle my activeness error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating account active status",
    });
  }
};

export const deleteMyAccount = async (req, res) => {
  try {
    const { password } = req.body;

    const user = await User.findById(req.user._id).select("+password");

    if (!checkUserStatus(user, res)) return;

    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password. Account deletion failed",
      });
    }

    if (user.role === "Admin") {
      const otherActiveAdmins = await countOtherActiveAdmins(user._id);

      if (otherActiveAdmins === 0) {
        return res.status(409).json({
          success: false,
          message:
            "Cannot delete your account unless at least one other active admin remains",
        });
      }
    }

    const avatarId = user.avatar?.publicId;

    await Promise.all([
      Address.deleteMany({ userId: user._id }),
      Cart.deleteOne({ userId: user._id }),
      Wishlist.deleteOne({ userId: user._id }),
      cleanupUserReviews(user._id),
      User.findByIdAndDelete(user._id),
    ]);

    if (avatarId) {
      await deleteFromCloudinary(avatarId).catch((err) =>
        console.error("Failed to delete Cloudinary avatar:", err)
      );
    }

    res.clearCookie("jwtToken", getCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Your account has been deleted successfully",
    });
  } catch (error) {
    console.error("Delete my account error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting your account",
    });
  }
};

// Only Admins

export const getUserStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [
      totalUsers,
      activeUsers,
      deactivatedUsers,
      suspendedUsers,
      verifiedUsers,
      unverifiedUsers,
      customers,
      admins,
      newToday,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isUserActive: true }),
      User.countDocuments({ isUserActive: false }),
      User.countDocuments({ isUserSuspended: true }),
      User.countDocuments({ isEmailVerified: true }),
      User.countDocuments({ isEmailVerified: false }),
      User.countDocuments({ role: "Customer" }),
      User.countDocuments({ role: "Admin" }),
      User.countDocuments({ createdAt: { $gte: startOfToday } }),
    ]);

    return res.status(200).json({
      success: true,
      message: "User statistics fetched successfully",
      data: {
        stats: {
          totalUsers,
          activeUsers,
          deactivatedUsers,
          suspendedUsers,
          verifiedUsers,
          unverifiedUsers,
          customers,
          admins,
          newToday,
        },
      },
    });
  } catch (error) {
    console.error("Get user stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching user statistics",
    });
  }
};

export const getAllUsersAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      role,
      isUserActive,
      isUserSuspended,
      isEmailVerified,
    } = req.query;

    const filter = {};

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
        { phoneNumber: { $regex: safeSearch, $options: "i" } },
      ];
    }

    if (role) filter.role = role;
    if (isUserActive !== undefined)
      filter.isUserActive = isUserActive === "true";
    if (isUserSuspended !== undefined)
      filter.isUserSuspended = isUserSuspended === "true";
    if (isEmailVerified !== undefined)
      filter.isEmailVerified = isEmailVerified === "true";

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [users, totalUsers] = await Promise.all([
      User.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      data: {
        users: users.map((user) => getSafeUser(user)),
        pagination: buildPagination({
          totalItems: totalUsers,
          pageNumber,
          limitNumber,
          totalKey: "totalUsers",
        }),
      },
    });
  } catch (error) {
    console.error("Get all users admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching users",
    });
  }
};

export const getUserByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User fetched successfully",
      data: {
        user: getSafeUser(targetUser),
      },
    });
  } catch (error) {
    console.error("Get user by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching user",
    });
  }
};

export const updateUserRoleAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;
    const { role } = req.body;

    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (targetUser.role === role) {
      return res.status(409).json({
        success: false,
        message: `User already has the ${role} role`,
      });
    }

    const isSelf = targetUser._id.equals(currentUser._id);

    if (role === "Admin") {
      if (
        !checkUserStatus(targetUser, res, {
          blockedStatus: 400,
          label: "Target user account",
        })
      ) {
        return;
      }
    } else {
      if (!isSelf) {
        return res.status(403).json({
          success: false,
          message: "You cannot demote another admin's account",
        });
      }

      const otherActiveAdmins = await countOtherActiveAdmins(targetUser._id);

      if (otherActiveAdmins === 0) {
        return res.status(409).json({
          success: false,
          message:
            "Cannot demote your own account unless at least one other active admin remains",
        });
      }
    }

    targetUser.role = role;
    await targetUser.save();

    return res.status(200).json({
      success: true,
      message: `User role updated to ${role} successfully`,
      data: {
        user: getSafeUser(targetUser),
      },
    });
  } catch (error) {
    console.error("Update user role admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating user role",
    });
  }
};

export const toggleUserSuspensionAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isSelf = targetUser._id.equals(currentUser._id);

    if (!targetUser.isUserSuspended) {
      if (targetUser.role === "Admin") {
        if (!isSelf) {
          return res.status(403).json({
            success: false,
            message: "You cannot suspend another admin's account",
          });
        }

        const otherActiveAdmins = await countOtherActiveAdmins(targetUser._id);

        if (otherActiveAdmins === 0) {
          return res.status(409).json({
            success: false,
            message:
              "Cannot suspend your own account unless at least one other active admin remains",
          });
        }
      }

      targetUser.isUserSuspended = true;
      targetUser.requestedUpdateEmail = null;
      targetUser.emailChangeToken = null;
      targetUser.emailChangeTokenExpiry = null;

      await targetUser.save();

      if (isSelf) {
        res.clearCookie("jwtToken", getCookieOptions());
      }

      const suspendMail = accountSuspensionTemplate({
        name: targetUser.name,
        appName: envConfig.APP_NAME,
        isSuspended: true,
      });
      sendNotificationEmail({ to: targetUser.email, ...suspendMail });

      return res.status(200).json({
        success: true,
        message: "User account suspended successfully",
        data: {
          user: getSafeUser(targetUser),
        },
      });
    }

    targetUser.isUserSuspended = false;
    await targetUser.save();

    const reinstateMail = accountSuspensionTemplate({
      name: targetUser.name,
      appName: envConfig.APP_NAME,
      isSuspended: false,
    });
    sendNotificationEmail({ to: targetUser.email, ...reinstateMail });

    return res.status(200).json({
      success: true,
      message: "User account unsuspended successfully",
      data: {
        user: getSafeUser(targetUser),
      },
    });
  } catch (error) {
    console.error("Toggle user suspension admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating user suspension status",
    });
  }
};

export const toggleUserActivenessAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isSelf = targetUser._id.equals(currentUser._id);

    if (targetUser.role === "Admin" && !isSelf) {
      return res.status(403).json({
        success: false,
        message: "You cannot change another admin's active status",
      });
    }

    if (targetUser.isUserActive) {
      if (targetUser.role === "Admin") {
        const otherActiveAdmins = await countOtherActiveAdmins(targetUser._id);

        if (otherActiveAdmins === 0) {
          return res.status(409).json({
            success: false,
            message:
              "Cannot deactivate your own account unless at least one other active admin remains",
          });
        }
      }

      targetUser.isUserActive = false;
      targetUser.requestedUpdateEmail = null;
      targetUser.emailChangeToken = null;
      targetUser.emailChangeTokenExpiry = null;
      await targetUser.save();

      if (isSelf) {
        res.clearCookie("jwtToken", getCookieOptions());
      }

      return res.status(200).json({
        success: true,
        message: "User account deactivated successfully",
        data: {
          user: getSafeUser(targetUser),
        },
      });
    }

    targetUser.isUserActive = true;
    await targetUser.save();

    return res.status(200).json({
      success: true,
      message: "User account reactivated successfully",
      data: {
        user: getSafeUser(targetUser),
      },
    });
  } catch (error) {
    console.error("Toggle user activeness admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating user active status",
    });
  }
};

export const deleteUserByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (targetUser._id.equals(currentUser._id)) {
      return res.status(403).json({
        success: false,
        message:
          "You cannot delete your own account through this admin route",
      });
    }

    if (targetUser.role === "Admin") {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to delete another admin account",
      });
    }

    const avatarId = targetUser.avatar?.publicId;

    await Promise.all([
      Address.deleteMany({ userId: targetUser._id }),
      Cart.deleteOne({ userId: targetUser._id }),
      Wishlist.deleteOne({ userId: targetUser._id }),
      cleanupUserReviews(targetUser._id),
      User.findByIdAndDelete(targetUser._id),
    ]);

    if (avatarId) {
      await deleteFromCloudinary(avatarId).catch((err) =>
        console.error("Failed to delete Cloudinary avatar:", err)
      );
    }

    return res.status(200).json({
      success: true,
      message: "User account deleted successfully",
    });
  } catch (error) {
    console.error("Delete user by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting user account",
    });
  }
};
