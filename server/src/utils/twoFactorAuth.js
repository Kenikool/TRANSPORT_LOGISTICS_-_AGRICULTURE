import speakeasy from "speakeasy";
import qrcode from "qrcode";
import crypto from "crypto";
import CryptoJS from "crypto-js";

// Encryption key for sensitive 2FA data (should be in environment variables)
const ENCRYPTION_KEY =
  process.env.TWO_FA_ENCRYPTION_KEY || "default-key-change-in-production";

/**
 * Generate a secure TOTP secret
 */
export const generateTOTPSecret = () => {
  return speakeasy.generateSecret({
    name: "FESO Book Sales",
    issuer: "FESO",
    length: 32,
  });
};

/**
 * Verify a TOTP code against a secret
 */
export const verifyTOTPCode = (secret, code, window = 2) => {
  try {
    const decryptedSecret = decryptData(secret);
    return speakeasy.totp.verify({
      secret: decryptedSecret,
      encoding: "base32",
      token: code,
      window: window, // Allow ±30 seconds (2*30s = 60s total window)
    });
  } catch (error) {
    console.error("TOTP verification error:", error);
    return false;
  }
};

/**
 * Generate QR code data URL for authenticator apps
 */
export const generateQRCode = async (secret) => {
  try {
    const decryptedSecret = decryptData(secret);
    const otpauthUrl = speakeasy.otpauthURL({
      secret: decryptedSecret,
      label: "FESO Book Sales",
      issuer: "FESO",
      encoding: "base32",
    });

    const qrCodeDataURL = await qrcode.toDataURL(otpauthUrl);
    return qrCodeDataURL;
  } catch (error) {
    console.error("QR code generation error:", error);
    throw new Error("Failed to generate QR code");
  }
};

/**
 * Generate backup codes
 */
export const generateBackupCodes = (count = 10) => {
  const codes = [];
  for (let i = 0; i < count; i++) {
    // Generate 8-character alphanumeric codes
    const code = crypto.randomBytes(4).toString("hex").toUpperCase();
    codes.push(code);
  }
  return codes.map((code) => encryptData(code));
};

/**
 * Verify a backup code
 */
export const verifyBackupCode = (encryptedCodes, inputCode) => {
  for (let i = 0; i < encryptedCodes.length; i++) {
    try {
      const decryptedCode = decryptData(encryptedCodes[i]);
      if (decryptedCode === inputCode.toUpperCase()) {
        return i; // Return index of used code
      }
    } catch (error) {
      continue; // Skip invalid encrypted codes
    }
  }
  return -1; // Code not found
};

/**
 * Generate device fingerprint
 */
export const generateDeviceFingerprint = (req) => {
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.get("User-Agent") || "";
  const deviceInfo = `${ip}|${userAgent}`;

  // Create a hash of the device info
  return crypto.createHash("sha256").update(deviceInfo).digest("hex");
};

/**
 * Generate secure device trust token
 */
export const generateDeviceTrustToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

/**
 * Encrypt sensitive data
 */
export const encryptData = (data) => {
  try {
    return CryptoJS.AES.encrypt(data, ENCRYPTION_KEY).toString();
  } catch (error) {
    console.error("Encryption error:", error);
    throw new Error("Failed to encrypt data");
  }
};

/**
 * Decrypt sensitive data
 */
export const decryptData = (encryptedData) => {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error("Decryption error:", error);
    throw new Error("Failed to decrypt data");
  }
};

/**
 * Get TOTP secret for manual entry (decrypted)
 */
export const getTOTPSecretForManualEntry = (encryptedSecret) => {
  try {
    return decryptData(encryptedSecret);
  } catch (error) {
    console.error("Failed to get TOTP secret for manual entry:", error);
    return null;
  }
};

/**
 * Validate 2FA setup data
 */
export const validateTwoFactorSetup = (secret, code) => {
  if (!secret || !code) {
    return { valid: false, error: "Secret and code are required" };
  }

  if (!verifyTOTPCode(secret, code)) {
    return { valid: false, error: "Invalid TOTP code" };
  }

  return { valid: true };
};

/**
 * Clean up expired trusted devices (utility function)
 */
export const cleanupExpiredDevices = (devices) => {
  const now = new Date();
  return devices.filter((device) => device.expiresAt > now);
};
