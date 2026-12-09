import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import envConfig from "../config/env.config.js";

const SALT_ROUNDS = 12;

export const EMAIL_VERIFICATION_EXPIRY_MS = 60 * 60 * 1000;
export const PASSWORD_RESET_EXPIRY_MS = 30 * 60 * 1000;
export const AUTH_COOKIE_MAX_AGE_MS = 15 * 24 * 60 * 60 * 1000;

// Password helpers

export const hashPassword = async (password) => {
  if (!password) {
    throw new Error("Password is required");
  }

  return await bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (password, hashedPassword) => {
  if (!password || !hashedPassword) {
    throw new Error("Password and hashedPassword are both required");
  }

  return await bcrypt.compare(password, hashedPassword);
};

// JWT helpers

export const generateJwtToken = ({ _id, role }) => {
  if (!_id || !role) {
    throw new Error("Payload is required and must include both _id and role");
  }

  return jwt.sign({ _id, role }, envConfig.JWT_SECRET, {
    expiresIn: envConfig.JWT_TOKEN_EXPIRY,
  });
};

export const verifyJwtToken = (jwtToken) => {
  if (!jwtToken) {
    throw new Error("JWT token is required");
  }

  return jwt.verify(jwtToken, envConfig.JWT_SECRET);
};

// Crypto token & frontend URL helpers

export const generateCryptoToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

export const hashCryptoToken = (rawToken) => {
  if (!rawToken) {
    throw new Error("Crypto token is required");
  }

  return crypto.createHash("sha256").update(rawToken).digest("hex");
};

export const getFrontendUrl = (path, rawToken) => {
  if (!path || !rawToken) {
    throw new Error("Path and crypto token are both required");
  }

  return `${envConfig.FRONTEND_URL}/${path}/${rawToken}`;
};

// Cookie helpers

export const getCookieOptions = () => ({
  httpOnly: true,
  secure: envConfig.NODE_ENV === "production",
  sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
});
