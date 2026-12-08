export const emailVerificationTemplate = ({
  name,
  verificationUrl,
  appName,
  expiryMinutes,
}) => {
  const subject = `Verify your email address – ${appName}`;

  const text = `Hi ${name},

Thanks for signing up for ${appName}! Please verify your email address by opening the link below:

${verificationUrl}

This verification link will expire in ${expiryMinutes} minutes.

If you didn't create an account, you can safely ignore this email.

– The ${appName} Team`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #18181b; padding: 24px 32px; text-align: center;">
              <h1 style="margin: 0; font-size: 20px; font-weight: 600; color: #ffffff; letter-spacing: 0.3px;">
                ${appName}
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 36px 32px 24px;">
              <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 600; color: #18181b;">
                Verify your email address
              </h2>
              <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
                Hi ${name},
              </p>
              <p style="margin: 0 0 28px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
                Thanks for signing up! Please confirm your email address by clicking the button below to activate your account.
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto 28px;">
                <tr>
                  <td align="center" style="border-radius: 6px; background-color: #2563eb;">
                    <a href="${verificationUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">
                      Verify Email Address
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Expiry Notice -->
              <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
                ⏳ <strong>Note:</strong> This verification link will expire in <strong>${expiryMinutes} minutes</strong>.
              </p>

              <!-- Fallback Link -->
              <p style="margin: 0 0 8px; font-size: 13px; line-height: 1.5; color: #71717a;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin: 0; font-size: 13px; line-height: 1.5; word-break: break-all;">
                <a href="${verificationUrl}" target="_blank" style="color: #2563eb; text-decoration: underline;">
                  ${verificationUrl}
                </a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px 28px; border-top: 1px solid #e4e4e7; text-align: center;">
              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #a1a1aa;">
                If you didn't create an account with ${appName}, you can safely ignore this email.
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

  return { subject, text, html };
};

export const passwordResetTemplate = ({
  name,
  resetUrl,
  appName,
  expiryMinutes,
}) => {
  const subject = `Reset your password – ${appName}`;

  const text = `Hi ${name},

We received a request to reset the password for your ${appName} account. Open the link below to set a new password:

${resetUrl}

This password reset link will expire in ${expiryMinutes} minutes.

If you didn't request a password reset, you can safely ignore this email—your password will remain unchanged.

– The ${appName} Team`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #18181b; padding: 24px 32px; text-align: center;">
              <h1 style="margin: 0; font-size: 20px; font-weight: 600; color: #ffffff; letter-spacing: 0.3px;">
                ${appName}
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 36px 32px 24px;">
              <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 600; color: #18181b;">
                Reset your password
              </h2>
              <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
                Hi ${name},
              </p>
              <p style="margin: 0 0 28px; font-size: 15px; line-height: 1.6; color: #3f3f46;">
                We received a request to reset the password for your ${appName} account. Click the button below to choose a new password.
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto 28px;">
                <tr>
                  <td align="center" style="border-radius: 6px; background-color: #2563eb;">
                    <a href="${resetUrl}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Expiry Notice -->
              <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #52525b; background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px;">
                ⏳ <strong>Note:</strong> This reset link will expire in <strong>${expiryMinutes} minutes</strong>.
              </p>

              <!-- Fallback Link -->
              <p style="margin: 0 0 8px; font-size: 13px; line-height: 1.5; color: #71717a;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin: 0; font-size: 13px; line-height: 1.5; word-break: break-all;">
                <a href="${resetUrl}" target="_blank" style="color: #2563eb; text-decoration: underline;">
                  ${resetUrl}
                </a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px 28px; border-top: 1px solid #e4e4e7; text-align: center;">
              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #a1a1aa;">
                If you didn't request a password reset, you can safely ignore this email—your password won't change.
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

  return { subject, text, html };
};


export const updateEmailTemplate = ({
  name,
  verificationUrl,
  appName,
  expiryMinutes,
}) => {
  const subject = `Verify your new email address — ${appName}`;

  const text = `Hi ${name},

You recently requested to update the email address associated with your ${appName} account.

Please verify your new email address by opening the link below:
${verificationUrl}

This link will expire in ${expiryMinutes} minutes.

If you did not request this change, please ignore this email and secure your account immediately.

— The ${appName} Team`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${subject}</title>
      </head>
      <body style="margin:0; padding:0; background-color:#f4f4f5; font-family:Arial, Helvetica, sans-serif; color:#18181b;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background-color:#ffffff; border-radius:8px; padding:32px; border:1px solid #e4e4e7;">
                <tr>
                  <td>
                    <h2 style="margin:0 0 16px; font-size:22px; color:#18181b;">
                      Verify your new email address
                    </h2>
                    <p style="margin:0 0 16px; font-size:15px; line-height:1.6; color:#3f3f46;">
                      Hi ${name},
                    </p>
                    <p style="margin:0 0 24px; font-size:15px; line-height:1.6; color:#3f3f46;">
                      You recently requested to update the email address for your <strong>${appName}</strong> account. Click the button below to confirm your new email address:
                    </p>
                    <div style="text-align:center; margin:28px 0;">
                      <a
                        href="${verificationUrl}"
                        style="display:inline-block; background-color:#18181b; color:#ffffff; text-decoration:none; font-size:15px; font-weight:600; padding:12px 28px; border-radius:6px;"
                      >
                        Verify New Email
                      </a>
                    </div>
                    <p style="margin:0 0 12px; font-size:13px; line-height:1.6; color:#71717a;">
                      This link will expire in <strong>${expiryMinutes} minutes</strong>.
                    </p>
                    <p style="margin:0 0 16px; font-size:13px; line-height:1.6; color:#71717a; word-break:break-all;">
                      If the button doesn't work, copy and paste this link into your browser:<br />
                      <a href="${verificationUrl}" style="color:#2563eb;">${verificationUrl}</a>
                    </p>
                    <hr style="border:none; border-top:1px solid #e4e4e7; margin:24px 0;" />
                    <p style="margin:0; font-size:12px; line-height:1.6; color:#a1a1aa;">
                      If you did not request this email change, you can safely ignore this message and consider updating your password.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return { subject, text, html };
};