import crypto from "crypto";
import envConfig from "../config/env.config.js";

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
