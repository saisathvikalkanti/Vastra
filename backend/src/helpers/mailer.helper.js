import envConfig from "../config/env.config.js";
import transporter from "../config/mailer.config.js";

export const sendEmail = async ({ to, subject, html, text }) => {
  try {
    if (!to || !subject || (!html && !text)) {
      throw new Error(
        "Missing required email fields (to, subject, and html or text)"
      );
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
