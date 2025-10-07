import crypto from "crypto";
import nodemailer from "nodemailer";

// Email service utility using Gmail with Nodemailer
let transporter = null;
let isEmailConfigured = false;

// Validate email configuration
const validateEmailConfig = () => {
  const requiredVars = ["EMAIL_USER", "EMAIL_PASS"];
  const missing = requiredVars.filter((varName) => !process.env[varName]);

  if (missing.length > 0) {
    console.warn(`⚠️  Email not configured. Missing: ${missing.join(", ")}`);
    return false;
  }

  return true;
};

// Initialize email transporter with improved configuration
const initializeEmailService = () => {
  if (!transporter && validateEmailConfig()) {
    const emailConfig = {
      host: process.env.EMAIL_HOST || "smtp.gmail.com",
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_SECURE === "true", // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      // Connection timeout and retry settings
      connectionTimeout: 60000, // 60 seconds
      greetingTimeout: 30000, // 30 seconds
      socketTimeout: 60000, // 60 seconds
      // Connection pooling
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
      // TLS options
      tls: {
        rejectUnauthorized: false, // Allow self-signed certificates
        ciphers: "SSLv3",
      },
      // Debug mode
      debug: process.env.NODE_ENV === "development",
      logger: process.env.NODE_ENV === "development",
    };

    console.log("📧 Initializing email service with config:", {
      host: emailConfig.host,
      port: emailConfig.port,
      secure: emailConfig.secure,
      user: emailConfig.auth.user,
      hasPassword: !!emailConfig.auth.pass,
    });

    transporter = nodemailer.createTransport(emailConfig);
    isEmailConfigured = true;
  }
  return transporter;
};

// Test email connection
const testEmailConnection = async () => {
  try {
    const emailTransporter = initializeEmailService();
    if (!emailTransporter) {
      throw new Error("Email not configured");
    }

    console.log("🔍 Testing email connection...");
    await emailTransporter.verify();
    console.log("✅ Email connection successful");
    return true;
  } catch (error) {
    console.error("❌ Email connection failed:", error.message);
    return false;
  }
};

// Send email helper function with retry logic
const sendEmail = async (to, subject, html, retries = 3) => {
  try {
    const emailTransporter = initializeEmailService();

    if (!isEmailConfigured) {
      console.log("📧 Email not configured. Email content:");
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`HTML: ${html}`);
      return { success: true, message: "Email logged (not configured)" };
    }

    const mailOptions = {
      from:
        process.env.EMAIL_FROM || `AgriTransport Platform <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    };

    console.log(`📧 Attempting to send email to: ${to}`);

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const info = await emailTransporter.sendMail(mailOptions);
        console.log(
          `📧 Email sent successfully on attempt ${attempt}:`,
          info.messageId
        );
        return { success: true, messageId: info.messageId };
      } catch (error) {
        console.error(`📧 Email attempt ${attempt} failed:`, error.message);

        // If it's the last attempt, throw the error
        if (attempt === retries) {
          throw error;
        }

        // Wait before retrying (exponential backoff)
        const delay = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s...
        console.log(`⏳ Retrying in ${delay / 1000} seconds...`);
        await new Promise((resolve) => setTimeout(resolve, delay));

        // Reset transporter for next attempt
        transporter = null;
        initializeEmailService();
      }
    }
  } catch (error) {
    console.error("📧 Email sending failed after all retries:", error);

    // Log specific error types for better debugging
    if (error.code === "ESOCKET" || error.code === "ETIMEDOUT") {
      console.error("🌐 Network/Connection issue detected. Possible causes:");
      console.error("   - Firewall blocking SMTP connections");
      console.error("   - ISP blocking port 587");
      console.error("   - Gmail SMTP server temporarily unavailable");
      console.error("   - Try using port 465 with SSL instead");
    } else if (error.code === "EAUTH") {
      console.error("🔐 Authentication issue detected. Possible causes:");
      console.error("   - Invalid Gmail app password");
      console.error("   - 2FA not enabled on Gmail account");
      console.error("   - App password expired or revoked");
    }

    throw error;
  }
};

/**
 * Generate verification token
 */
export const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

/**
 * Generate password reset token (JWT-based)
 */
export const generatePasswordResetToken = (userId) => {
  const jwt = require("jsonwebtoken");
  return jwt.sign(
    {
      userId,
      type: "password_reset",
      iat: Math.floor(Date.now() / 1000),
    },
    process.env.JWT_SECRET,
    { expiresIn: "15m" } // 15 minutes expiration
  );
};

/**
 * Verify password reset token
 */
export const verifyPasswordResetToken = (token) => {
  try {
    const jwt = require("jsonwebtoken");
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.type !== "password_reset") {
      throw new Error("Invalid token type");
    }

    return decoded;
  } catch (error) {
    return null;
  }
};

/**
 * Send verification email
 * @param {string} email - User email
 * @param {string} token - Verification token
 * @param {string} username - Username
 */
export const sendVerificationEmail = async (email, token, username) => {
  try {
    const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${token}`;

    const emailContent = {
      to: email,
      subject: "Verify Your AgriTransport Platform Account",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #16a34a;">Welcome to AgriTransport Platform!</h2>
          <p>Hi ${username},</p>
          <p>Thank you for signing up for AgriTransport Platform. Please verify your email address by clicking the button below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #16a34a; color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
          <p>This link will expire in 24 hours.</p>
          <p>If you didn't create an account with AgriTransport Platform, please ignore this email.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            © 2024 AgriTransport Platform. All rights reserved.
          </p>
        </div>
      `,
    };

    await sendEmail(email, emailContent.subject, emailContent.html);

    return { success: true, message: "Verification email sent" };
  } catch (error) {
    console.error("Send verification email error:", error);
    throw new Error("Failed to send verification email");
  }
};

/**
 * Send password reset email
 * @param {string} email - User email
 * @param {string} token - Reset token
 * @param {string} username - Username
 */
export const sendPasswordResetEmail = async (email, token, username) => {
  try {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;

    const emailContent = {
      to: email,
      subject: "🔐 Secure Password Reset - AgriTransport Platform",
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); padding: 40px 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">Password Reset</h1>
            <p style="color: #e8f5e8; margin: 10px 0 0 0; font-size: 16px;">Secure your AgriTransport Platform account</p>
          </div>

          <!-- Content -->
          <div style="padding: 40px 30px;">
            <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">Hi ${username},</h2>

            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 25px 0;">
              We received a request to reset your password for your AgriTransport Platform account. For your security, this reset link will expire in <strong>15 minutes</strong>.
            </p>

            <!-- CTA Button -->
            <div style="text-align: center; margin: 35px 0;">
              <a href="${resetUrl}"
                 style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); color: white; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(22, 163, 74, 0.3); transition: all 0.3s ease;">
                🔐 Reset Your Password
              </a>
            </div>

            <!-- Alternative Link -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <p style="color: #64748b; font-size: 14px; margin: 0 0 10px 0; font-weight: 500;">If the button doesn't work, copy and paste this link:</p>
              <p style="word-break: break-all; color: #16a34a; font-family: 'Courier New', monospace; font-size: 13px; margin: 0; background: #ffffff; padding: 10px; border-radius: 4px; border: 1px solid #d1d5db;">${resetUrl}</p>
            </div>

            <!-- Security Notice -->
            <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <div style="display: flex; align-items: flex-start;">
                <span style="font-size: 20px; margin-right: 12px;">⚠️</span>
                <div>
                  <h3 style="color: #92400e; margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">Security Notice</h3>
                  <ul style="color: #78350f; font-size: 14px; margin: 0; padding-left: 18px; line-height: 1.5;">
                    <li>This link expires in 15 minutes for your security</li>
                    <li>Never share this link with anyone</li>
                    <li>If you didn't request this reset, please ignore this email</li>
                    <li>Your password will remain unchanged if not reset</li>
                  </ul>
                </div>
              </div>
            </div>

            <!-- Help Section -->
            <div style="background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h3 style="color: #0c4a6e; margin: 0 0 10px 0; font-size: 16px; font-weight: 600;">Need Help?</h3>
              <p style="color: #0369a1; font-size: 14px; margin: 0; line-height: 1.5;">
                If you're having trouble resetting your password or didn't request this change, please contact our support team immediately at
                <a href="mailto:support@agritransport.com" style="color: #0284c7; text-decoration: underline;">support@agritransport.com</a>
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 30px; border-top: 1px solid #e2e8f0;">
            <div style="text-align: center;">
              <p style="color: #6b7280; font-size: 14px; margin: 0 0 10px 0;">
                © 2024 AgriTransport Platform. All rights reserved.
              </p>
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                This is an automated security email. Please do not reply to this message.
              </p>
            </div>
          </div>
        </div>
      `,
    };

    await sendEmail(email, emailContent.subject, emailContent.html);

    return { success: true, message: "Password reset email sent" };
  } catch (error) {
    console.error("Send password reset email error:", error);
    throw new Error("Failed to send password reset email");
  }
};

/**
 * Send welcome email
 * @param {string} email - User email
 * @param {string} username - Username
 */
export const sendWelcomeEmail = async (email, username) => {
  try {
    const emailContent = {
      to: email,
      subject: "Welcome to AgriTransport Platform!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #16a34a;">Welcome to AgriTransport Platform!</h2>
          <p>Hi ${username},</p>
          <p>Your email has been verified and your account is now active!</p>
          <p>You can now:</p>
          <ul>
            <li>🚚 Manage your fleet and vehicles</li>
            <li>🌾 Track your farm operations</li>
            <li>📦 Monitor orders and deliveries</li>
            <li>📍 Real-time GPS tracking</li>
            <li>📈 View analytics and reports</li>
          </ul>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.CLIENT_URL}" 
               style="background-color: #16a34a; color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; display: inline-block;">
               Get Started
            </a>
          </div>
          <p>Welcome to the future of agriculture and transport!</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            © 2024 AgriTransport Platform. All rights reserved.
          </p>
        </div>
      `,
    };

    await sendEmail(email, emailContent.subject, emailContent.html);

    return { success: true, message: "Welcome email sent" };
  } catch (error) {
    console.error("Send welcome email error:", error);
    throw new Error("Failed to send welcome email");
  }
};

/**
 * Send order confirmation email
 * @param {string} email - User email
 * @param {string} username - Username
 * @param {Object} order - Order details
 */
export const sendOrderConfirmationEmail = async (email, username, order) => {
  try {
    const emailContent = {
      to: email,
      subject: `Order Confirmation - #${order.orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #16a34a;">Order Confirmed!</h2>
          <p>Hi ${username},</p>
          <p>Thank you for your order! We've received your order and it's being processed.</p>
          
          <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Order Details</h3>
            <p><strong>Order Number:</strong> #${order.orderNumber}</p>
            <p><strong>Order Date:</strong> ${new Date(
              order.createdAt
            ).toLocaleDateString()}</p>
            <p><strong>Total Amount:</strong> $${order.total.toFixed(2)}</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.CLIENT_URL}/orders/${order._id}" 
               style="background-color: #16a34a; color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; display: inline-block;">
              Track Your Order
            </a>
          </div>
          
          <p>We'll send you another email when your order ships.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            © 2024 FESO Book Sales. All rights reserved.
          </p>
        </div>
      `,
    };

    await sendEmail(email, emailContent.subject, emailContent.html);

    return { success: true, message: "Order confirmation email sent" };
  } catch (error) {
    console.error("Send order confirmation email error:", error);
    throw new Error("Failed to send order confirmation email");
  }
};

/**
 * Send notification email
 * @param {string} email - User email
 * @param {string} subject - Email subject
 * @param {string} content - Email content
 */
export const sendNotificationEmail = async (email, subject, content) => {
  try {
    const emailContent = {
      to: email,
      subject: `AgriTransport Platform - ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #16a34a;">AgriTransport Platform</h2>
          ${content}
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            © 2024 AgriTransport Platform. All rights reserved.<br>
            You can manage your notification preferences in your account settings.
          </p>
        </div>
      `,
    };

    await sendEmail(email, emailContent.subject, emailContent.html);

    return { success: true, message: "Notification email sent" };
  } catch (error) {
    console.error("Send notification email error:", error);
    throw new Error("Failed to send notification email");
  }
};

/**
 * Send account deletion request email
 * @param {string} email - User email
 * @param {string} username - Username
 * @param {string} token - Deletion token
 */
export const sendAccountDeletionRequestEmail = async (
  email,
  username,
  token
) => {
  try {
    const deletionUrl = `${process.env.CLIENT_URL}/confirm-account-deletion?token=${token}`;

    const emailContent = {
      to: email,
      subject: "⚠️ Account Deletion Request - AgriTransport Platform",
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); padding: 40px 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">Account Deletion Request</h1>
            <p style="color: #fecaca; margin: 10px 0 0 0; font-size: 16px;">Please confirm your account deletion</p>
          </div>

          <!-- Content -->
          <div style="padding: 40px 30px;">
            <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">Hi ${username},</h2>

            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 25px 0;">
              We received a request to permanently delete your AgriTransport Platform account. This action <strong>cannot be undone</strong> and will result in the complete removal of your account and all associated data.
            </p>

            <!-- Warning Box -->
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <div style="display: flex; align-items: flex-start;">
                <span style="font-size: 20px; margin-right: 12px;">⚠️</span>
                <div>
                  <h3 style="color: #991b1b; margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">Important Warning</h3>
                  <ul style="color: #7f1d1d; font-size: 14px; margin: 0; padding-left: 18px; line-height: 1.5;">
                    <li>Your account and all personal data will be permanently deleted</li>
                    <li>All orders, reviews, and purchase history will be removed</li>
                    <li>You will lose access to any digital content</li>
                    <li>This action cannot be reversed</li>
                  </ul>
                </div>
              </div>
            </div>

            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 25px 0;">
              If you did not request this deletion, please ignore this email. The request will automatically expire in 24 hours.
            </p>

            <!-- CTA Button -->
            <div style="text-align: center; margin: 35px 0;">
              <a href="${deletionUrl}"
                 style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: white; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);">
                🗑️ Confirm Account Deletion
              </a>
            </div>

            <!-- Alternative Link -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <p style="color: #64748b; font-size: 14px; margin: 0 0 10px 0; font-weight: 500;">If the button doesn't work, copy and paste this link:</p>
              <p style="word-break: break-all; color: #dc2626; font-family: 'Courier New', monospace; font-size: 13px; margin: 0; background: #ffffff; padding: 10px; border-radius: 4px; border: 1px solid #d1d5db;">${deletionUrl}</p>
            </div>

            <!-- Cancel Option -->
            <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h3 style="color: #166534; margin: 0 0 10px 0; font-size: 16px; font-weight: 600;">Changed Your Mind?</h3>
              <p style="color: #14532d; font-size: 14px; margin: 0; line-height: 1.5;">
                You can cancel this deletion request anytime before confirming it. Simply log in to your account and navigate to account settings.
              </p>
            </div>

            <!-- Help Section -->
            <div style="background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h3 style="color: #0c4a6e; margin: 0 0 10px 0; font-size: 16px; font-weight: 600;">Need Help?</h3>
              <p style="color: #0369a1; font-size: 14px; margin: 0; line-height: 1.5;">
                If you have any questions or concerns about account deletion, please contact our support team at
                <a href="mailto:support@agritransport.com" style="color: #0284c7; text-decoration: underline;">support@agritransport.com</a>
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 30px; border-top: 1px solid #e2e8f0;">
            <div style="text-align: center;">
              <p style="color: #6b7280; font-size: 14px; margin: 0 0 10px 0;">
                © 2024 AgriTransport Platform. All rights reserved.
              </p>
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                This is an automated security email. Please do not reply to this message.
              </p>
            </div>
          </div>
        </div>
      `,
    };

    await sendEmail(email, emailContent.subject, emailContent.html);

    return { success: true, message: "Account deletion request email sent" };
  } catch (error) {
    console.error("Send account deletion request email error:", error);
    throw new Error("Failed to send account deletion request email");
  }
};

/**
 * Send account deletion confirmation email
 * @param {string} email - User email
 * @param {string} username - Username
 */
export const sendAccountDeletionConfirmationEmail = async (email, username) => {
  try {
    const emailContent = {
      to: email,
      subject: "✅ Account Deletion Confirmed - AgriTransport Platform",
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); padding: 40px 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">Account Deleted</h1>
            <p style="color: #e8f5e8; margin: 10px 0 0 0; font-size: 16px;">Your account has been successfully deleted</p>
          </div>

          <!-- Content -->
          <div style="padding: 40px 30px;">
            <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">Goodbye ${username},</h2>

            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 25px 0;">
              Your AgriTransport Platform account has been successfully deleted. We appreciate the time you spent with us and hope our service met your needs during your time here.
            </p>

            <!-- What Happened Box -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h3 style="color: #1f2937; margin: 0 0 15px 0; font-size: 18px; font-weight: 600;">What Happened to Your Data?</h3>
              <ul style="color: #4b5563; font-size: 14px; margin: 0; padding-left: 18px; line-height: 1.6;">
                <li>Your account and personal information have been anonymized</li>
                <li>All data will be permanently deleted in 30 days</li>
                <li>Order history and reviews have been removed</li>
                <li>Your email address and username are no longer associated with any account</li>
              </ul>
            </div>

            <!-- GDPR Compliance -->
            <div style="background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h3 style="color: #0c4a6e; margin: 0 0 10px 0; font-size: 16px; font-weight: 600;">GDPR Compliance</h3>
              <p style="color: #0369a1; font-size: 14px; margin: 0; line-height: 1.5;">
                As per GDPR regulations, we maintain your anonymized data for 30 days to allow for any legal or compliance requirements. After this period, all your data will be permanently and irreversibly deleted from our systems.
              </p>
            </div>

            <!-- Come Back Anytime -->
            <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <div style="display: flex; align-items: flex-start;">
                <span style="font-size: 20px; margin-right: 12px;">💡</span>
                <div>
                  <h3 style="color: #92400e; margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">Want to Come Back?</h3>
                  <p style="color: #78350f; font-size: 14px; margin: 0; line-height: 1.5;">
                    If you change your mind within the next 30 days, please contact our support team immediately. We may be able to restore your account depending on the circumstances.
                  </p>
                </div>
              </div>
            </div>

            <!-- Help Section -->
            <div style="background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h3 style="color: #0c4a6e; margin: 0 0 10px 0; font-size: 16px; font-weight: 600;">Questions?</h3>
              <p style="color: #0369a1; font-size: 14px; margin: 0; line-height: 1.5;">
                If you have any questions about your account deletion or need assistance, please contact our support team at
                <a href="mailto:support@agritransport.com" style="color: #0284c7; text-decoration: underline;">support@agritransport.com</a>
              </p>
            </div>

            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 25px 0; text-align: center;">
              Thank you for being part of the AgriTransport Platform community.
            </p>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 30px; border-top: 1px solid #e2e8f0;">
            <div style="text-align: center;">
              <p style="color: #6b7280; font-size: 14px; margin: 0 0 10px 0;">
                © 2024 AgriTransport Platform. All rights reserved.
              </p>
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                This is an automated confirmation email. Please do not reply to this message.
              </p>
            </div>
          </div>
        </div>
      `,
    };

    await sendEmail(email, emailContent.subject, emailContent.html);

    return {
      success: true,
      message: "Account deletion confirmation email sent",
    };
  } catch (error) {
    console.error("Send account deletion confirmation email error:", error);
    throw new Error("Failed to send account deletion confirmation email");
  }
};

/**
 * Test email connection
 * @returns {Promise<boolean>} - Connection test result
 */
export { testEmailConnection };
