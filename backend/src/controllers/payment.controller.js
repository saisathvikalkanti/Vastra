import envConfig from "../config/env.config.js";
import { releaseCouponUsage } from "../helpers/coupon.helper.js";
import {
  orderConfirmationTemplate,
  refundProcessedTemplate,
} from "../helpers/emailTemplate.helper.js";
import { sendNotificationEmail } from "../helpers/mailer.helper.js";
import { restoreOrderStock } from "../helpers/order.helper.js";
import {
  generateGatewayOrderId,
  generateTransactionId,
  generatePaymentSignature,
  verifyPaymentSignature,
} from "../helpers/payment.helper.js";
import {
  escapeRegex,
  getPaginationParams,
  buildPagination,
  getStartOfToday,
} from "../helpers/query.helper.js";
import { checkUserStatus } from "../helpers/user.helper.js";
import Order from "../models/order.model.js";
import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";

// Authenticated Users (Customers & Admins)

export const initiatePayment = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { orderId, paymentChannel } = req.body;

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
        message: "Cannot initiate payment for a cancelled order",
      });
    }

    if (order.orderStatus === "Delivered") {
      return res.status(400).json({
        success: false,
        message: "Order has already been delivered",
      });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(409).json({
        success: false,
        message: "Payment for this order is already completed",
      });
    }

    // Cash on Delivery flow
    if (order.paymentMethod === "COD") {
      const existingCodPayment = await Payment.findOne({
        orderId: order._id,
        paymentMethod: "COD",
        status: "Initiated",
      });

      if (existingCodPayment) {
        return res.status(200).json({
          success: true,
          message: "Cash on Delivery payment record already initiated",
          data: {
            payment: existingCodPayment,
          },
        });
      }

      const codPayment = await Payment.create({
        orderId: order._id,
        userId: user._id,
        amount: order.pricing.totalAmount,
        currency: "INR",
        paymentMethod: "COD",
        paymentChannel: "Cash",
        provider: "COD",
        gatewayOrderId: generateGatewayOrderId("COD"),
        status: "Initiated",
      });

      return res.status(201).json({
        success: true,
        message:
          "Cash on Delivery payment initiated. Pay in cash upon delivery",
        data: {
          payment: codPayment,
        },
      });
    }

    // Online Mock Payment Gateway flow (VastraPay)
    if (paymentChannel === "Cash") {
      return res.status(400).json({
        success: false,
        message:
          "Cash channel is only valid for COD orders. Choose UPI, Card, NetBanking, or Wallet",
      });
    }

    const selectedChannel = paymentChannel || "UPI";

    // Mark any prior unfinished attempts as failed so retries stay clean
    await Payment.updateMany(
      { orderId: order._id, status: "Initiated" },
      {
        $set: {
          status: "Failed",
          failureReason: "Superseded by a new payment attempt",
        },
      }
    );

    const gatewayOrderId = generateGatewayOrderId("VPAY-ORD");
    const mockTransactionId = generateTransactionId("VPAY-TXN");
    const amount = order.pricing.totalAmount;

    const signature = generatePaymentSignature({
      gatewayOrderId,
      transactionId: mockTransactionId,
      amount,
    });

    const newPayment = await Payment.create({
      orderId: order._id,
      userId: user._id,
      amount,
      currency: "INR",
      paymentMethod: "Online",
      paymentChannel: selectedChannel,
      provider: "VastraPay",
      gatewayOrderId,
      status: "Initiated",
    });

    return res.status(201).json({
      success: true,
      message: "Online payment initiated successfully",
      data: {
        payment: newPayment,
        checkoutPayload: {
          gatewayOrderId,
          transactionId: mockTransactionId,
          amount,
          currency: "INR",
          signature,
        },
      },
    });
  } catch (error) {
    console.error("Initiate payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while initiating payment",
    });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { gatewayOrderId, transactionId, signature } = req.body;

    const payment = await Payment.findOne({
      gatewayOrderId,
      userId: user._id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    if (payment.status === "Paid") {
      return res.status(200).json({
        success: true,
        message: "Payment is already verified",
        data: {
          payment,
        },
      });
    }

    if (payment.paymentMethod !== "Online") {
      return res.status(400).json({
        success: false,
        message: "COD payments are verified upon cash collection by admin",
      });
    }

    if (payment.status !== "Initiated") {
      return res.status(400).json({
        success: false,
        message: `Cannot verify a payment with status ${payment.status}`,
      });
    }

    const order = await Order.findOne({
      _id: payment.orderId,
      userId: user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Associated order not found",
      });
    }

    if (order.orderStatus === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot verify payment for a cancelled order",
      });
    }

    const isSignatureValid = verifyPaymentSignature({
      gatewayOrderId,
      transactionId,
      amount: payment.amount,
      signature,
    });

    if (!isSignatureValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature. Verification failed",
      });
    }

    const paidAt = new Date();

    payment.status = "Paid";
    payment.transactionId = transactionId;
    payment.paidAt = paidAt;

    order.paymentStatus = "Paid";
    order.paymentDetails = {
      provider: payment.provider,
      transactionId,
      paidAt,
    };

    if (order.orderStatus === "Pending") {
      order.orderStatus = "Confirmed";
      order.statusHistory.push({
        status: "Confirmed",
        note: `Online payment verified via ${payment.paymentChannel}`,
        updatedBy: user._id,
      });
    }

    await Promise.all([payment.save(), order.save()]);

    const orderMail = orderConfirmationTemplate({
      name: user.name,
      appName: envConfig.APP_NAME,
      order,
    });
    sendNotificationEmail({ to: user.email, ...orderMail });

    return res.status(200).json({
      success: true,
      message: "Payment verified and order confirmed successfully",
      data: {
        payment,
        order,
      },
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while verifying payment",
    });
  }
};

export const markPaymentFailed = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { gatewayOrderId, failureReason } = req.body;

    const payment = await Payment.findOne({
      gatewayOrderId,
      userId: user._id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    if (payment.status !== "Initiated") {
      return res.status(400).json({
        success: false,
        message: `Cannot mark a ${payment.status} payment as failed`,
      });
    }

    payment.status = "Failed";
    payment.failureReason =
      failureReason || "Payment cancelled or failed during checkout";
    await payment.save();

    const order = await Order.findOne({
      _id: payment.orderId,
      userId: user._id,
    });

    if (
      order &&
      order.paymentStatus !== "Paid" &&
      order.orderStatus !== "Cancelled"
    ) {
      order.paymentStatus = "Failed";
      await order.save();
    }

    return res.status(200).json({
      success: true,
      message: "Payment marked as failed",
      data: {
        payment,
      },
    });
  } catch (error) {
    console.error("Mark payment failed error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while updating payment status",
    });
  }
};

export const getAllMyPayments = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const {
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
      status,
      paymentMethod,
      paymentChannel,
    } = req.query;

    const filter = { userId: user._id };

    if (status) filter.status = status;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (paymentChannel) filter.paymentChannel = paymentChannel;

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [payments, totalPayments] = await Promise.all([
      Payment.find(filter)
        .populate("orderId", "orderNumber orderStatus pricing.totalAmount")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Payment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Payments fetched successfully",
      data: {
        payments,
        pagination: buildPagination({
          totalItems: totalPayments,
          pageNumber,
          limitNumber,
          totalKey: "totalPayments",
        }),
      },
    });
  } catch (error) {
    console.error("Get all my payments error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching payments",
    });
  }
};

export const getMyPaymentById = async (req, res) => {
  try {
    const user = req.user;
    if (!checkUserStatus(user, res)) return;

    const { paymentId } = req.params;

    const payment = await Payment.findOne({
      _id: paymentId,
      userId: user._id,
    }).populate("orderId", "orderNumber orderStatus pricing.totalAmount");

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment fetched successfully",
      data: {
        payment,
      },
    });
  } catch (error) {
    console.error("Get my payment by ID error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching payment",
    });
  }
};

// Only Admins

export const getPaymentStats = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const startOfToday = getStartOfToday();

    const [
      totalPayments,
      paidPayments,
      initiatedPayments,
      failedPayments,
      refundedPayments,
      codPayments,
      onlinePayments,
      collectedAgg,
      refundedAgg,
      collectedTodayAgg,
    ] = await Promise.all([
      Payment.countDocuments(),
      Payment.countDocuments({ status: "Paid" }),
      Payment.countDocuments({ status: "Initiated" }),
      Payment.countDocuments({ status: "Failed" }),
      Payment.countDocuments({ status: "Refunded" }),
      Payment.countDocuments({ paymentMethod: "COD" }),
      Payment.countDocuments({ paymentMethod: "Online" }),
      Payment.aggregate([
        { $match: { status: "Paid" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { status: "Refunded" } },
        { $group: { _id: null, total: { $sum: "$refundAmount" } } },
      ]),
      Payment.aggregate([
        { $match: { status: "Paid", paidAt: { $gte: startOfToday } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      message: "Payment statistics fetched successfully",
      data: {
        stats: {
          totalPayments,
          paidPayments,
          initiatedPayments,
          failedPayments,
          refundedPayments,
          codPayments,
          onlinePayments,
          totalCollectedAmount: collectedAgg[0]?.total || 0,
          totalRefundedAmount: refundedAgg[0]?.total || 0,
          collectedToday: collectedTodayAgg[0]?.total || 0,
        },
      },
    });
  } catch (error) {
    console.error("Get payment stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching payment statistics",
    });
  }
};

export const getAllPaymentsAdmin = async (req, res) => {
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
      orderId,
      status,
      paymentMethod,
      paymentChannel,
    } = req.query;

    const filter = {};

    if (userId) filter.userId = userId;
    if (orderId) filter.orderId = orderId;
    if (status) filter.status = status;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (paymentChannel) filter.paymentChannel = paymentChannel;

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { gatewayOrderId: { $regex: safeSearch, $options: "i" } },
        { transactionId: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const { pageNumber, limitNumber, skip, sortOrder } = getPaginationParams({
      page,
      limit,
      order,
    });

    const [payments, totalPayments] = await Promise.all([
      Payment.find(filter)
        .populate("userId", "name email phoneNumber")
        .populate("orderId", "orderNumber orderStatus pricing.totalAmount")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),
      Payment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Payments fetched successfully",
      data: {
        payments,
        pagination: buildPagination({
          totalItems: totalPayments,
          pageNumber,
          limitNumber,
          totalKey: "totalPayments",
        }),
      },
    });
  } catch (error) {
    console.error("Get all payments admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching payments",
    });
  }
};

export const markCodPaymentCollectedAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { orderId } = req.params;
    const { note = "" } = req.body || {};

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.paymentMethod !== "COD") {
      return res.status(400).json({
        success: false,
        message: "This order is not a Cash on Delivery order",
      });
    }

    if (order.orderStatus === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot collect payment for a cancelled order",
      });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(409).json({
        success: false,
        message: "COD payment has already been collected for this order",
      });
    }

    const paidAt = new Date();
    const transactionId = generateTransactionId("COD-TXN");

    let payment = await Payment.findOne({
      orderId: order._id,
      paymentMethod: "COD",
      status: "Initiated",
    });

    if (payment) {
      payment.status = "Paid";
      payment.transactionId = transactionId;
      payment.paidAt = paidAt;
      await payment.save();
    } else {
      payment = await Payment.create({
        orderId: order._id,
        userId: order.userId,
        amount: order.pricing.totalAmount,
        currency: "INR",
        paymentMethod: "COD",
        paymentChannel: "Cash",
        provider: "COD",
        gatewayOrderId: generateGatewayOrderId("COD"),
        transactionId,
        status: "Paid",
        paidAt,
      });
    }

    order.paymentStatus = "Paid";
    order.paymentDetails = {
      provider: "COD",
      transactionId,
      paidAt,
    };

    if (note) {
      order.statusHistory.push({
        status: order.orderStatus,
        note,
        updatedBy: currentUser._id,
      });
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: "COD payment marked as collected successfully",
      data: {
        payment,
        order,
      },
    });
  } catch (error) {
    console.error("Mark COD payment collected admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while collecting COD payment",
    });
  }
};

export const refundPaymentAdmin = async (req, res) => {
  try {
    const currentUser = req.user;
    if (!checkUserStatus(currentUser, res)) return;

    const { paymentId } = req.params;
    const { refundReason = "" } = req.body || {};

    const payment = await Payment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    if (payment.status === "Refunded") {
      return res.status(409).json({
        success: false,
        message: "Payment has already been refunded",
      });
    }

    if (payment.status !== "Paid") {
      return res.status(400).json({
        success: false,
        message: "Only paid payments can be refunded",
      });
    }

    const refundedAt = new Date();
    const finalReason = refundReason || "Refunded by admin";

    payment.status = "Refunded";
    payment.refundAmount = payment.amount;
    payment.refundReason = finalReason;
    payment.refundedAt = refundedAt;

    const order = await Order.findById(payment.orderId);

    if (order) {
      order.paymentStatus = "Refunded";

      if (order.orderStatus !== "Cancelled") {
        order.orderStatus = "Cancelled";
        order.cancelledAt = refundedAt;
        order.cancellationReason = finalReason;
        order.statusHistory.push({
          status: "Cancelled",
          note: `Order cancelled and refunded: ${finalReason}`,
          updatedBy: currentUser._id,
        });
        await Promise.all([
          restoreOrderStock(order.items),
          releaseCouponUsage(order.coupon?.couponId, order.userId),
        ]);
      }

      await order.save();
    }

    await payment.save();

    const paymentOwner = await User.findById(payment.userId).select(
      "name email"
    );

    if (paymentOwner) {
      const refundMail = refundProcessedTemplate({
        name: paymentOwner.name,
        appName: envConfig.APP_NAME,
        orderNumber: order?.orderNumber || payment.gatewayOrderId,
        refundAmount: payment.refundAmount,
        refundReason: finalReason,
      });
      sendNotificationEmail({ to: paymentOwner.email, ...refundMail });
    }

    return res.status(200).json({
      success: true,
      message: "Payment refunded successfully",
      data: {
        payment,
        order,
      },
    });
  } catch (error) {
    console.error("Refund payment admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while refunding payment",
    });
  }
};
