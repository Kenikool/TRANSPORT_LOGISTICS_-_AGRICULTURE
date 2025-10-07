# Step-by-Step Implementation Guide

## 🚀 Getting Started - Week 1 Implementation

### Phase 1: Environment Setup & Configuration

#### 1. Update Environment Variables

Create/update your environment files:

**Server (.env)**
```env
# Database
MONGODB_URI=mongodb://localhost:27017/transport-agriculture-app
REDIS_URL=redis://localhost:6379

# Authentication
CLERK_SECRET_KEY=your_clerk_secret_key
JWT_SECRET=your_jwt_secret_key

# External APIs
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
OPENWEATHER_API_KEY=your_openweather_api_key
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token

# Payment Gateways
STRIPE_SECRET_KEY=your_stripe_secret_key
PAYSTACK_SECRET_KEY=your_paystack_secret_key

# File Storage
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Application
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

**Client (.env)**
```env
VITE_API_URL=http://localhost:5000/api
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
VITE_SOCKET_URL=http://localhost:5000
```

#### 2. Install Additional Dependencies

**Server Dependencies**
```bash
cd server
npm install google-maps-services-js node-geocoder twilio @googlemaps/google-maps-services-js openweather-api-node
```

**Client Dependencies**
```bash
cd client
npm install @googlemaps/js-api-loader react-google-maps-api @tanstack/react-table react-hook-form @hookform/resolvers zod
```

### Phase 2: Database Schema Implementation

#### 1. Create Model Files

**server/src/models/User.js**
```javascript
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  clerkId: {
    type: String,
    required: true,
    unique: true
  },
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
        coordinates: [Number]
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
  lastLogin: Date
}, {
  timestamps: true
});

// Indexes
userSchema.index({ clerkId: 1 });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ 'profile.email': 1 });
userSchema.index({ 'profile.address.coordinates': '2dsphere' });

export default mongoose.model('User', userSchema);
```

**server/src/models/Vehicle.js**
```javascript
import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema({
  vehicleNumber: {
    type: String,
    required: true,
    unique: true
  },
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
      weight: { type: Number, required: true },
      volume: { type: Number, required: true },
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
    type: mongoose.Schema.Types.ObjectId,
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
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Indexes
vehicleSchema.index({ vehicleNumber: 1 });
vehicleSchema.index({ status: 1, type: 1 });
vehicleSchema.index({ currentLocation: '2dsphere' });
vehicleSchema.index({ driver: 1 });

export default mongoose.model('Vehicle', vehicleSchema);
```

**server/src/models/Farm.js**
```javascript
import mongoose from 'mongoose';

const farmSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  description: String,
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number],
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String
    }
  },
  area: {
    total: { type: Number, required: true },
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
    area: Number,
    status: {
      type: String,
      enum: ['planned', 'planted', 'growing', 'ready', 'harvested'],
      default: 'planned'
    },
    expectedYield: Number,
    actualYield: Number,
    qualityGrade: {
      type: String,
      enum: ['A', 'B', 'C', 'D']
    }
  }],
  facilities: {
    storage: [{
      type: String,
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
      coverage: Number
    }
  },
  certifications: [{
    type: String,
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
    forecast: [mongoose.Schema.Types.Mixed]
  },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Indexes
farmSchema.index({ farmerId: 1, isActive: 1 });
farmSchema.index({ location: '2dsphere' });
farmSchema.index({ 'crops.status': 1 });

export default mongoose.model('Farm', farmSchema);
```

#### 3. Create Controllers

**server/src/controllers/transport/vehicleController.js**
```javascript
import Vehicle from '../../models/Vehicle.js';
import User from '../../models/User.js';

export const getVehicles = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, type } = req.query;
    const filter = {};
    
    if (status) filter.status = status;
    if (type) filter.type = type;
    
    const vehicles = await Vehicle.find(filter)
      .populate('driver', 'profile.firstName profile.lastName profile.phone')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });
    
    const total = await Vehicle.countDocuments(filter);
    
    res.json({
      success: true,
      data: vehicles,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching vehicles',
      error: error.message
    });
  }
};

export const createVehicle = async (req, res) => {
  try {
    const vehicle = new Vehicle(req.body);
    await vehicle.save();
    
    res.status(201).json({
      success: true,
      message: 'Vehicle created successfully',
      data: vehicle
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating vehicle',
      error: error.message
    });
  }
};

export const updateVehicleLocation = async (req, res) => {
  try {
    const { id } = req.params;
    const { coordinates, address } = req.body;
    
    const vehicle = await Vehicle.findByIdAndUpdate(
      id,
      {
        currentLocation: {
          type: 'Point',
          coordinates,
          address,
          lastUpdated: new Date()
        }
      },
      { new: true }
    );
    
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }
    
    // Emit real-time update
    req.io.emit('vehicle-location-update', {
      vehicleId: id,
      location: vehicle.currentLocation
    });
    
    res.json({
      success: true,
      message: 'Location updated successfully',
      data: vehicle.currentLocation
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating location',
      error: error.message
    });
  }
};

export const assignDriver = async (req, res) => {
  try {
    const { id } = req.params;
    const { driverId } = req.body;
    
    // Verify driver exists and has correct role
    const driver = await User.findOne({ _id: driverId, role: 'driver' });
    if (!driver) {
      return res.status(400).json({
        success: false,
        message: 'Invalid driver ID'
      });
    }
    
    const vehicle = await Vehicle.findByIdAndUpdate(
      id,
      { driver: driverId },
      { new: true }
    ).populate('driver', 'profile.firstName profile.lastName profile.phone');
    
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Driver assigned successfully',
      data: vehicle
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error assigning driver',
      error: error.message
    });
  }
};
```

#### 4. Create Routes

**server/src/routes/transport.js**
```javascript
import express from 'express';
import { requireAuth } from '@clerk/express';
import {
  getVehicles,
  createVehicle,
  updateVehicleLocation,
  assignDriver
} from '../controllers/transport/vehicleController.js';
import { checkPermission } from '../middleware/permissions.js';

const router = express.Router();

// Vehicle routes
router.get('/vehicles', requireAuth(), checkPermission('read:vehicles'), getVehicles);
router.post('/vehicles', requireAuth(), checkPermission('write:vehicles'), createVehicle);
router.put('/vehicles/:id/location', requireAuth(), updateVehicleLocation);
router.post('/vehicles/:id/assign-driver', requireAuth(), checkPermission('write:vehicles'), assignDriver);

export default router;
```

#### 5. Create Middleware

**server/src/middleware/permissions.js**
```javascript
import User from '../models/User.js';

const rolePermissions = {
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
};

export const checkPermission = (requiredPermission) => {
  return async (req, res, next) => {
    try {
      const { userId } = req.auth;
      
      const user = await User.findOne({ clerkId: userId });
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }
      
      const userPermissions = rolePermissions[user.role] || [];
      
      // Super admin has all permissions
      if (userPermissions.includes('*')) {
        req.user = user;
        return next();
      }
      
      // Check specific permission
      if (userPermissions.includes(requiredPermission)) {
        req.user = user;
        return next();
      }
      
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Permission check failed',
        error: error.message
      });
    }
  };
};
```

### Phase 3: Frontend Implementation

#### 1. Create Store Structure

**client/src/store/authStore.ts**
```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  clerkId: string;
  role: string;
  profile: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    avatar?: string;
  };
  permissions: string[];
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      logout: () => set({ user: null, isAuthenticated: false }),
      hasPermission: (permission) => {
        const { user } = get();
        if (!user) return false;
        if (user.permissions.includes('*')) return true;
        return user.permissions.includes(permission);
      }
    }),
    {
      name: 'auth-storage'
    }
  )
);
```

**client/src/store/vehicleStore.ts**
```typescript
import { create } from 'zustand';
import { vehicleApi } from '../services/api';

interface Vehicle {
  _id: string;
  vehicleNumber: string;
  type: string;
  status: string;
  driver?: {
    _id: string;
    profile: {
      firstName: string;
      lastName: string;
      phone: string;
    };
  };
  currentLocation?: {
    coordinates: [number, number];
    address: string;
    lastUpdated: string;
  };
}

interface VehicleState {
  vehicles: Vehicle[];
  loading: boolean;
  error: string | null;
  fetchVehicles: () => Promise<void>;
  createVehicle: (vehicleData: any) => Promise<void>;
  updateVehicleLocation: (id: string, location: any) => Promise<void>;
}

export const useVehicleStore = create<VehicleState>((set, get) => ({
  vehicles: [],
  loading: false,
  error: null,
  
  fetchVehicles: async () => {
    set({ loading: true, error: null });
    try {
      const response = await vehicleApi.getVehicles();
      set({ vehicles: response.data.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },
  
  createVehicle: async (vehicleData) => {
    set({ loading: true, error: null });
    try {
      const response = await vehicleApi.createVehicle(vehicleData);
      const newVehicle = response.data.data;
      set(state => ({
        vehicles: [...state.vehicles, newVehicle],
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },
  
  updateVehicleLocation: async (id, location) => {
    try {
      await vehicleApi.updateLocation(id, location);
      set(state => ({
        vehicles: state.vehicles.map(vehicle =>
          vehicle._id === id
            ? { ...vehicle, currentLocation: location }
            : vehicle
        )
      }));
    } catch (error: any) {
      set({ error: error.message });
    }
  }
}));
```

#### 2. Create API Services

**client/src/services/api.ts**
```typescript
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('clerk-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('clerk-token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const vehicleApi = {
  getVehicles: (params?: any) => api.get('/transport/vehicles', { params }),
  createVehicle: (data: any) => api.post('/transport/vehicles', data),
  updateVehicle: (id: string, data: any) => api.put(`/transport/vehicles/${id}`, data),
  deleteVehicle: (id: string) => api.delete(`/transport/vehicles/${id}`),
  updateLocation: (id: string, location: any) => api.put(`/transport/vehicles/${id}/location`, location),
  assignDriver: (id: string, driverId: string) => api.post(`/transport/vehicles/${id}/assign-driver`, { driverId })
};

export const farmApi = {
  getFarms: (params?: any) => api.get('/agriculture/farms', { params }),
  createFarm: (data: any) => api.post('/agriculture/farms', data),
  updateFarm: (id: string, data: any) => api.put(`/agriculture/farms/${id}`, data),
  deleteFarm: (id: string) => api.delete(`/agriculture/farms/${id}`)
};

export const productApi = {
  getProducts: (params?: any) => api.get('/agriculture/products', { params }),
  createProduct: (data: any) => api.post('/agriculture/products', data),
  updateProduct: (id: string, data: any) => api.put(`/agriculture/products/${id}`, data),
  deleteProduct: (id: string) => api.delete(`/agriculture/products/${id}`)
};

export const orderApi = {
  getOrders: (params?: any) => api.get('/orders', { params }),
  createOrder: (data: any) => api.post('/orders', data),
  updateOrder: (id: string, data: any) => api.put(`/orders/${id}`, data),
  getOrderTracking: (id: string) => api.get(`/orders/${id}/tracking`)
};

export default api;
```

#### 3. Create Dashboard Components

**client/src/components/dashboard/VehicleManagement.tsx**
```tsx
import React, { useEffect, useState } from 'react';
import { useVehicleStore } from '../../store/vehicleStore';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Plus, MapPin, Settings } from 'lucide-react';

const VehicleManagement: React.FC = () => {
  const { vehicles, loading, error, fetchVehicles } = useVehicleStore();
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'in_transit': return 'bg-blue-500';
      case 'maintenance': return 'bg-yellow-500';
      case 'offline': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading vehicles...</div>;
  }

  if (error) {
    return <div className="text-red-500 text-center">Error: {error}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Vehicle Management</h1>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Vehicle
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vehicles.map((vehicle) => (
          <Card key={vehicle._id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg">{vehicle.vehicleNumber}</CardTitle>
                <Badge className={getStatusColor(vehicle.status)}>
                  {vehicle.status}
                </Badge>
              </div>
              <p className="text-sm text-gray-600 capitalize">{vehicle.type}</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {vehicle.driver && (
                  <div className="flex items-center text-sm">
                    <span className="font-medium">Driver:</span>
                    <span className="ml-2">
                      {vehicle.driver.profile.firstName} {vehicle.driver.profile.lastName}
                    </span>
                  </div>
                )}
                
                {vehicle.currentLocation && (
                  <div className="flex items-center text-sm">
                    <MapPin className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="truncate">{vehicle.currentLocation.address}</span>
                  </div>
                )}
                
                <div className="flex space-x-2 pt-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <MapPin className="w-4 h-4 mr-1" />
                    Track
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1">
                    <Settings className="w-4 h-4 mr-1" />
                    Manage
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {vehicles.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">No vehicles found</p>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Your First Vehicle
          </Button>
        </div>
      )}
    </div>
  );
};

export default VehicleManagement;
```

### Phase 4: Real-time Features Setup

#### 1. Socket.io Server Setup

**server/src/services/socketService.js**
```javascript
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL,
      methods: ["GET", "POST"]
    }
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findOne({ clerkId: decoded.sub });
      
      if (!user) {
        return next(new Error('Authentication error'));
      }
      
      socket.userId = user._id.toString();
      socket.userRole = user.role;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User ${socket.userId} connected`);
    
    // Join role-based rooms
    socket.join(socket.userRole);
    socket.join(`user_${socket.userId}`);

    // Vehicle location updates
    socket.on('vehicle-location-update', (data) => {
      // Broadcast to transport managers and customers tracking this vehicle
      socket.broadcast.emit('vehicle-location-update', data);
    });

    // Order status updates
    socket.on('order-status-update', (data) => {
      // Notify relevant parties
      io.to(`user_${data.customerId}`).emit('order-status-update', data);
      io.to(`user_${data.farmerId}`).emit('order-status-update', data);
      if (data.driverId) {
        io.to(`user_${data.driverId}`).emit('order-status-update', data);
      }
    });

    // Driver assignment notifications
    socket.on('driver-assignment', (data) => {
      io.to(`user_${data.driverId}`).emit('driver-assignment', data);
    });

    socket.on('disconnect', () => {
      console.log(`User ${socket.userId} disconnected`);
    });
  });

  return io;
};
```

#### 2. Client Socket Setup

**client/src/services/socket.ts**
```typescript
import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;

  connect(token: string) {
    this.socket = io(import.meta.env.VITE_SOCKET_URL, {
      auth: { token }
    });

    this.socket.on('connect', () => {
      console.log('Connected to server');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  on(event: string, callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  emit(event: string, data: any) {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  off(event: string) {
    if (this.socket) {
      this.socket.off(event);
    }
  }
}

export const socketService = new SocketService();
```

## 🎯 Next Steps for Week 1

1. **Set up the environment variables** as shown above
2. **Install the additional dependencies** for both client and server
3. **Implement the database models** starting with User, Vehicle, and Farm
4. **Create the basic controllers** for vehicle management
5. **Set up the permission middleware** for role-based access
6. **Create the frontend stores** for state management
7. **Implement the vehicle management dashboard** as your first feature
8. **Set up Socket.io** for real-time features

This implementation guide provides a solid foundation to start building your Transport & Logistics + Agriculture platform. Focus on getting the basic vehicle management system working first, then gradually add more features following the roadmap.

Would you like me to help you implement any specific part of this guide or create additional components?