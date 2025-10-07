import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema({
  // Basic Vehicle Information
  vehicleNumber: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    index: true
  },
  make: {
    type: String,
    required: true,
    trim: true
  },
  model: {
    type: String,
    required: true,
    trim: true
  },
  year: {
    type: Number,
    required: true,
    min: 1990,
    max: new Date().getFullYear() + 1
  },
  color: {
    type: String,
    trim: true
  },
  
  // Vehicle Type and Capacity
  type: {
    type: String,
    required: true,
    enum: [
      'motorcycle',     // For small deliveries
      'van',           // Medium deliveries
      'truck',         // Large deliveries
      'pickup',        // Versatile deliveries
      'refrigerated'   // Cold chain deliveries
    ],
    index: true
  },
  capacity: {
    weight: {
      type: Number,
      required: true,
      min: 0 // in kg
    },
    volume: {
      type: Number,
      required: true,
      min: 0 // in cubic meters
    },
    passengers: {
      type: Number,
      default: 2,
      min: 1
    }
  },
  
  // Vehicle Status
  status: {
    type: String,
    enum: [
      'available',     // Ready for assignment
      'assigned',      // Assigned to driver
      'in_transit',    // Currently on delivery
      'maintenance',   // Under maintenance
      'out_of_service' // Not operational
    ],
    default: 'available',
    index: true
  },
  
  // Assignment Information
  assignedDriver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  assignedDate: {
    type: Date,
    default: null
  },
  
  // Current Location and Tracking
  currentLocation: {
    latitude: {
      type: Number,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      min: -180,
      max: 180
    },
    address: {
      type: String,
      trim: true
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  
  // Vehicle Specifications
  specifications: {
    fuelType: {
      type: String,
      enum: ['petrol', 'diesel', 'electric', 'hybrid'],
      default: 'petrol'
    },
    transmission: {
      type: String,
      enum: ['manual', 'automatic'],
      default: 'manual'
    },
    engineCapacity: {
      type: Number, // in CC
      min: 0
    },
    hasGPS: {
      type: Boolean,
      default: true
    },
    hasRefrigeration: {
      type: Boolean,
      default: false
    },
    hasLiftGate: {
      type: Boolean,
      default: false
    }
  },
  
  // Documentation
  documents: {
    registration: {
      number: { type: String, trim: true },
      expiryDate: { type: Date },
      documentUrl: { type: String }
    },
    insurance: {
      provider: { type: String, trim: true },
      policyNumber: { type: String, trim: true },
      expiryDate: { type: Date },
      documentUrl: { type: String }
    },
    roadWorthiness: {
      certificateNumber: { type: String, trim: true },
      expiryDate: { type: Date },
      documentUrl: { type: String }
    },
    permits: [{
      type: { type: String, trim: true },
      number: { type: String, trim: true },
      expiryDate: { type: Date },
      documentUrl: { type: String }
    }]
  },
  
  // Maintenance Information
  maintenance: {
    lastService: {
      date: { type: Date },
      mileage: { type: Number },
      type: { type: String, trim: true },
      cost: { type: Number },
      notes: { type: String, trim: true }
    },
    nextService: {
      dueDate: { type: Date },
      dueMileage: { type: Number }
    },
    maintenanceHistory: [{
      date: { type: Date, required: true },
      type: { 
        type: String, 
        enum: ['routine', 'repair', 'inspection', 'emergency'],
        required: true 
      },
      description: { type: String, required: true },
      cost: { type: Number, default: 0 },
      mileage: { type: Number },
      performedBy: { type: String, trim: true },
      notes: { type: String, trim: true }
    }]
  },
  
  // Performance Metrics
  metrics: {
    totalMileage: {
      type: Number,
      default: 0,
      min: 0
    },
    totalDeliveries: {
      type: Number,
      default: 0,
      min: 0
    },
    totalRevenue: {
      type: Number,
      default: 0,
      min: 0
    },
    fuelConsumption: {
      average: { type: Number, default: 0 }, // km per liter
      lastCalculated: { type: Date }
    },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 }
    }
  },
  
  // Operational Information
  operational: {
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    purchaseDate: {
      type: Date
    },
    purchasePrice: {
      type: Number,
      min: 0
    },
    currentValue: {
      type: Number,
      min: 0
    },
    operatingCostPerKm: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  
  // Images and Media
  images: [{
    url: { type: String, required: true },
    type: { 
      type: String, 
      enum: ['exterior', 'interior', 'document', 'damage'],
      default: 'exterior'
    },
    description: { type: String, trim: true },
    uploadedAt: { type: Date, default: Date.now }
  }],
  
  // Notes and Comments
  notes: {
    type: String,
    maxlength: 1000
  },
  
  // Metadata
  metadata: {
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    tags: [{ type: String, trim: true }],
    customFields: {
      type: Map,
      of: mongoose.Schema.Types.Mixed
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
vehicleSchema.index({ vehicleNumber: 1, 'operational.isActive': 1 });
vehicleSchema.index({ type: 1, status: 1 });
vehicleSchema.index({ assignedDriver: 1, status: 1 });
vehicleSchema.index({ 'currentLocation': '2dsphere' });
vehicleSchema.index({ 'documents.registration.expiryDate': 1 });
vehicleSchema.index({ 'documents.insurance.expiryDate': 1 });
vehicleSchema.index({ 'maintenance.nextService.dueDate': 1 });

// Virtual for vehicle display name
vehicleSchema.virtual('displayName').get(function() {
  return `${this.make} ${this.model} (${this.vehicleNumber})`;
});

// Virtual for capacity display
vehicleSchema.virtual('capacityDisplay').get(function() {
  return `${this.capacity.weight}kg / ${this.capacity.volume}m³`;
});

// Virtual for document status
vehicleSchema.virtual('documentStatus').get(function() {
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000));
  
  const status = {
    registration: 'valid',
    insurance: 'valid',
    roadWorthiness: 'valid'
  };
  
  // Check registration
  if (this.documents.registration.expiryDate) {
    if (this.documents.registration.expiryDate < now) {
      status.registration = 'expired';
    } else if (this.documents.registration.expiryDate < thirtyDaysFromNow) {
      status.registration = 'expiring_soon';
    }
  } else {
    status.registration = 'missing';
  }
  
  // Check insurance
  if (this.documents.insurance.expiryDate) {
    if (this.documents.insurance.expiryDate < now) {
      status.insurance = 'expired';
    } else if (this.documents.insurance.expiryDate < thirtyDaysFromNow) {
      status.insurance = 'expiring_soon';
    }
  } else {
    status.insurance = 'missing';
  }
  
  // Check road worthiness
  if (this.documents.roadWorthiness.expiryDate) {
    if (this.documents.roadWorthiness.expiryDate < now) {
      status.roadWorthiness = 'expired';
    } else if (this.documents.roadWorthiness.expiryDate < thirtyDaysFromNow) {
      status.roadWorthiness = 'expiring_soon';
    }
  } else {
    status.roadWorthiness = 'missing';
  }
  
  return status;
});

// Virtual for maintenance status
vehicleSchema.virtual('maintenanceStatus').get(function() {
  if (!this.maintenance.nextService.dueDate) {
    return 'no_schedule';
  }
  
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));
  
  if (this.maintenance.nextService.dueDate < now) {
    return 'overdue';
  } else if (this.maintenance.nextService.dueDate < sevenDaysFromNow) {
    return 'due_soon';
  } else {
    return 'scheduled';
  }
});

// Method to check if vehicle is available for assignment
vehicleSchema.methods.isAvailableForAssignment = function() {
  return this.status === 'available' && 
         this.operational.isActive && 
         !this.assignedDriver;
};

// Method to assign driver
vehicleSchema.methods.assignToDriver = function(driverId) {
  this.assignedDriver = driverId;
  this.assignedDate = new Date();
  this.status = 'assigned';
  return this.save();
};

// Method to unassign driver
vehicleSchema.methods.unassignDriver = function() {
  this.assignedDriver = null;
  this.assignedDate = null;
  this.status = 'available';
  return this.save();
};

// Method to update location
vehicleSchema.methods.updateLocation = function(latitude, longitude, address = null) {
  this.currentLocation = {
    latitude,
    longitude,
    address,
    lastUpdated: new Date()
  };
  return this.save();
};

// Method to add maintenance record
vehicleSchema.methods.addMaintenanceRecord = function(maintenanceData) {
  this.maintenance.maintenanceHistory.push({
    ...maintenanceData,
    date: maintenanceData.date || new Date()
  });
  
  // Update last service if it's a service record
  if (maintenanceData.type === 'routine') {
    this.maintenance.lastService = {
      date: maintenanceData.date || new Date(),
      mileage: maintenanceData.mileage || this.metrics.totalMileage,
      type: maintenanceData.description,
      cost: maintenanceData.cost || 0,
      notes: maintenanceData.notes
    };
  }
  
  return this.save();
};

// Static method to find available vehicles by type
vehicleSchema.statics.findAvailableByType = function(vehicleType, location = null) {
  const query = {
    type: vehicleType,
    status: 'available',
    'operational.isActive': true,
    assignedDriver: null
  };
  
  let findQuery = this.find(query);
  
  if (location && location.latitude && location.longitude) {
    // Find vehicles within 100km radius
    findQuery = findQuery.where('currentLocation').near({
      center: [location.longitude, location.latitude],
      maxDistance: 100000 // 100km in meters
    });
  }
  
  return findQuery.populate('assignedDriver', 'firstName lastName phoneNumber');
};

// Static method to find vehicles needing maintenance
vehicleSchema.statics.findNeedingMaintenance = function() {
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));
  
  return this.find({
    'operational.isActive': true,
    $or: [
      { 'maintenance.nextService.dueDate': { $lt: sevenDaysFromNow } },
      { 'maintenance.nextService.dueDate': { $exists: false } }
    ]
  }).populate('assignedDriver', 'firstName lastName phoneNumber');
};

// Static method to find vehicles with expiring documents
vehicleSchema.statics.findWithExpiringDocuments = function() {
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000));
  
  return this.find({
    'operational.isActive': true,
    $or: [
      { 'documents.registration.expiryDate': { $lt: thirtyDaysFromNow } },
      { 'documents.insurance.expiryDate': { $lt: thirtyDaysFromNow } },
      { 'documents.roadWorthiness.expiryDate': { $lt: thirtyDaysFromNow } }
    ]
  });
};

const Vehicle = mongoose.model('Vehicle', vehicleSchema);

export default Vehicle;