import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

/**
 * Generate unique order number
 * Format: FESO + YYYYMMDD + 8-char unique ID
 */
export const generateOrderNumber = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  
  // Generate 8-character unique ID using crypto
  const uniqueId = crypto.randomBytes(4).toString('hex').toUpperCase();
  
  return `FESO${year}${month}${day}${uniqueId}`;
};

/**
 * Generate unique receipt number
 * Format: RCP + YYYYMMDD + 10-char unique ID
 */
export const generateReceiptNumber = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  
  // Generate 10-character unique ID using crypto
  const uniqueId = crypto.randomBytes(5).toString('hex').toUpperCase();
  
  return `RCP${year}${month}${day}${uniqueId}`;
};

/**
 * Generate unique tracking number
 * Format: FESO + 12-char unique ID
 */
export const generateTrackingNumber = () => {
  const prefix = 'FESO';
  // Generate 12-character unique ID using crypto
  const uniqueId = crypto.randomBytes(6).toString('hex').toUpperCase();
  
  return `${prefix}${uniqueId}`;
};

/**
 * Generate unique invoice number
 * Format: INV + YYYYMMDD + 8-char unique ID
 */
export const generateInvoiceNumber = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  
  // Generate 8-character unique ID using crypto
  const uniqueId = crypto.randomBytes(4).toString('hex').toUpperCase();
  
  return `INV${year}${month}${day}${uniqueId}`;
};

/**
 * Generate unique transaction reference
 * Format: TXN + timestamp + 6-char unique ID
 */
export const generateTransactionReference = () => {
  const timestamp = Date.now().toString();
  const uniqueId = crypto.randomBytes(3).toString('hex').toUpperCase();
  
  return `TXN${timestamp}${uniqueId}`;
};

/**
 * Validate if a string is a valid UUID
 */
export const isValidUUID = (str) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
};

/**
 * Generate a pure UUID v4
 */
export const generateUUID = () => {
  return uuidv4();
};

/**
 * Generate short unique ID (8 characters)
 */
export const generateShortId = () => {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
};

/**
 * Generate medium unique ID (16 characters)
 */
export const generateMediumId = () => {
  return crypto.randomBytes(8).toString('hex').toUpperCase();
};

/**
 * Generate long unique ID (32 characters)
 */
export const generateLongId = () => {
  return crypto.randomBytes(16).toString('hex').toUpperCase();
};

/**
 * Check if an ID is unique in a given collection
 */
export const ensureUnique = async (Model, field, generateFn, maxAttempts = 10) => {
  let attempts = 0;
  let isUnique = false;
  let generatedId;
  
  while (!isUnique && attempts < maxAttempts) {
    generatedId = generateFn();
    
    const query = {};
    query[field] = generatedId;
    
    const existing = await Model.findOne(query);
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }
  
  if (!isUnique) {
    throw new Error(`Failed to generate unique ${field} after ${maxAttempts} attempts`);
  }
  
  return generatedId;
};