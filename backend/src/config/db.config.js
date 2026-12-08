import mongoose from "mongoose";
import envConfig from "./env.config.js";

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(envConfig.MONGO_URI);
    console.log("MongoDB connected successfully");
    return connection;
  } catch (error) {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  }
};

export default connectDB;
