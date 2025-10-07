import jwt from 'jsonwebtoken';

/**
 * Verify JWT token for regular users
 * @param {string} token - JWT token
 * @returns {object|null} - Decoded token or null if invalid
 */
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    console.error('Token verification failed:', error.message);
    return null;
  }
};

/**
 * Verify JWT token for admin users
 * @param {string} token - JWT token
 * @returns {object|null} - Decoded token or null if invalid
 */
export const verifyAdminToken = (token) => {
  try {
    return jwt.verify(token, process.env.ADMIN_JWT_SECRET);
  } catch (error) {
    console.error('Admin token verification failed:', error.message);
    return null;
  }
};

/**
 * Middleware to authenticate users
 */
export const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication failed'
    });
  }
};

/**
 * Middleware to authenticate admin users
 */
export const authenticateAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Admin access token required'
      });
    }

    const token = authHeader.substring(7);
    const decoded = verifyAdminToken(token);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired admin token'
      });
    }

    req.admin = decoded;
    next();
  } catch (error) {
    console.error('Admin authentication error:', error);
    res.status(500).json({
      success: false,
      message: 'Admin authentication failed'
    });
  }
};

/**
 * Middleware to check user roles
 * @param {Array} allowedRoles - Array of allowed roles
 */
export const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.user?.role || req.admin?.role;
    
    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }
    
    next();
  };
};

/**
 * Middleware for super admin only
 */
export const requireSuperAdmin = requireRole(['super_admin']);

/**
 * Middleware for admin and super admin
 */
export const requireAdmin = requireRole(['admin', 'super_admin']);

/**
 * Middleware for transport managers and above
 */
export const requireTransportManager = requireRole(['transport_manager', 'admin', 'super_admin']);

/**
 * Middleware for agriculture managers and above
 */
export const requireAgricultureManager = requireRole(['agriculture_manager', 'admin', 'super_admin']);