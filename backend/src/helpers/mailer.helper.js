import envConfig from "../config/env.config.js";
import transporter from "../config/mailer.config.js";

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const sendViaBrevoApi = async ({ to, subject, html, text }) => {
  const senderEmail = envConfig.SMTP_FROM || envConfig.SMTP_USER;

  if (!senderEmail) {
    throw new Error("Sender email (SMTP_FROM or SMTP_USER) is required");
  }

  const payload = {
    sender: {
      name: envConfig.APP_NAME || "Vastra",
      email: senderEmail,
    },
    to: [{ email: to }],
    subject,
  };

  if (html) payload.htmlContent = html;
  if (text) payload.textContent = text;

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": envConfig.BREVO_API_KEY,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Brevo API error (${response.status})`);
  }

  return data;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  try {
    if (!to || !subject || (!html && !text)) {
      throw new Error(
        "Missing required email fields (to, subject, and html or text)"
      );
    }

    if (envConfig.BREVO_API_KEY) {
      return await sendViaBrevoApi({ to, subject, html, text });
    }

    const mailOptions = {
      from: `"${envConfig.APP_NAME || "Vastra"}" <${envConfig.SMTP_FROM}>`,
      to,
      subject,
      text,
      html,
    };

    return await transporter.sendMail(mailOptions);
  } catch (error) {
    throw new Error(`Email sending failed: ${error.message}`);
  }
};

export const sendNotificationEmail = async ({ to, subject, html, text }) => {
  try {
    if (!to) return null;

    const recipient =
      envConfig.NODE_ENV === "development"
        ? envConfig.SMTP_USER || envConfig.SMTP_FROM
        : to;

    if (!recipient) return null;

    return await sendEmail({
      to: recipient,
      subject,
      html,
      text,
    });
  } catch (error) {
    console.error(`Notification email failed (${subject}):`, error.message);
    return null;
  }
};
