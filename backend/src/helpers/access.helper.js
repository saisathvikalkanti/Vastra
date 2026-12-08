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
