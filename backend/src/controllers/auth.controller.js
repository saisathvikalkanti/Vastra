import envConfig from "../config/env.config.js";
import {
  EMAIL_VERIFICATION_EXPIRY_MS,
  PASSWORD_RESET_EXPIRY_MS,
  AUTH_COOKIE_MAX_AGE_MS,
  hashPassword,
  comparePassword,
  generateJwtToken,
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
  emailVerificationTemplate,
  passwordResetTemplate,
  welcomeEmailTemplate,
  passwordChangedTemplate,
} from "../helpers/emailTemplate.helper.js";
import { sendEmail, sendNotificationEmail } from "../helpers/mailer.helper.js";
import { getSafeUser } from "../helpers/response.helper.js";
import { checkUserStatus } from "../helpers/user.helper.js";
import User from "../models/user.model.js";

// Public

export const register = async (req, res) => {
  let uploadedAvatarId = "";

  try {
    const { name, email, phoneNumber, password, gender } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email }, { phoneNumber }],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email or phone number",
      });
    }

    const hashedPassword = await hashPassword(password);

    let avatarData = {
      publicId: "",
      secureUrl: "",
    };

    if (req.file) {
      avatarData = await uploadToCloudinary(req.file.buffer, "Vastra/avatars");
      uploadedAvatarId = avatarData.publicId;
    }

    const verificationToken = generateCryptoToken();
    const hashedVerificationToken = hashCryptoToken(verificationToken);
    const verificationTokenExpiry = new Date(
      Date.now() + EMAIL_VERIFICATION_EXPIRY_MS,
    );

    const userRole =
      envConfig.ADMIN_EMAIL === email && envConfig.ADMIN_PASSWORD === password
        ? "Admin"
        : "Customer";

    const newUser = await User.create({
      name,
      email,
      phoneNumber,
      password: hashedPassword,
      gender,
      avatar: avatarData,
      role: userRole,
      emailVerificationToken: hashedVerificationToken,
      emailVerificationTokenExpiry: verificationTokenExpiry,
    });

    const verificationUrl = getFrontendUrl("verify-email", verificationToken);
    const { subject, text, html } = emailVerificationTemplate({
      name: newUser.name,
      verificationUrl,
      appName: envConfig.APP_NAME,
      expiryMinutes: 60,
    });

    try {
      await sendEmail({
        to: envConfig.NODE_ENV === "development" ? envConfig.SMTP_USER : email,
        subject,
        html,
        text,
      });
    } catch (emailError) {
      console.error("Verification email failed:", emailError);

      await User.findByIdAndDelete(newUser._id).catch((err) =>
        console.error("Failed to rollback user:", err),
      );

      if (uploadedAvatarId) {
        await deleteFromCloudinary(uploadedAvatarId).catch((err) =>
          console.error("Failed to cleanup Cloudinary avatar:", err),
        );
      }

      return res.status(500).json({
        success: false,
        message:
          "Failed to send verification email. Please try registering again",
      });
    }

    return res.status(201).json({
      success: true,
      message:
        "Registration successful. Please check your inbox to verify your email",
      data: {
        user: getSafeUser(newUser),
      },
    });
  } catch (error) {
    if (uploadedAvatarId) {
      await deleteFromCloudinary(uploadedAvatarId).catch((err) =>
        console.error("Failed to cleanup Cloudinary avatar:", err),
      );
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email or phone number",
      });
    }

    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while registering new user",
    });
  }
};

export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    const hashedVerificationToken = hashCryptoToken(token);

    const user = await User.findOne({
      emailVerificationToken: hashedVerificationToken,
      emailVerificationTokenExpiry: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid or expired verification token. Please request a new verification email",
      });
    }

    if (!checkUserStatus(user, res)) return;

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationTokenExpiry = null;

    await user.save();

    const welcomeMail = welcomeEmailTemplate({
      name: user.name,
      appName: envConfig.APP_NAME,
      shopUrl: envConfig.FRONTEND_URL,
    });
    sendNotificationEmail({ to: user.email, ...welcomeMail });

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now log in",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    console.error("Verify email error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while verifying email",
    });
  }
};

export const resendEmailVerification = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email }).select(
      "+emailVerificationToken +emailVerificationTokenExpiry",
    );

    if (!checkUserStatus(user, res)) return;

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified. Please log in",
      });
    }

    const previousToken = user.emailVerificationToken;
    const previousTokenExpiry = user.emailVerificationTokenExpiry;

    const verificationToken = generateCryptoToken();
    const hashedVerificationToken = hashCryptoToken(verificationToken);
    const verificationTokenExpiry = new Date(
      Date.now() + EMAIL_VERIFICATION_EXPIRY_MS,
    );

    user.emailVerificationToken = hashedVerificationToken;
    user.emailVerificationTokenExpiry = verificationTokenExpiry;
    await user.save();

    const verificationUrl = getFrontendUrl("verify-email", verificationToken);
    const { subject, html, text } = emailVerificationTemplate({
      name: user.name,
      verificationUrl,
      appName: envConfig.APP_NAME,
      expiryMinutes: 60,
    });

    try {
      await sendEmail({
        to: envConfig.NODE_ENV === "development" ? envConfig.SMTP_USER : email,
        subject,
        html,
        text,
      });
    } catch (emailError) {
      console.error("Resend verification email failed:", emailError);

      user.emailVerificationToken = previousToken;
      user.emailVerificationTokenExpiry = previousTokenExpiry;
      await user
        .save()
        .catch((err) =>
          console.error("Failed to rollback verification token:", err),
        );

      return res.status(500).json({
        success: false,
        message: "Failed to send verification email. Please try again later",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Verification email resent successfully. Please check your inbox",
    });
  } catch (error) {
    console.error("Resend email verification error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while resending verification email",
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email address before logging in",
      });
    }

    if (user.isUserSuspended) {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Please contact support",
      });
    }

    const jwtToken = generateJwtToken({
      _id: user._id,
      role: user.role,
    });

    res.cookie("jwtToken", jwtToken, {
      ...getCookieOptions(),
      maxAge: AUTH_COOKIE_MAX_AGE_MS,
    });

    return res.status(200).json({
      success: true,
      message: user.isUserActive
        ? "Login successful"
        : "Login successful, but your account is deactivated",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while logging in",
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email }).select(
      "+passwordResetToken +passwordResetTokenExpiry",
    );

    if (!checkUserStatus(user, res)) return;

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email address first",
      });
    }

    const previousToken = user.passwordResetToken;
    const previousTokenExpiry = user.passwordResetTokenExpiry;

    const resetToken = generateCryptoToken();
    const hashedResetToken = hashCryptoToken(resetToken);
    const resetTokenExpiry = new Date(Date.now() + PASSWORD_RESET_EXPIRY_MS);

    user.passwordResetToken = hashedResetToken;
    user.passwordResetTokenExpiry = resetTokenExpiry;
    await user.save();

    const resetUrl = getFrontendUrl("reset-password", resetToken);
    const { subject, text, html } = passwordResetTemplate({
      name: user.name,
      resetUrl,
      appName: envConfig.APP_NAME,
      expiryMinutes: 30,
    });

    try {
      await sendEmail({
        to: envConfig.NODE_ENV === "development" ? envConfig.SMTP_USER : email,
        subject,
        html,
        text,
      });
    } catch (emailError) {
      console.error("Password reset email failed:", emailError);

      user.passwordResetToken = previousToken;
      user.passwordResetTokenExpiry = previousTokenExpiry;
      await user
        .save()
        .catch((err) => console.error("Failed to rollback reset token:", err));

      return res.status(500).json({
        success: false,
        message: "Failed to send password reset email. Please try again later",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password reset link sent successfully. Please check your inbox",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while processing forgot password request",
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const hashedResetToken = hashCryptoToken(token);

    const user = await User.findOne({
      passwordResetToken: hashedResetToken,
      passwordResetTokenExpiry: { $gt: Date.now() },
    }).select("+password");

    if (!user) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid or expired reset token. Please request a new password reset link",
      });
    }

    if (!checkUserStatus(user, res)) return;

    const isSamePassword = await comparePassword(password, user.password);

    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from your current password",
      });
    }

    user.password = await hashPassword(password);
    user.passwordResetToken = null;
    user.passwordResetTokenExpiry = null;

    await user.save();

    res.clearCookie("jwtToken", getCookieOptions());

    const passwordMail = passwordChangedTemplate({
      name: user.name,
      appName: envConfig.APP_NAME,
    });
    sendNotificationEmail({ to: user.email, ...passwordMail });

    return res.status(200).json({
      success: true,
      message:
        "Password reset successful. You can now log in with your new password",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while resetting password",
    });
  }
};

// Authenticated Users (Customers & Admins)

export const getCurrentUser = async (req, res) => {
  try {
    const user = req.user;

    if (!checkUserStatus(user, res, { requireActive: false })) return;

    return res.status(200).json({
      success: true,
      message: "Current user fetched successfully",
      data: {
        user: getSafeUser(user),
      },
    });
  } catch (error) {
    console.error("Get current user error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching current user",
    });
  }
};

export const logout = async (req, res) => {
  try {
    res.clearCookie("jwtToken", getCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while logging out",
    });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+password");

    if (!checkUserStatus(user, res)) return;

    const isPasswordValid = await comparePassword(
      currentPassword,
      user.password,
    );

    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    user.password = await hashPassword(newPassword);
    await user.save();

    res.clearCookie("jwtToken", getCookieOptions());

    const passwordMail = passwordChangedTemplate({
      name: user.name,
      appName: envConfig.APP_NAME,
    });
    sendNotificationEmail({ to: user.email, ...passwordMail });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully. Please log in again",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while changing password",
    });
  }
};
