import User from "../models/user.model.js";

export const EMAIL_CHANGE_EXPIRY_MS = 60 * 60 * 1000;

export const checkUserStatus = (
  user,
  res,
  {
    requireActive = true,
    blockedStatus = 403,
    label = "User account",
  } = {}
) => {
  if (!user) {
    res.status(404).json({
      success: false,
      message: `${label} not found`,
    });
    return false;
  }

  if (user.isUserSuspended) {
    res.status(blockedStatus).json({
      success: false,
      message: `${label} is suspended`,
    });
    return false;
  }

  if (requireActive && !user.isUserActive) {
    res.status(blockedStatus).json({
      success: false,
      message: `${label} is deactivated`,
    });
    return false;
  }

  return true;
};

export const countOtherActiveAdmins = (excludeUserId) =>
  User.countDocuments({
    role: "Admin",
    isUserActive: true,
    isUserSuspended: false,
    _id: { $ne: excludeUserId },
  });
