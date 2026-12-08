import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import envConfig from "./src/config/env.config.js";
import connectDB from "./src/config/db.config.js";
import authRoutes from "./src/routes/auth.routes.js";
import userRoutes from "./src/routes/user.routes.js";
import addressRoutes from "./src/routes/address.routes.js";
import categoryRoutes from "./src/routes/category.routes.js";

const app = express();

app.use(express.json());

app.use(
  cors({
    origin: envConfig.FRONTEND_URL,
    credentials: true,
  })
);

app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/address", addressRoutes);
app.use("/api/category", categoryRoutes);

connectDB();

const PORT = envConfig.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
