import nodemailer from "nodemailer";
import envConfig from "./env.config.js";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: envConfig.SMTP_USER,
    pass: envConfig.SMTP_PASS,
  },
});

export default transporter;
