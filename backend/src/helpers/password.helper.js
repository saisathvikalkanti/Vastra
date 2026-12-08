import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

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
