import envConfig from "../config/env.config.js";

export const getCookieOptions = () => ({
  httpOnly: true,
  secure: envConfig.NODE_ENV === "production",
  sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
});
