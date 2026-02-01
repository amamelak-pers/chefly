import nodemailer from "nodemailer";

function createTransporter() {
  // Only create real transporter if SMTP is configured
  if (process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }
  return null;
}

export async function sendPasswordResetEmail(
  email: string,
  resetUrl: string
): Promise<boolean> {
  const transporter = createTransporter();

  // If no email configured, just log the URL (for development)
  if (!transporter) {
    console.log("\n========================================");
    console.log("EMAIL NOT CONFIGURED - Password Reset URL:");
    console.log(resetUrl);
    console.log("========================================\n");
    return false;
  }

  const mailOptions = {
    from: process.env.SMTP_FROM || "Chefly <noreply@chefly.app>",
    to: email,
    subject: "Reset Your Password - Chefly",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #ea580c; margin: 0;">Chefly</h1>
          </div>

          <div style="background: #f9fafb; border-radius: 12px; padding: 30px; margin-bottom: 20px;">
            <h2 style="margin-top: 0; color: #111;">Reset Your Password</h2>
            <p>We received a request to reset your password. Click the button below to create a new password:</p>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background: #ea580c; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">
                Reset Password
              </a>
            </div>

            <p style="color: #666; font-size: 14px;">This link will expire in 1 hour.</p>
            <p style="color: #666; font-size: 14px;">If you didn't request this, you can safely ignore this email.</p>
          </div>

          <div style="text-align: center; color: #999; font-size: 12px;">
            <p>&copy; ${new Date().getFullYear()} Chefly. All rights reserved.</p>
          </div>
        </body>
      </html>
    `,
    text: `
      Reset Your Password - Chefly

      We received a request to reset your password. Visit the link below to create a new password:

      ${resetUrl}

      This link will expire in 1 hour.

      If you didn't request this, you can safely ignore this email.
    `,
  };

  await transporter.sendMail(mailOptions);
  return true;
}
