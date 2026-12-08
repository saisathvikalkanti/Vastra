import { Router } from "express";
import authenticate from "../middlewares/authenticate.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createMyAddress,
  getAllMyAddresses,
  getMyDefaultAddress,
  getMyAddressById,
  updateMyAddress,
  setMyDefaultAddress,
  deleteMyAddress,
  getAddressStats,
  getAllAddressesAdmin,
  getUserAddressesAdmin,
  getAddressByIdAdmin,
  deleteAddressByIdAdmin,
} from "../controllers/address.controller.js";
import {
  createMyAddressValidator,
  getAllMyAddressesValidator,
  getMyDefaultAddressValidator,
  getMyAddressByIdValidator,
  updateMyAddressValidator,
  setMyDefaultAddressValidator,
  deleteMyAddressValidator,
  getAddressStatsValidator,
  getAllAddressesAdminValidator,
  getUserAddressesAdminValidator,
  getAddressByIdAdminValidator,
  deleteAddressByIdAdminValidator,
} from "../validators/address.validator.js";

const addressRoutes = Router();

// Admin-only routes (static paths first)
addressRoutes.get(
  "/admin/stats",
  authenticate,
  authorize("Admin"),
  validate(getAddressStatsValidator),
  getAddressStats,
);

addressRoutes.get(
  "/admin/all",
  authenticate,
  authorize("Admin"),
  validate(getAllAddressesAdminValidator),
  getAllAddressesAdmin,
);

addressRoutes.get(
  "/admin/user/:userId",
  authenticate,
  authorize("Admin"),
  validate(getUserAddressesAdminValidator),
  getUserAddressesAdmin,
);

addressRoutes.get(
  "/admin/:addressId",
  authenticate,
  authorize("Admin"),
  validate(getAddressByIdAdminValidator),
  getAddressByIdAdmin,
);

addressRoutes.delete(
  "/admin/:addressId",
  authenticate,
  authorize("Admin"),
  validate(deleteAddressByIdAdminValidator),
  deleteAddressByIdAdmin,
);

// Authenticated users (Customers & Admins)
addressRoutes.post(
  "/",
  authenticate,
  validate(createMyAddressValidator),
  createMyAddress,
);

addressRoutes.get(
  "/",
  authenticate,
  validate(getAllMyAddressesValidator),
  getAllMyAddresses,
);

addressRoutes.get(
  "/default",
  authenticate,
  validate(getMyDefaultAddressValidator),
  getMyDefaultAddress,
);

addressRoutes.get(
  "/:addressId",
  authenticate,
  validate(getMyAddressByIdValidator),
  getMyAddressById,
);

addressRoutes.patch(
  "/:addressId",
  authenticate,
  validate(updateMyAddressValidator),
  updateMyAddress,
);

addressRoutes.patch(
  "/:addressId/set-default",
  authenticate,
  validate(setMyDefaultAddressValidator),
  setMyDefaultAddress,
);

addressRoutes.delete(
  "/:addressId",
  authenticate,
  validate(deleteMyAddressValidator),
  deleteMyAddress,
);

export default addressRoutes;
