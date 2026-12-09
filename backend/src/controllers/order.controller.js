import envConfig from "../config/env.config.js";
import {
  getEffectiveUnitPrice,
  getPopulatedCartByUserId,
} from "../helpers/cart.helper.js";
import {
  validateAndCalculateCoupon,
  recordCouponUsage,
  releaseCouponUsage,
} from "../helpers/coupon.helper.js";
import {
  orderConfirmationTemplate,
  orderStatusUpdateTemplate,
  orderCancelledTemplate,
  refundProcessedTemplate,
} from "../helpers/emailTemplate.helper.js";
import { sendNotificationEmail } from "../helpers/mailer.helper.js";
import {
  CANCELLABLE_BY_CUSTOMER_STATUSES,
  ALLOWED_STATUS_TRANSITIONS,
  generateOrderNumber,
  buildShippingAddressSnapshot,
  calculateOrderPricing,
  restoreOrderStock,
} from "../helpers/order.helper.js";
import { syncOrderCancellationPayments } from "../helpers/payment.helper.js";
import {
  escapeRegex,
  getPaginationParams,
  buildPagination,
  getStartOfToday,
} from "../helpers/query.helper.js";
import { checkUserStatus } from "../helpers/user.helper.js";
import Address from "../models/address.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";

// Authenticated Users (Customers & Admins)

export const placeOrder = async (req, res) => {
  const deductedItems = [];
  let appliedCouponId = null;

  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { addressId, paymentMethod, notes, couponCode } = req.body;

    const shippingAddressDoc = await Address.findOne({
      _id: addressId,
      userId: user._id,
    });

    if (!shippingAddressDoc) {
      return res.status(404).json({
        success: false,
        message: "Shipping address not found",
      });
    }

    const cart = await getPopulatedCartByUserId(user._id);

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty. Add items before placing an order",
      });
    }

    const orderItems = [];

    for (const cartItem of cart.items) {
      const product = cartItem.product;

      if (!product || !product.isActive) {
        return res.status(400).json({
          success: false,
          message: `Product '${product?.name || "Unknown"}' is no longer available`,
        });
      }

      if (product.stock < cartItem.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for '${product.name}'. Only ${product.stock} unit(s) available`,
        });
      }

      const unitPrice = getEffectiveUnitPrice(product);

      orderItems.push({
        product: product._id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        image: product.images?.[0]?.secureUrl || "",
        size: cartItem.size,
        color: cartItem.color,
        quantity: cartItem.quantity,
        price: product.price,
        unitPrice,
        itemSubtotal: unitPrice * cartItem.quantity,
      });
    }

    let couponDiscount = 0;
    let appliedCouponData = {
      couponId: null,
      code: "",
      discountAmount: 0,
    };

    if (couponCode) {
      const preCouponNet = orderItems.reduce(
        (sum, item) => sum + item.itemSubtotal,
        0
      );

      const couponResult = await validateAndCalculateCoupon({
        code: couponCode,
        userId: user._id,
        orderNetAmount: preCouponNet,
      });

      if (couponResult.error) {
        return res.status(couponResult.statusCode || 400).json({
          success: false,
          message: couponResult.error,
        });
      }

      couponDiscount = couponResult.discountAmount;
      appliedCouponData = {
        couponId: couponResult.coupon._id,
        code: couponResult.coupon.code,
        discountAmount: couponResult.discountAmount,
      };
    }

    // Atomically reserve stock for every ordered item
    for (const item of orderItems) {
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: item.product,
          isActive: true,
          stock: { $gte: item.quantity },
        },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        await restoreOrderStock(deductedItems);
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for '${item.name}'. Please review your cart and try again`,
        });
      }

      deductedItems.push({
        product: item.product,
        quantity: item.quantity,
      });
    }

    if (appliedCouponData.couponId) {
      await recordCouponUsage(appliedCouponData.couponId, user._id);
      appliedCouponId = appliedCouponData.couponId;
    }

    const pricing = calculateOrderPricing(orderItems, couponDiscount);
    const shippingAddress = buildShippingAddressSnapshot(shippingAddressDoc);
    const initialStatus = paymentMethod === "COD" ? "Confirmed" : "Pending";

    const newOrder = await Order.create({
      orderNumber: generateOrderNumber(),
      userId: user._id,
      items: orderItems,
      shippingAddress,
      pricing,
      coupon: appliedCouponData,
      paymentMethod,
      paymentStatus: "Pending",
      orderStatus: initialStatus,
      notes,
      statusHistory: [
        {
          status: initialStatus,
          note:
            paymentMethod === "COD"
              ? "Order placed with Cash on Delivery"
              : "Order placed, awaiting online payment",
          updatedBy: user._id,
        },
      ],
    });

    cart.items = [];
    await cart.save();

    if (paymentMethod === "COD") {
      const orderMail = orderConfirmationTemplate({
        name: user.name,
        appName: envConfig.APP_NAME,
        order: newOrder,
      });
      sendNotificationEmail({ to: user.email, ...orderMail });
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: {
        order: newOrder,
      },
    });
  } catch (error) {
    if (deductedItems.length > 0) {
      await restoreOrderStock(deductedItems);
    }

    if (appliedCouponId) {
      await releaseCouponUsage(appliedCouponId, req.user._id);
    }

    console.error("Place order error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while placing order",
    });
  }
};

export const getAllMyOrders = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      orderStatus,
      paymentStatus,
      paymentMethod,
    } = req.query;

    const filter = { userId: user._id };

    if (orderStatus) filter.orderStatus = orderStatus;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (paymentMethod) filter.paymentMethod = paymentMethod;

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { orderNumber: { $regex: safeSearch, $options: "i" } },
        { "items.name": { $regex: safeSearch, $options: "i" } },
      ];
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Order.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      data: {
        orders,
        pagination: buildPagination({
          totalItems: totalOrders,
          pageNumber,
          limitNumber,
          totalKey: "totalOrders",
        }),
      },
    });
  } catch (error) {
    console.error("Get all my orders error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching orders",
    });
  }
};

export const getMyOrderById = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { orderId } = req.params;

    const order = await Order.findOne({
      _id: orderId,
      userId: user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order fetched successfully",
      data: {
        order,
      },
    });
  } catch (error) {
    console.error("Get my order by ID error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching order",
    });
  }
};

export const cancelMyOrder = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { orderId } = req.params;
    const { cancellationReason = "" } = req.body || {};

    const order = await Order.findOne({
      _id: orderId,
      userId: user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.orderStatus === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Order is already cancelled",
      });
    }

    if (!CANCELLABLE_BY_CUSTOMER_STATUSES.includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled once it is ${order.orderStatus}`,
      });
    }

    const wasPaid = order.paymentStatus === "Paid";

    order.orderStatus = "Cancelled";
    order.cancelledAt = new Date();
    order.cancellationReason = cancellationReason || "Cancelled by customer";

    if (wasPaid) {
      order.paymentStatus = "Refunded";
    }

    order.statusHistory.push({
      status: "Cancelled",
      note: order.cancellationReason,
      updatedBy: user._id,
    });

    await order.save();
    await Promise.all([
      restoreOrderStock(order.items),
      syncOrderCancellationPayments(order._id, order.cancellationReason),
      releaseCouponUsage(order.coupon?.couponId, order.userId),
    ]);

    const cancelMail = orderCancelledTemplate({
      name: user.name,
      appName: envConfig.APP_NAME,
      order,
    });
    sendNotificationEmail({ to: user.email, ...cancelMail });

    if (wasPaid) {
      const refundMail = refundProcessedTemplate({
        name: user.name,
        appName: envConfig.APP_NAME,
        orderNumber: order.orderNumber,
        refundAmount: order.pricing.totalAmount,
        refundReason: order.cancellationReason,
      });
      sendNotificationEmail({ to: user.email, ...refundMail });
    }

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: {
        order,
      },
    });
  } catch (error) {
    console.error("Cancel my order error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while cancelling order",
    });
  }
};

// Only Admins

export const getOrderStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      packedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      paidOrders,
      ordersToday,
      totalRevenueAgg,
      todayRevenueAgg,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ orderStatus: "Pending" }),
      Order.countDocuments({ orderStatus: "Confirmed" }),
      Order.countDocuments({ orderStatus: "Packed" }),
      Order.countDocuments({ orderStatus: "Shipped" }),
      Order.countDocuments({ orderStatus: "Delivered" }),
      Order.countDocuments({ orderStatus: "Cancelled" }),
      Order.countDocuments({ paymentStatus: "Paid" }),
      Order.countDocuments({ createdAt: { $gte: startOfToday } }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: "Cancelled" }, paymentStatus: "Paid" } },
        { $group: { _id: null, total: { $sum: "$pricing.totalAmount" } } },
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startOfToday },
            orderStatus: { $ne: "Cancelled" },
            paymentStatus: "Paid",
          },
        },
        { $group: { _id: null, total: { $sum: "$pricing.totalAmount" } } },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      message: "Order statistics fetched successfully",
      data: {
        stats: {
          totalOrders,
          pendingOrders,
          confirmedOrders,
          packedOrders,
          shippedOrders,
          deliveredOrders,
          cancelledOrders,
          paidOrders,
          totalRevenue: totalRevenueAgg[0]?.total || 0,
          ordersToday,
          revenueToday: todayRevenueAgg[0]?.total || 0,
        },
      },
    });
  } catch (error) {
    console.error("Get order stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching order statistics",
    });
  }
};

export const getAllOrdersAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      search,
      userId,
      orderStatus,
      paymentStatus,
      paymentMethod,
    } = req.query;

    const filter = {};

    if (userId) filter.userId = userId;
    if (orderStatus) filter.orderStatus = orderStatus;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (paymentMethod) filter.paymentMethod = paymentMethod;

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { orderNumber: { $regex: safeSearch, $options: "i" } },
        { "shippingAddress.fullName": { $regex: safeSearch, $options: "i" } },
        { "shippingAddress.phoneNumber": { $regex: safeSearch, $options: "i" } },
        { "shippingAddress.city": { $regex: safeSearch, $options: "i" } },
        { "items.name": { $regex: safeSearch, $options: "i" } },
      ];
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .populate("userId", "name email phoneNumber")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Order.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      data: {
        orders,
        pagination: buildPagination({
          totalItems: totalOrders,
          pageNumber,
          limitNumber,
          totalKey: "totalOrders",
        }),
      },
    });
  } catch (error) {
    console.error("Get all orders admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching orders",
    });
  }
};

export const getUserOrdersAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { userId } = req.params;
    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      orderStatus,
      paymentStatus,
    } = req.query;

    const targetUser = await User.findById(userId).select(
      "name email phoneNumber"
    );

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const filter = { userId };

    if (orderStatus) filter.orderStatus = orderStatus;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Order.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "User orders fetched successfully",
      data: {
        user: targetUser,
        orders,
        pagination: buildPagination({
          totalItems: totalOrders,
          pageNumber,
          limitNumber,
          totalKey: "totalOrders",
        }),
      },
    });
  } catch (error) {
    console.error("Get user orders admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching user orders",
    });
  }
};

export const getOrderByIdAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate("userId", "name email phoneNumber")
      .populate("statusHistory.updatedBy", "name role");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order fetched successfully",
      data: {
        order,
      },
    });
  } catch (error) {
    console.error("Get order by ID admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching order",
    });
  }
};

export const updateOrderStatusAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { orderId } = req.params;
    const { orderStatus, paymentStatus, note = "" } = req.body;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const isStatusChanging = orderStatus !== order.orderStatus;
    const isPaymentStatusChanging =
      paymentStatus !== undefined && paymentStatus !== order.paymentStatus;

    if (!isStatusChanging && !isPaymentStatusChanging) {
      return res.status(200).json({
        success: true,
        message: "No changes made. Order status is already up to date",
        data: {
          order,
        },
      });
    }

    let wasPaidBeforeCancel = false;

    if (isStatusChanging) {
      const allowedNextStatuses =
        ALLOWED_STATUS_TRANSITIONS[order.orderStatus] || [];

      if (!allowedNextStatuses.includes(orderStatus)) {
        return res.status(400).json({
          success: false,
          message:
            allowedNextStatuses.length > 0
              ? `Cannot change order status from ${order.orderStatus} to ${orderStatus}. Allowed next status: ${allowedNextStatuses.join(", ")}`
              : `Order is already ${order.orderStatus} and cannot be updated further`,
        });
      }

      order.orderStatus = orderStatus;

      if (orderStatus === "Delivered") {
        order.deliveredAt = new Date();
        if (order.paymentMethod === "COD" && order.paymentStatus === "Pending") {
          order.paymentStatus = "Paid";
          order.paymentDetails.paidAt = new Date();
        }
      }

      if (orderStatus === "Cancelled") {
        wasPaidBeforeCancel = order.paymentStatus === "Paid";
        order.cancelledAt = new Date();
        order.cancellationReason = note || "Cancelled by admin";
        if (wasPaidBeforeCancel) {
          order.paymentStatus = "Refunded";
        }
        await Promise.all([
          restoreOrderStock(order.items),
          syncOrderCancellationPayments(order._id, order.cancellationReason),
          releaseCouponUsage(order.coupon?.couponId, order.userId),
        ]);
      }

      order.statusHistory.push({
        status: orderStatus,
        note: note || `Status updated to ${orderStatus}`,
        updatedBy: currentUser._id,
      });
    }

    if (isPaymentStatusChanging) {
      order.paymentStatus = paymentStatus;
      if (paymentStatus === "Paid" && !order.paymentDetails.paidAt) {
        order.paymentDetails.paidAt = new Date();
      }
    }

    await order.save();

    if (isStatusChanging) {
      const orderOwner = await User.findById(order.userId).select("name email");

      if (orderOwner) {
        if (orderStatus === "Cancelled") {
          const cancelMail = orderCancelledTemplate({
            name: orderOwner.name,
            appName: envConfig.APP_NAME,
            order,
          });
          sendNotificationEmail({ to: orderOwner.email, ...cancelMail });

          if (wasPaidBeforeCancel) {
            const refundMail = refundProcessedTemplate({
              name: orderOwner.name,
              appName: envConfig.APP_NAME,
              orderNumber: order.orderNumber,
              refundAmount: order.pricing.totalAmount,
              refundReason: order.cancellationReason,
            });
            sendNotificationEmail({ to: orderOwner.email, ...refundMail });
          }
        } else {
          const statusMail = orderStatusUpdateTemplate({
            name: orderOwner.name,
            appName: envConfig.APP_NAME,
            order,
            note,
          });
          sendNotificationEmail({ to: orderOwner.email, ...statusMail });
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      data: {
        order,
      },
    });
  } catch (error) {
    console.error("Update order status admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating order status",
    });
  }
};
