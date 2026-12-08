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
