import jwt from "jsonwebtoken";
import envConfig from "../config/env.config.js";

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
