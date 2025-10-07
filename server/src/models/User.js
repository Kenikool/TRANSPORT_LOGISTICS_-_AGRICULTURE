import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  // Basic Information
  clerkId: {
    type: String,
    unique: true,
    sparse: true, // Allow null values but ensure uniqueness when present
    index: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
    index: true
  },
  password: {
    type: String,
    required: function() {
      return !this.clerkId; // Password required only if not using Clerk
    },
    minlength: 6
  },
  
  // Personal Information
  firstName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  displayName: {
    type: String,
    trim: true,
    maxlength: 100
  },
  phoneNumber: {
    type: String,
    trim: true,
    index: true
  },
  dateOfBirth: {
    type: Date
  },
  
  // Role and Permissions
  role: {
    type: String,
    enum: [
      'super_admin',        // Platform owner (you)
      'transport_manager',  // Manages fleet and drivers
      'agriculture_manager', // Manages farms and products
      'driver',            // Delivery drivers
      'farmer',            // Farm owners/suppliers
      'customer'           // End customers
    ],
    default: 'customer',
    index: true
  },
  permissions: [{
    type: String,
    enum: [
      'manage_users',
      'manage_vehicles',
      'manage_farms',
      'manage_orders',
      'manage_deliveries',
      'view_analytics',
      'manage_payments',
      'manage_system'
    ]
  }],
  
  // Address Information
  address: {
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    zipCode: { type: String, trim: true },
    country: { type: String, trim: true, default: 'Nigeria' },
    coordinates: {
      latitude: { type: Number },
      longitude: { type: Number }
    }
  },
  
  // Profile Information
  avatar: {
    type: String, // Cloudinary URL
    default: null
  },
  bio: {
    type: String,
    maxlength: 500
  },
  
  // Account Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  isVerified: {
    type: Boolean,
    default: false,
    index: true
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  phoneVerified: {
    type: Boolean,
    default: false
  },
  
  // Authentication
  lastLogin: {
    type: Date,
    default: Date.now
  },
  loginCount: {
    type: Number,
    default: 0
  },
  
  // Role-specific Information
  driverInfo: {
    licenseNumber: { type: String, trim: true },
    licenseExpiry: { type: Date },
    vehicleAssigned: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Vehicle' 
    },
    isAvailable: { type: Boolean, default: true },
    currentLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      lastUpdated: { type: Date }
    },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 }
    }
  },
  
  farmerInfo: {
    farmName: { type: String, trim: true },
    farmSize: { type: Number }, // in acres
    farmLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      address: { type: String }
    },
    cropTypes: [{ type: String }],
    certifications: [{
      name: { type: String },
      issuedBy: { type: String },
      issuedDate: { type: Date },
      expiryDate: { type: Date },
      certificateUrl: { type: String }
    }],
    bankDetails: {
      accountName: { type: String },
      accountNumber: { type: String },
      bankName: { type: String },
      bankCode: { type: String }
    },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 }
    }
  },
  
  customerInfo: {
    preferredDeliveryTime: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'anytime'],
      default: 'anytime'
    },
    deliveryInstructions: { type: String, maxlength: 500 },
    paymentMethods: [{
      type: { type: String, enum: ['card', 'bank_transfer', 'cash'] },
      isDefault: { type: Boolean, default: false },
      details: { type: mongoose.Schema.Types.Mixed }
    }]
  },
  
  // Notifications
  notificationPreferences: {
    email: { type: Boolean, default: true },
    sms: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
    orderUpdates: { type: Boolean, default: true },
    promotions: { type: Boolean, default: false }
  },
  
  // Security
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    select: false // Don't include in queries by default
  },
  
  // Metadata
  metadata: {
    source: { 
      type: String, 
      enum: ['web', 'mobile', 'admin'], 
      default: 'web' 
    },
    referredBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User' 
    },
    tags: [{ type: String }]
  }
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.twoFactorSecret;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Indexes for performance
userSchema.index({ email: 1, isActive: 1 });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ 'address.city': 1, 'address.state': 1 });
userSchema.index({ 'driverInfo.isAvailable': 1, role: 1 });
userSchema.index({ 'farmerInfo.farmLocation': '2dsphere' });
userSchema.index({ createdAt: -1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`.trim();
});

// Virtual for role display name
userSchema.virtual('roleDisplayName').get(function() {
  const roleNames = {
    'super_admin': 'Super Administrator',
    'transport_manager': 'Transport Manager',
    'agriculture_manager': 'Agriculture Manager',
    'driver': 'Driver',
    'farmer': 'Farmer',
    'customer': 'Customer'
  };
  return roleNames[this.role] || this.role;
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only hash password if it's modified and exists
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware to set display name
userSchema.pre('save', function(next) {
  if (!this.displayName) {
    this.displayName = this.fullName;
  }
  next();
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) {
    return false; // No password set (Clerk user)
  }
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to check if user has permission
userSchema.methods.hasPermission = function(permission) {
  return this.permissions.includes(permission);
};

// Method to check if user has role
userSchema.methods.hasRole = function(roles) {
  if (typeof roles === 'string') {
    return this.role === roles;
  }
  return roles.includes(this.role);
};

// Method to get role-specific info
userSchema.methods.getRoleInfo = function() {
  switch (this.role) {
    case 'driver':
      return this.driverInfo;
    case 'farmer':
      return this.farmerInfo;
    case 'customer':
      return this.customerInfo;
    default:
      return null;
  }
};

// Static method to find by email or username
userSchema.statics.findByEmailOrUsername = function(identifier) {
  return this.findOne({
    $or: [
      { email: identifier.toLowerCase() },
      { username: identifier }
    ],
    isActive: true
  });
};

// Static method to find available drivers
userSchema.statics.findAvailableDrivers = function(location = null) {
  const query = {
    role: 'driver',
    isActive: true,
    'driverInfo.isAvailable': true
  };
  
  let findQuery = this.find(query);
  
  if (location && location.latitude && location.longitude) {
    // Find drivers within 50km radius
    findQuery = findQuery.where('driverInfo.currentLocation').near({
      center: [location.longitude, location.latitude],
      maxDistance: 50000 // 50km in meters
    });
  }
  
  return findQuery.select('firstName lastName phoneNumber driverInfo');
};

// Static method to find farmers by location
userSchema.statics.findFarmersByLocation = function(city, state) {
  return this.find({
    role: 'farmer',
    isActive: true,
    'address.city': new RegExp(city, 'i'),
    'address.state': new RegExp(state, 'i')
  }).select('firstName lastName farmerInfo address');
};

const User = mongoose.model('User', userSchema);

export default User;