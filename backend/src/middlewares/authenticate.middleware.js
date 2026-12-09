import { verifyJwtToken } from "../helpers/auth.helper.js";
import User from "../models/user.model.js";

const authenticate = async (req, res, next) => {
  try {
    const jwtToken = req.cookies?.jwtToken;

    if (!jwtToken) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in",
      });
    }

    const decodedToken = verifyJwtToken(jwtToken);
    const user = await User.findById(decodedToken._id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found. Please log in again",
      });
    }

    if (user.isUserSuspended) {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Please contact support",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token. Please log in again",
      });
    }

    console.error("Authenticate middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while checking authentication",
    });
  }
};

export default authenticate;
