import crypto from "crypto";
import envConfig from "../config/env.config.js";
import Payment from "../models/payment.model.js";

const getPaymentSecret = () => {
  const secret = envConfig.PAYMENT_SECRET || envConfig.JWT_SECRET;
  if (!secret) {
    throw new Error("Payment signing secret is not configured");
  }
  return secret;
};

const buildDateStamp = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
};

export const generateGatewayOrderId = (prefix = "VPAY-ORD") => {
  const randomDigits = crypto.randomInt(100000, 999999);
  return `${prefix}-${buildDateStamp()}-${randomDigits}`;
};

export const generateTransactionId = (prefix = "VPAY-TXN") => {
  const randomHex = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `${prefix}-${buildDateStamp()}-${randomHex}`;
};

export const generatePaymentSignature = ({
  gatewayOrderId,
  transactionId,
  amount,
}) => {
  const payload = `${gatewayOrderId}|${transactionId}|${amount}`;
  return crypto
    .createHmac("sha256", getPaymentSecret())
    .update(payload)
    .digest("hex");
};

export const verifyPaymentSignature = ({
  gatewayOrderId,
  transactionId,
  amount,
  signature,
}) => {
  if (!gatewayOrderId || !transactionId || !signature) return false;

  const expectedSignature = generatePaymentSignature({
    gatewayOrderId,
    transactionId,
    amount,
  });

  const expectedBuffer = Buffer.from(expectedSignature, "utf8");
  const receivedBuffer = Buffer.from(signature, "utf8");

  if (expectedBuffer.length !== receivedBuffer.length) return false;

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
};

export const syncOrderCancellationPayments = async (orderId, refundReason) => {
  const now = new Date();

  const paidPayment = await Payment.findOne({ orderId, status: "Paid" });

  if (paidPayment) {
    paidPayment.status = "Refunded";
    paidPayment.refundAmount = paidPayment.amount;
    paidPayment.refundReason = refundReason || "Order cancelled";
    paidPayment.refundedAt = now;
    await paidPayment.save();
  }

  await Payment.updateMany(
    { orderId, status: "Initiated" },
    {
      $set: {
        status: "Failed",
        failureReason: "Associated order was cancelled",
      },
    }
  );
};
