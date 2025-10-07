# Technical Architecture & Implementation Plan

## 🏗️ System Architecture Overview

```mermaid
graph TB
    subgraph "Client Layer"
        WEB[Web App - React]
        PWA[Progressive Web App]
        MOBILE[Mobile App - React Native]
    end
    
    subgraph "API Gateway"
        GATEWAY[Express.js API Gateway]
        AUTH[Authentication Service]
        RATE[Rate Limiting]
    end
    
    subgraph "Core Services"
        TRANSPORT[Transport Service]
        AGRICULTURE[Agriculture Service]
        USER[User Management]
        ORDER[Order Management]
        PAYMENT[Payment Service]
        NOTIFICATION[Notification Service]
    end
    
    subgraph "External APIs"
        MAPS[Google Maps API]
        WEATHER[Weather API]
        SMS[Twilio SMS]
        PAYMENT_GW[Payment Gateways]
    end
    
    subgraph "Data Layer"
        MONGODB[(MongoDB)]
        REDIS[(Redis Cache)]
        CLOUDINARY[File Storage]
    end
    
    subgraph "Real-time Layer"
        SOCKETIO[Socket.io Server]
        GPS[GPS Tracking]
    end
    
    WEB --> GATEWAY
    PWA --> GATEWAY
    MOBILE --> GATEWAY
    
    GATEWAY --> AUTH
    GATEWAY --> RATE
    GATEWAY --> TRANSPORT
    GATEWAY --> AGRICULTURE
    GATEWAY --> USER
    GATEWAY --> ORDER
    GATEWAY --> PAYMENT
    GATEWAY --> NOTIFICATION
    
    TRANSPORT --> MAPS
    AGRICULTURE --> WEATHER
    NOTIFICATION --> SMS
    PAYMENT --> PAYMENT_GW
    
    TRANSPORT --> MONGODB
    AGRICULTURE --> MONGODB
    USER --> MONGODB
    ORDER --> MONGODB
    
    TRANSPORT --> REDIS
    AGRICULTURE --> REDIS
    
    TRANSPORT --> CLOUDINARY
    AGRICULTURE --> CLOUDINARY
    
    GATEWAY --> SOCKETIO
    SOCKETIO --> GPS
```

## 🔄 Data Flow Architecture

```mermaid
sequenceDiagram
    participant F as Farmer
    participant C as Customer
    participant D as Driver
    participant S as System
    participant DB as Database
    participant EXT as External APIs
    
    F->>S: Register Farm & Products
    S->>DB: Store Farm Data
    
    C->>S: Browse Products
    S->>DB: Query Products
    DB->>S: Return Products
    S->>C: Display Products
    
    C->>S: Place Order
    S->>DB: Create Order
    S->>EXT: Calculate Route
    EXT->>S: Return Route Data
    S->>DB: Assign Vehicle/Driver
    S->>D: Notify Assignment
    
    D->>S: Accept Assignment
    S->>C: Order Confirmed
    S->>F: Pickup Scheduled
    
    D->>S: Start Journey (GPS)
    S->>DB: Update Location
    S->>C: Real-time Updates
    
    D->>S: Delivery Complete
    S->>DB: Update Order Status
    S->>C: Delivery Confirmation
    S->>F: Payment Processing
```

## 🗄️ Database Design

### MongoDB Collections Schema

```javascript
// Enhanced User Schema
const UserSchema = {
  _id: ObjectId,
  clerkId: String,
  role: {
    type: String,
    enum: ['super_admin', 'transport_manager', 'agriculture_manager', 'driver', 'farmer', 'customer'],
    required: true
  },
  profile: {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    avatar: String,
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
      coordinates: {
        type: { type: String, default: 'Point' },
        coordinates: [Number] // [longitude, latitude]
      }
    }
  },
  permissions: [String],
  preferences: {
    language: { type: String, default: 'en' },
    timezone: String,
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true }
    }
  },
  verification: {
    email: { type: Boolean, default: false },
    phone: { type: Boolean, default: false },
    identity: { type: Boolean, default: false }
  },
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}

// Vehicle Schema
const VehicleSchema = {
  _id: ObjectId,
  vehicleNumber: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: ['truck', 'van', 'pickup', 'trailer', 'refrigerated_truck'],
    required: true
  },
  specifications: {
    make: String,
    model: String,
    year: Number,
    capacity: {
      weight: { type: Number, required: true }, // in kg
      volume: { type: Number, required: true }, // in cubic meters
      pallets: Number
    },
    dimensions: {
      length: Number,
      width: Number,
      height: Number
    },
    fuelType: {
      type: String,
      enum: ['petrol', 'diesel', 'electric', 'hybrid']
    }
  },
  driver: {
    type: ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['available', 'in_transit', 'maintenance', 'offline'],
    default: 'available'
  },
  currentLocation: {
    type: { type: String, default: 'Point' },
    coordinates: [Number],
    address: String,
    lastUpdated: { type: Date, default: Date.now }
  },
  maintenance: {
    lastService: Date,
    nextService: Date,
    mileage: { type: Number, default: 0 },
    serviceHistory: [{
      date: Date,
      type: String,
      description: String,
      cost: Number,
      serviceProvider: String
    }]
  },
  documents: {
    registration: {
      number: String,
      expiryDate: Date,
      documentUrl: String
    },
    insurance: {
      provider: String,
      policyNumber: String,
      expiryDate: Date,
      documentUrl: String
    },
    permit: {
      number: String,
      expiryDate: Date,
      documentUrl: String
    }
  },
  features: {
    gps: { type: Boolean, default: true },
    refrigeration: { type: Boolean, default: false },
    liftGate: { type: Boolean, default: false },
    securitySystem: { type: Boolean, default: false }
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}

// Farm Schema
const FarmSchema = {
  _id: ObjectId,
  farmerId: { type: ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  description: String,
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number], // [longitude, latitude]
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String
    }
  },
  area: {
    total: { type: Number, required: true }, // in hectares
    cultivated: Number,
    fallow: Number
  },
  soilType: {
    type: String,
    enum: ['clay', 'sandy', 'loamy', 'silty', 'peaty', 'chalky']
  },
  crops: [{
    type: String,
    variety: String,
    plantingDate: Date,
    expectedHarvest: Date,
    actualHarvest: Date,
    area: Number, // in hectares
    status: {
      type: String,
      enum: ['planned', 'planted', 'growing', 'ready', 'harvested'],
      default: 'planned'
    },
    expectedYield: Number, // in kg
    actualYield: Number,
    qualityGrade: {
      type: String,
      enum: ['A', 'B', 'C', 'D']
    }
  }],
  facilities: {
    storage: [{
      type: String, // warehouse, silo, cold_storage
      capacity: Number,
      location: String
    }],
    equipment: [{
      name: String,
      type: String,
      condition: String,
      lastMaintenance: Date
    }],
    irrigation: {
      type: String,
      enum: ['drip', 'sprinkler', 'flood', 'manual'],
      coverage: Number // percentage
    }
  },
  certifications: [{
    type: String, // organic, fair_trade, etc.
    issuedBy: String,
    issuedDate: Date,
    expiryDate: Date,
    certificateUrl: String
  }],
  weatherData: {
    lastUpdated: Date,
    temperature: Number,
    humidity: Number,
    rainfall: Number,
    forecast: [Object]
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}

// Product Schema
const ProductSchema = {
  _id: ObjectId,
  farmerId: { type: ObjectId, ref: 'User', required: true },
  farmId: { type: ObjectId, ref: 'Farm', required: true },
  name: { type: String, required: true },
  category: {
    type: String,
    enum: ['fruits', 'vegetables', 'grains', 'dairy', 'meat', 'herbs', 'nuts'],
    required: true
  },
  subcategory: String,
  variety: String,
  description: String,
  images: [String],
  specifications: {
    grade: {
      type: String,
      enum: ['Premium', 'Grade A', 'Grade B', 'Grade C']
    },
    size: String,
    color: String,
    packaging: {
      type: String,
      unit: String, // kg, pieces, boxes
      minimumOrder: Number
    },
    shelfLife: Number, // in days
    storageRequirements: {
      temperature: { min: Number, max: Number },
      humidity: { min: Number, max: Number },
      specialRequirements: [String]
    }
  },
  pricing: {
    basePrice: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    unit: { type: String, required: true }, // per kg, per piece, per box
    minimumOrder: { type: Number, default: 1 },
    bulkDiscounts: [{
      quantity: Number,
      discountPercentage: Number
    }],
    seasonalPricing: [{
      season: String,
      priceMultiplier: Number
    }]
  },
  availability: {
    quantity: { type: Number, required: true },
    harvestDate: Date,
    availableFrom: Date,
    availableUntil: Date,
    location: {
      farmLocation: Boolean,
      customLocation: {
        address: String,
        coordinates: [Number]
      }
    }
  },
  quality: {
    certifications: [String],
    testReports: [String],
    qualityScore: { type: Number, min: 1, max: 5 },
    reviews: [{
      customerId: ObjectId,
      rating: Number,
      comment: String,
      date: Date
    }]
  },
  transportation: {
    requiresRefrigeration: { type: Boolean, default: false },
    fragile: { type: Boolean, default: false },
    hazardous: { type: Boolean, default: false },
    specialHandling: String
  },
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  views: { type: Number, default: 0 },
  orders: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}

// Order Schema
const OrderSchema = {
  _id: ObjectId,
  orderNumber: { type: String, unique: true, required: true },
  customer: { type: ObjectId, ref: 'User', required: true },
  farmer: { type: ObjectId, ref: 'User', required: true },
  products: [{
    productId: { type: ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true },
    unit: String,
    pricePerUnit: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    specifications: Object,
    qualityRequirements: String
  }],
  pricing: {
    subtotal: { type: Number, required: true },
    transportationCost: Number,
    taxes: Number,
    discounts: Number,
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'USD' }
  },
  status: {
    type: String,
    enum: [
      'pending', 'confirmed', 'farmer_accepted', 'preparing',
      'ready_for_pickup', 'in_transit', 'delivered', 
      'completed', 'cancelled', 'refunded'
    ],
    default: 'pending'
  },
  timeline: [{
    status: String,
    timestamp: Date,
    notes: String,
    updatedBy: ObjectId
  }],
  pickup: {
    location: {
      address: String,
      coordinates: [Number],
      contactPerson: String,
      contactPhone: String
    },
    scheduledDate: Date,
    scheduledTime: String,
    actualDate: Date,
    instructions: String,
    proof: {
      photos: [String],
      signature: String,
      notes: String
    }
  },
  delivery: {
    location: {
      address: String,
      coordinates: [Number],
      contactPerson: String,
      contactPhone: String
    },
    scheduledDate: Date,
    scheduledTime: String,
    actualDate: Date,
    instructions: String,
    proof: {
      photos: [String],
      signature: String,
      notes: String,
      condition: String
    }
  },
  transport: {
    vehicleId: { type: ObjectId, ref: 'Vehicle' },
    driverId: { type: ObjectId, ref: 'User' },
    assignedDate: Date,
    route: {
      distance: Number, // in km
      estimatedDuration: Number, // in minutes
      actualDuration: Number,
      waypoints: [Object],
      optimizedRoute: Object
    },
    tracking: [{
      timestamp: Date,
      location: {
        type: { type: String, default: 'Point' },
        coordinates: [Number]
      },
      speed: Number,
      status: String
    }],
    requirements: {
      refrigeration: Boolean,
      specialHandling: String,
      timeWindow: {
        pickup: { start: Date, end: Date },
        delivery: { start: Date, end: Date }
      }
    }
  },
  payment: {
    method: {
      type: String,
      enum: ['credit_card', 'debit_card', 'bank_transfer', 'cash', 'mobile_money']
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    transactionId: String,
    paymentGateway: String,
    paidAmount: Number,
    paidDate: Date,
    refundAmount: Number,
    refundDate: Date
  },
  communication: [{
    from: ObjectId,
    to: ObjectId,
    message: String,
    timestamp: Date,
    type: { type: String, enum: ['message', 'notification', 'alert'] }
  }],
  feedback: {
    customerRating: { type: Number, min: 1, max: 5 },
    customerReview: String,
    farmerRating: { type: Number, min: 1, max: 5 },
    farmerReview: String,
    driverRating: { type: Number, min: 1, max: 5 },
    driverReview: String
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}
```

## 🔧 API Endpoints Structure

### Authentication & User Management
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/profile
PUT    /api/auth/profile
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
POST   /api/auth/verify-email
POST   /api/auth/verify-phone
```

### Transport Management
```
GET    /api/transport/vehicles
POST   /api/transport/vehicles
GET    /api/transport/vehicles/:id
PUT    /api/transport/vehicles/:id
DELETE /api/transport/vehicles/:id
POST   /api/transport/vehicles/:id/assign-driver
GET    /api/transport/vehicles/:id/location
PUT    /api/transport/vehicles/:id/location
GET    /api/transport/vehicles/:id/maintenance
POST   /api/transport/vehicles/:id/maintenance

GET    /api/transport/routes/optimize
POST   /api/transport/routes/calculate
GET    /api/transport/routes/:id/track
PUT    /api/transport/routes/:id/update-location

GET    /api/transport/drivers
GET    /api/transport/drivers/:id/assignments
GET    /api/transport/drivers/:id/performance
```

### Agriculture Management
```
GET    /api/agriculture/farms
POST   /api/agriculture/farms
GET    /api/agriculture/farms/:id
PUT    /api/agriculture/farms/:id
DELETE /api/agriculture/farms/:id
GET    /api/agriculture/farms/:id/crops
POST   /api/agriculture/farms/:id/crops
PUT    /api/agriculture/farms/:id/crops/:cropId

GET    /api/agriculture/products
POST   /api/agriculture/products
GET    /api/agriculture/products/:id
PUT    /api/agriculture/products/:id
DELETE /api/agriculture/products/:id
GET    /api/agriculture/products/search
GET    /api/agriculture/products/categories

GET    /api/agriculture/weather/:farmId
GET    /api/agriculture/market-prices
GET    /api/agriculture/market-prices/:category
```

### Order Management
```
GET    /api/orders
POST   /api/orders
GET    /api/orders/:id
PUT    /api/orders/:id
DELETE /api/orders/:id
POST   /api/orders/:id/confirm
POST   /api/orders/:id/assign-transport
PUT    /api/orders/:id/status
GET    /api/orders/:id/tracking
POST   /api/orders/:id/feedback

GET    /api/orders/customer/:customerId
GET    /api/orders/farmer/:farmerId
GET    /api/orders/driver/:driverId
```

### Analytics & Reporting
```
GET    /api/analytics/dashboard
GET    /api/analytics/transport/performance
GET    /api/analytics/agriculture/yield
GET    /api/analytics/orders/trends
GET    /api/analytics/revenue
GET    /api/analytics/users/activity
POST   /api/analytics/reports/generate
GET    /api/analytics/reports/:id
```

### Real-time Features (Socket.io)
```
// Location tracking
socket.emit('location-update', { vehicleId, coordinates })
socket.on('location-update', (data) => {})

// Order status updates
socket.emit('order-status-change', { orderId, status })
socket.on('order-status-change', (data) => {})

// Notifications
socket.emit('notification', { userId, message, type })
socket.on('notification', (data) => {})

// Driver assignments
socket.emit('driver-assignment', { driverId, orderId })
socket.on('driver-assignment', (data) => {})
```

## 🛡️ Security Implementation

### Authentication & Authorization
```javascript
// JWT Token Structure
{
  "sub": "user_id",
  "role": "farmer",
  "permissions": ["read:products", "write:products"],
  "iat": 1234567890,
  "exp": 1234567890
}

// Role-based Access Control
const permissions = {
  super_admin: ['*'],
  transport_manager: [
    'read:vehicles', 'write:vehicles',
    'read:drivers', 'write:drivers',
    'read:routes', 'write:routes',
    'read:orders', 'write:orders'
  ],
  agriculture_manager: [
    'read:farms', 'write:farms',
    'read:products', 'write:products',
    'read:crops', 'write:crops'
  ],
  driver: [
    'read:assignments',
    'write:location',
    'read:routes',
    'write:delivery-status'
  ],
  farmer: [
    'read:own-farm', 'write:own-farm',
    'read:own-products', 'write:own-products',
    'read:orders'
  ],
  customer: [
    'read:products',
    'write:orders',
    'read:own-orders'
  ]
}
```

### Data Validation & Sanitization
```javascript
// Input validation using express-validator
const validateOrder = [
  body('products').isArray().withMessage('Products must be an array'),
  body('products.*.productId').isMongoId().withMessage('Invalid product ID'),
  body('products.*.quantity').isNumeric().withMessage('Quantity must be numeric'),
  body('delivery.location.coordinates').isArray().withMessage('Coordinates must be an array'),
  body('delivery.scheduledDate').isISO8601().withMessage('Invalid date format')
]

// Data sanitization
const sanitizeInput = (req, res, next) => {
  // Remove HTML tags
  // Escape special characters
  // Validate data types
  next()
}
```

## 📊 Performance Optimization

### Database Optimization
```javascript
// MongoDB Indexes
db.users.createIndex({ "clerkId": 1 }, { unique: true })
db.users.createIndex({ "role": 1, "isActive": 1 })
db.vehicles.createIndex({ "currentLocation": "2dsphere" })
db.vehicles.createIndex({ "status": 1, "type": 1 })
db.farms.createIndex({ "location": "2dsphere" })
db.farms.createIndex({ "farmerId": 1, "isActive": 1 })
db.products.createIndex({ "category": 1, "isActive": 1 })
db.products.createIndex({ "farmerId": 1, "availability.quantity": 1 })
db.orders.createIndex({ "status": 1, "createdAt": -1 })
db.orders.createIndex({ "customer": 1, "createdAt": -1 })
db.orders.createIndex({ "farmer": 1, "status": 1 })

// Compound indexes for complex queries
db.products.createIndex({ 
  "category": 1, 
  "availability.quantity": 1, 
  "isActive": 1 
})
```

### Caching Strategy
```javascript
// Redis caching implementation
const cacheKeys = {
  USER_PROFILE: (userId) => `user:${userId}:profile`,
  PRODUCT_LIST: (category, page) => `products:${category}:page:${page}`,
  VEHICLE_LOCATION: (vehicleId) => `vehicle:${vehicleId}:location`,
  MARKET_PRICES: (category) => `market:${category}:prices`,
  WEATHER_DATA: (farmId) => `weather:${farmId}:data`
}

// Cache TTL settings
const cacheTTL = {
  USER_PROFILE: 3600, // 1 hour
  PRODUCT_LIST: 1800, // 30 minutes
  VEHICLE_LOCATION: 60, // 1 minute
  MARKET_PRICES: 7200, // 2 hours
  WEATHER_DATA: 1800 // 30 minutes
}
```

This technical architecture provides a solid foundation for building a scalable, secure, and performant Transport & Logistics + Agriculture platform. The modular design ensures easy maintenance and future enhancements.