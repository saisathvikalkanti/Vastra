const wrapEmailLayout = ({ appName, title, heading, bodyHtml, footerNote }) =>
  `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);">
          <tr>
            <td style="background-color: #18181b; padding: 24px 32px; text-align: center;">
              <h1 style="margin: 0; font-size: 20px; font-weight: 600; color: #ffffff; letter-spacing: 0.3px;">
                ${appName}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 36px 32px 24px;">
              <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 600; color: #18181b;">
                ${heading}
              </h2>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding: 20px 32px 28px; border-top: 1px solid #e4e4e7; text-align: center;">
              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #a1a1aa;">
                ${footerNote}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();

export const emailVerificationTemplate = ({
  name,
  verificationUrl,
  appName = "Vastra",
  expiryMinutes,
}) => {
  const subject = `Verify your email address – ${appName}`;

  const text = `Hi ${name},

Thanks for signing up for ${appName}! Please verify your email address by opening the link below:

${verificationUrl}

This verification link will expire in ${expiryMinutes} minutes.

If you didn't create an account, you can safely ignore this email.

– The ${appName} Team`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 28px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      Thanks for signing up! Please confirm your email address by clicking the button below to activate your account.
    </p>
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto 28px;">
      <tr>
        <td align="center" style="border-radius: 6px; background-color: #2563eb;">
          <a href="${verificationUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">
            Verify Email Address
          </a>
        </td>
      </tr>
    </table>
    <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
      <strong>Note:</strong> This verification link will expire in <strong>${expiryMinutes} minutes</strong>.
    </p>
    <p style="margin: 0 0 8px; font-size: 13px; line-height: 1.5; color: #71717a;">
      If the button doesn't work, copy and paste this link into your browser:
    </p>
    <p style="margin: 0; font-size: 13px; line-height: 1.5; word-break: break-all;">
      <a href="${verificationUrl}" target="_blank" style="color: #2563eb; text-decoration: underline;">${verificationUrl}</a>
    </p>
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: "Verify your email address",
    bodyHtml,
    footerNote: `If you didn't create an account with ${appName}, you can safely ignore this email.`,
  });

  return { subject, text, html };
};

export const passwordResetTemplate = ({
  name,
  resetUrl,
  appName = "Vastra",
  expiryMinutes,
}) => {
  const subject = `Reset your password – ${appName}`;

  const text = `Hi ${name},

We received a request to reset the password for your ${appName} account. Open the link below to set a new password:

${resetUrl}

This password reset link will expire in ${expiryMinutes} minutes.

If you didn't request a password reset, you can safely ignore this email—your password will remain unchanged.

– The ${appName} Team`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 28px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      We received a request to reset the password for your ${appName} account. Click the button below to choose a new password.
    </p>
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto 28px;">
      <tr>
        <td align="center" style="border-radius: 6px; background-color: #2563eb;">
          <a href="${resetUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">
            Reset Password
          </a>
        </td>
      </tr>
    </table>
    <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
      <strong>Note:</strong> This reset link will expire in <strong>${expiryMinutes} minutes</strong>.
    </p>
    <p style="margin: 0 0 8px; font-size: 13px; line-height: 1.5; color: #71717a;">
      If the button doesn't work, copy and paste this link into your browser:
    </p>
    <p style="margin: 0; font-size: 13px; line-height: 1.5; word-break: break-all;">
      <a href="${resetUrl}" target="_blank" style="color: #2563eb; text-decoration: underline;">${resetUrl}</a>
    </p>
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: "Reset your password",
    bodyHtml,
    footerNote:
      "If you didn't request a password reset, you can safely ignore this email—your password won't change.",
  });

  return { subject, text, html };
};

export const updateEmailTemplate = ({
  name,
  verificationUrl,
  appName = "Vastra",
  expiryMinutes,
}) => {
  const subject = `Verify your new email address – ${appName}`;

  const text = `Hi ${name},

You recently requested to update the email address associated with your ${appName} account.

Please verify your new email address by opening the link below:
${verificationUrl}

This link will expire in ${expiryMinutes} minutes.

If you did not request this change, please ignore this email and secure your account immediately.

– The ${appName} Team`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 28px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      You recently requested to update the email address for your <strong>${appName}</strong> account. Click the button below to confirm your new email address:
    </p>
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto 28px;">
      <tr>
        <td align="center" style="border-radius: 6px; background-color: #18181b;">
          <a href="${verificationUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">
            Verify New Email
          </a>
        </td>
      </tr>
    </table>
    <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
      <strong>Note:</strong> This link will expire in <strong>${expiryMinutes} minutes</strong>.
    </p>
    <p style="margin: 0 0 8px; font-size: 13px; line-height: 1.5; color: #71717a;">
      If the button doesn't work, copy and paste this link into your browser:
    </p>
    <p style="margin: 0; font-size: 13px; line-height: 1.5; word-break: break-all;">
      <a href="${verificationUrl}" target="_blank" style="color: #2563eb; text-decoration: underline;">${verificationUrl}</a>
    </p>
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: "Verify your new email address",
    bodyHtml,
    footerNote:
      "If you did not request this email change, you can safely ignore this message and consider updating your password.",
  });

  return { subject, text, html };
};

export const welcomeEmailTemplate = ({
  name,
  appName = "Vastra",
  shopUrl = "",
}) => {
  const subject = `Welcome to ${appName}!`;

  const text = `Hi ${name},

Welcome to ${appName}! Your email has been verified and your account is now ready.

Start exploring our latest collection: ${shopUrl}

– The ${appName} Team`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 28px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      Your email address is verified and your <strong>${appName}</strong> account is all set. We're excited to have you with us!
    </p>
    ${
      shopUrl
        ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto 12px;">
      <tr>
        <td align="center" style="border-radius: 6px; background-color: #18181b;">
          <a href="${shopUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">
            Start Shopping
          </a>
        </td>
      </tr>
    </table>`
        : ""
    }
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: `Welcome to ${appName}`,
    bodyHtml,
    footerNote: `Thank you for joining ${appName}. Happy shopping!`,
  });

  return { subject, text, html };
};

export const passwordChangedTemplate = ({ name, appName = "Vastra" }) => {
  const subject = `Your password was changed – ${appName}`;

  const text = `Hi ${name},

This is a confirmation that the password for your ${appName} account was recently changed.

If you did not make this change, please reset your password immediately and contact support.

– The ${appName} Team`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      This is a security confirmation that the password for your <strong>${appName}</strong> account was successfully updated.
    </p>
    <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
      If you did not perform this action, please reset your password immediately and reach out to our support team.
    </p>
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: "Password Updated",
    bodyHtml,
    footerNote: `Security notification from ${appName}.`,
  });

  return { subject, text, html };
};

export const accountSuspensionTemplate = ({
  name,
  appName = "Vastra",
  isSuspended,
}) => {
  const subject = isSuspended
    ? `Your ${appName} account has been suspended`
    : `Your ${appName} account has been reinstated`;

  const text = isSuspended
    ? `Hi ${name},\n\nYour ${appName} account has been suspended by an administrator. If you believe this is a mistake, please contact support.\n\n– The ${appName} Team`
    : `Hi ${name},\n\nGood news! Your ${appName} account suspension has been lifted and you can log in again.\n\n– The ${appName} Team`;

  const bodyHtml = isSuspended
    ? `
      <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
      <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">
        Your <strong>${appName}</strong> account has been suspended. Please contact our support team if you need assistance or believe this was an error.
      </p>
    `
    : `
      <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
      <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">
        Your <strong>${appName}</strong> account suspension has been lifted. You can now log in and continue shopping normally.
      </p>
    `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: isSuspended ? "Account Suspended" : "Account Reinstated",
    bodyHtml,
    footerNote: `Account status notification from ${appName}.`,
  });

  return { subject, text, html };
};

export const orderConfirmationTemplate = ({
  name,
  appName = "Vastra",
  order,
}) => {
  const subject = `Order Confirmed (${order.orderNumber}) – ${appName}`;

  const totalDiscount =
    (order.pricing.productDiscount || 0) + (order.pricing.couponDiscount || 0);

  const itemsText = order.items
    .map(
      (item) =>
        `- ${item.name}${item.size ? ` (${item.size})` : ""}${item.color ? ` [${item.color}]` : ""} x${item.quantity} — ₹${item.itemSubtotal}`
    )
    .join("\n");

  const addr = order.shippingAddress;
  const text = `Hi ${name},

Thank you for your order with ${appName}!

Order Number: ${order.orderNumber}
Payment Method: ${order.paymentMethod} (${order.paymentStatus})

Items:
${itemsText}

Subtotal: ₹${order.pricing.subtotal}
Discount: -₹${totalDiscount}
Shipping: ₹${order.pricing.shippingCharge}
Total Amount: ₹${order.pricing.totalAmount}

Shipping To:
${addr.fullName}, ${addr.addressLine1}, ${addr.city}, ${addr.state} - ${addr.postalCode}

– The ${appName} Team`;

  const itemsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px 0; border-bottom: 1px solid #e4e4e7; font-size: 14px; color: #27272a;">
          ${item.name}${item.size ? ` (${item.size})` : ""}${item.color ? ` • ${item.color}` : ""} × ${item.quantity}
        </td>
        <td align="right" style="padding: 8px 0; border-bottom: 1px solid #e4e4e7; font-size: 14px; color: #27272a;">
          ₹${item.itemSubtotal}
        </td>
      </tr>
    `
    )
    .join("");

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      Thank you for shopping with <strong>${appName}</strong>! Your order <strong>${order.orderNumber}</strong> is confirmed.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 20px;">
      ${itemsHtml}
      <tr>
        <td style="padding: 8px 0; font-size: 14px; color: #52525b;">Discount</td>
        <td align="right" style="padding: 8px 0; font-size: 14px; color: #16a34a;">-₹${totalDiscount}</td>
      </tr>
      <tr>
        <td style="padding: 4px 0; font-size: 14px; color: #52525b;">Shipping</td>
        <td align="right" style="padding: 4px 0; font-size: 14px; color: #52525b;">₹${order.pricing.shippingCharge}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0 0; font-size: 16px; font-weight: 600; color: #18181b;">Total (${order.paymentMethod})</td>
        <td align="right" style="padding: 10px 0 0; font-size: 16px; font-weight: 600; color: #18181b;">₹${order.pricing.totalAmount}</td>
      </tr>
    </table>
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
      <strong>Shipping Address:</strong><br />
      ${addr.fullName}, ${addr.addressLine1}${addr.addressLine2 ? `, ${addr.addressLine2}` : ""}, ${addr.city}, ${addr.state} - ${addr.postalCode}
    </p>
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: "Order Confirmed",
    bodyHtml,
    footerNote: `Thank you for ordering with ${appName}.`,
  });

  return { subject, text, html };
};

export const orderStatusUpdateTemplate = ({
  name,
  appName = "Vastra",
  order,
  note = "",
}) => {
  const subject = `Order ${order.orderNumber} is ${order.orderStatus} – ${appName}`;

  const text = `Hi ${name},

Your order ${order.orderNumber} status has been updated to: ${order.orderStatus}.
${note ? `\nNote: ${note}` : ""}

Total Amount: ₹${order.pricing.totalAmount}

– The ${appName} Team`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      Your order <strong>${order.orderNumber}</strong> has been updated to <strong>${order.orderStatus}</strong>.
    </p>
    ${
      note
        ? `<p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;"><strong>Update Note:</strong> ${note}</p>`
        : ""
    }
    <p style="margin: 0; font-size: 14px; color: #52525b;">
      Order Total: <strong>₹${order.pricing.totalAmount}</strong> (${order.paymentMethod} • ${order.paymentStatus})
    </p>
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: `Order ${order.orderStatus}`,
    bodyHtml,
    footerNote: `Order tracking update from ${appName}.`,
  });

  return { subject, text, html };
};

export const orderCancelledTemplate = ({
  name,
  appName = "Vastra",
  order,
}) => {
  const subject = `Order Cancelled (${order.orderNumber}) – ${appName}`;
  const reason = order.cancellationReason || "Cancelled upon request";

  const text = `Hi ${name},

Your order ${order.orderNumber} has been cancelled.
Reason: ${reason}
Order Amount: ₹${order.pricing.totalAmount}

– The ${appName} Team`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      Your order <strong>${order.orderNumber}</strong> (₹${order.pricing.totalAmount}) has been cancelled.
    </p>
    <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
      <strong>Reason:</strong> ${reason}
    </p>
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: "Order Cancelled",
    bodyHtml,
    footerNote: `Order cancellation confirmation from ${appName}.`,
  });

  return { subject, text, html };
};

export const refundProcessedTemplate = ({
  name,
  appName = "Vastra",
  orderNumber,
  refundAmount,
  refundReason = "",
}) => {
  const subject = `Refund Processed (${orderNumber}) – ${appName}`;
  const reason = refundReason || "Order cancelled / refunded";

  const text = `Hi ${name},

A refund of ₹${refundAmount} has been processed for your order ${orderNumber}.
Reason: ${reason}

The amount will reflect in your original payment method shortly.

– The ${appName} Team`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi ${name},</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
      A refund of <strong>₹${refundAmount}</strong> has been processed for your order <strong>${orderNumber}</strong>.
    </p>
    <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
      <strong>Reason:</strong> ${reason}<br />
      The refunded amount will reflect in your original payment source shortly.
    </p>
  `;

  const html = wrapEmailLayout({
    appName,
    title: subject,
    heading: "Refund Processed",
    bodyHtml,
    footerNote: `Refund confirmation from ${appName}.`,
  });

  return { subject, text, html };
};
