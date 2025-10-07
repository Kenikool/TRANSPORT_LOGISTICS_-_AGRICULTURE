# In-House Delivery Implementation Guide

## 🚚 Core Implementation for In-House Delivery System

### 1. Enhanced Database Models

#### Route Management Schema
```javascript
// server/src/models/Route.js
import mongoose from 'mongoose';

const routeSchema = new mongoose.Schema({
  routeId: {
    type: String,
    unique: true,
    required: true
  },
  type: {
    type: String,
    enum: ['pickup', 'delivery', 'mixed'],
    required: true
  },
  driverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['planned', 'in_progress', 'completed', 'cancelled'],
    default: 'planned'
  },
  
  stops: [{
    stopNumber: Number,
    type: {
      type: String,
      enum: ['pickup', 'delivery', 'warehouse']
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    },
    location: {
      type: { type: String, default: 'Point' },
      coordinates: [Number],
      address: String,
      contactPerson: String,
      contactPhone: String
    },
    scheduledTime: Date,
    actualArrivalTime: Date,
    actualDepartureTime: Date,
    status: {
      type: String,
      enum: ['pending', 'arrived', 'completed', 'failed'],
      default: 'pending'
    },
    notes: String,
    proof: {
      photos: [String],
      signature: String,
      timestamp: Date
    }
  }],
  
  routeOptimization: {
    totalDistance: Number, // in km
    estimatedDuration: Number, // in minutes
    actualDuration: Number,
    fuelEstimate: Number,
    actualFuelUsed: Number
  },
  
  performance: {
    onTimeStops: { type: Number, default: 0 },
    totalStops: { type: Number, default: 0 },
    customerRatings: [Number],
    averageRating: Number
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
routeSchema.index({ driverId: 1, date: 1 });
routeSchema.index({ vehicleId: 1, status: 1 });
routeSchema.index({ date: 1, status: 1 });

export default mongoose.model('Route', routeSchema);
```

#### Warehouse Management Schema
```javascript
// server/src/models/Warehouse.js
import mongoose from 'mongoose';

const warehouseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  code: {
    type: String,
    unique: true,
    required: true
  },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number],
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  
  capacity: {
    totalSpace: Number, // square meters
    coldStorage: Number,
    dryStorage: Number,
    currentUtilization: { type: Number, default: 0 }
  },
  
  facilities: {
    refrigeration: { type: Boolean, default: false },
    freezer: { type: Boolean, default: false },
    loadingDocks: { type: Number, default: 1 },
    sortingArea: { type: Boolean, default: true },
    packagingArea: { type: Boolean, default: true }
  },
  
  serviceAreas: [{
    name: String,
    zipCodes: [String],
    radius: Number, // km from warehouse
    deliveryOptions: {
      sameDay: Boolean,
      nextDay: Boolean,
      scheduled: Boolean
    }
  }],
  
  staff: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: {
      type: String,
      enum: ['manager', 'supervisor', 'worker', 'quality_controller']
    },
    shift: {
      type: String,
      enum: ['morning', 'afternoon', 'night']
    }
  }],
  
  inventory: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    quantity: Number,
    unit: String,
    location: String, // shelf/section identifier
    receivedDate: Date,
    expiryDate: Date,
    qualityGrade: {
      type: String,
      enum: ['A', 'B', 'C']
    },
    status: {
      type: String,
      enum: ['received', 'quality_checked', 'available', 'reserved', 'shipped'],
      default: 'received'
    }
  }],
  
  operatingHours: {
    weekdays: { open: String, close: String },
    weekends: { open: String, close: String },
    holidays: [{ date: Date, closed: Boolean }]
  },
  
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Indexes
warehouseSchema.index({ code: 1 });
warehouseSchema.index({ location: '2dsphere' });
warehouseSchema.index({ 'inventory.productId': 1, 'inventory.status': 1 });

export default mongoose.model('Warehouse', warehouseSchema);
```

### 2. Route Optimization Service

```javascript
// server/src/services/routeOptimizationService.js
import googlemaps from '@googlemaps/google-maps-services-js';

class RouteOptimizationService {
  constructor() {
    this.client = new googlemaps.Client({});
  }

  async optimizeRoute(stops, vehicleCapacity, startLocation) {
    try {
      // Separate pickup and delivery stops
      const pickupStops = stops.filter(stop => stop.type === 'pickup');
      const deliveryStops = stops.filter(stop => stop.type === 'delivery');
      
      // Optimize pickup route first
      const optimizedPickups = await this.optimizeStopSequence(
        startLocation, 
        pickupStops
      );
      
      // Then optimize delivery route
      const optimizedDeliveries = await this.optimizeStopSequence(
        optimizedPickups[optimizedPickups.length - 1].location,
        deliveryStops
      );
      
      // Combine routes
      const optimizedRoute = [...optimizedPickups, ...optimizedDeliveries];
      
      // Calculate route metrics
      const routeMetrics = await this.calculateRouteMetrics(optimizedRoute);
      
      return {
        optimizedStops: optimizedRoute,
        metrics: routeMetrics
      };
    } catch (error) {
      throw new Error(`Route optimization failed: ${error.message}`);
    }
  }

  async optimizeStopSequence(origin, stops) {
    if (stops.length === 0) return [];
    
    const destinations = stops.map(stop => ({
      lat: stop.location.coordinates[1],
      lng: stop.location.coordinates[0]
    }));

    const response = await this.client.distancematrix({
      params: {
        origins: [origin, ...destinations],
        destinations: destinations,
        key: process.env.GOOGLE_MAPS_API_KEY,
        units: 'metric'
      }
    });

    // Simple nearest neighbor algorithm for demonstration
    // In production, use more sophisticated algorithms like Genetic Algorithm or Simulated Annealing
    const optimizedSequence = this.nearestNeighborTSP(
      response.data.rows,
      stops
    );

    return optimizedSequence;
  }

  nearestNeighborTSP(distanceMatrix, stops) {
    const unvisited = [...stops];
    const route = [];
    let currentIndex = 0; // Start from origin

    while (unvisited.length > 0) {
      let nearestIndex = 0;
      let shortestDistance = Infinity;

      // Find nearest unvisited stop
      for (let i = 0; i < unvisited.length; i++) {
        const distance = distanceMatrix[currentIndex].elements[i].distance?.value || Infinity;
        if (distance < shortestDistance) {
          shortestDistance = distance;
          nearestIndex = i;
        }
      }

      // Add nearest stop to route
      const nearestStop = unvisited.splice(nearestIndex, 1)[0];
      route.push({
        ...nearestStop,
        estimatedArrival: this.calculateArrivalTime(route.length, shortestDistance)
      });

      currentIndex = nearestIndex + 1;
    }

    return route;
  }

  async calculateRouteMetrics(route) {
    if (route.length === 0) return null;

    const waypoints = route.map(stop => ({
      lat: stop.location.coordinates[1],
      lng: stop.location.coordinates[0]
    }));

    const response = await this.client.directions({
      params: {
        origin: waypoints[0],
        destination: waypoints[waypoints.length - 1],
        waypoints: waypoints.slice(1, -1),
        optimize: true,
        key: process.env.GOOGLE_MAPS_API_KEY
      }
    });

    const route_data = response.data.routes[0];
    const leg = route_data.legs[0];

    return {
      totalDistance: leg.distance.value / 1000, // Convert to km
      estimatedDuration: leg.duration.value / 60, // Convert to minutes
      fuelEstimate: this.calculateFuelConsumption(leg.distance.value / 1000),
      polyline: route_data.overview_polyline.points
    };
  }

  calculateFuelConsumption(distanceKm, fuelEfficiency = 12) {
    // Assume 12 km/liter average fuel efficiency
    return distanceKm / fuelEfficiency;
  }

  calculateArrivalTime(stopNumber, distance) {
    const baseTime = new Date();
    const travelTime = (distance / 1000) / 40 * 60; // Assume 40 km/h average speed
    const serviceTime = stopNumber * 15; // 15 minutes per stop
    
    baseTime.setMinutes(baseTime.getMinutes() + travelTime + serviceTime);
    return baseTime;
  }
}

export default new RouteOptimizationService();
```

### 3. Real-time Tracking Implementation

```javascript
// server/src/services/trackingService.js
import LocationTracking from '../models/LocationTracking.js';
import Order from '../models/Order.js';

class TrackingService {
  constructor(io) {
    this.io = io;
  }

  async updateDriverLocation(driverId, vehicleId, location, orderId = null) {
    try {
      const trackingData = {
        timestamp: new Date(),
        location: {
          type: 'Point',
          coordinates: [location.longitude, location.latitude]
        },
        speed: location.speed || 0,
        heading: location.heading || 0,
        accuracy: location.accuracy || 10
      };

      // Update vehicle location
      await Vehicle.findByIdAndUpdate(vehicleId, {
        'currentLocation.coordinates': trackingData.location.coordinates,
        'currentLocation.lastUpdated': trackingData.timestamp
      });

      // If tracking specific order, update order tracking
      if (orderId) {
        await LocationTracking.findOneAndUpdate(
          { orderId },
          { 
            $push: { trackingPoints: trackingData },
            vehicleId,
            driverId
          },
          { upsert: true }
        );

        // Emit real-time update to customer
        const order = await Order.findById(orderId).populate('customer');
        if (order) {
          this.io.to(`user_${order.customer._id}`).emit('location-update', {
            orderId,
            location: trackingData.location,
            timestamp: trackingData.timestamp,
            estimatedArrival: await this.calculateETA(orderId, trackingData.location)
          });
        }
      }

      // Emit to fleet managers
      this.io.to('transport_manager').emit('vehicle-location-update', {
        vehicleId,
        driverId,
        location: trackingData.location,
        timestamp: trackingData.timestamp
      });

      return { success: true };
    } catch (error) {
      throw new Error(`Location update failed: ${error.message}`);
    }
  }

  async updateOrderStatus(orderId, status, location, notes = '') {
    try {
      const order = await Order.findById(orderId)
        .populate('customer farmer transport.driverId');

      if (!order) {
        throw new Error('Order not found');
      }

      // Update order status
      order.status = status;
      order.timeline.push({
        status,
        timestamp: new Date(),
        notes,
        updatedBy: order.transport.driverId
      });

      // Update specific milestone timestamps
      const milestoneMap = {
        'pickup_started': 'pickupStarted',
        'pickup_completed': 'pickupCompleted',
        'in_transit': 'transitStarted',
        'delivery_started': 'deliveryStarted',
        'delivered': 'deliveryCompleted'
      };

      if (milestoneMap[status]) {
        await LocationTracking.findOneAndUpdate(
          { orderId },
          { [`milestones.${milestoneMap[status]}`]: new Date() }
        );
      }

      await order.save();

      // Send real-time notifications
      const updateData = {
        orderId,
        status,
        timestamp: new Date(),
        location,
        notes
      };

      // Notify customer
      this.io.to(`user_${order.customer._id}`).emit('order-status-update', updateData);
      
      // Notify farmer
      this.io.to(`user_${order.farmer._id}`).emit('order-status-update', updateData);
      
      // Notify transport managers
      this.io.to('transport_manager').emit('order-status-update', updateData);

      return { success: true, order };
    } catch (error) {
      throw new Error(`Status update failed: ${error.message}`);
    }
  }

  async calculateETA(orderId, currentLocation) {
    try {
      const order = await Order.findById(orderId);
      if (!order || !order.delivery.location.coordinates) {
        return null;
      }

      const destination = {
        lat: order.delivery.location.coordinates[1],
        lng: order.delivery.location.coordinates[0]
      };

      const origin = {
        lat: currentLocation.coordinates[1],
        lng: currentLocation.coordinates[0]
      };

      // Use Google Maps API to get real-time ETA
      const response = await this.client.directions({
        params: {
          origin,
          destination,
          key: process.env.GOOGLE_MAPS_API_KEY,
          departure_time: 'now',
          traffic_model: 'best_guess'
        }
      });

      const route = response.data.routes[0];
      if (route) {
        const eta = new Date();
        eta.setSeconds(eta.getSeconds() + route.legs[0].duration_in_traffic.value);
        return eta;
      }

      return null;
    } catch (error) {
      console.error('ETA calculation failed:', error);
      return null;
    }
  }

  async getOrderTracking(orderId) {
    try {
      const tracking = await LocationTracking.findOne({ orderId })
        .populate('vehicleId', 'vehicleNumber type')
        .populate('driverId', 'profile.firstName profile.lastName profile.phone');

      const order = await Order.findById(orderId)
        .populate('customer', 'profile.firstName profile.lastName')
        .populate('farmer', 'profile.firstName profile.lastName')
        .populate('products.productId', 'name category');

      return {
        order,
        tracking,
        currentStatus: order.status,
        estimatedArrival: tracking?.estimatedArrival?.delivery
      };
    } catch (error) {
      throw new Error(`Failed to get tracking data: ${error.message}`);
    }
  }
}

export default TrackingService;
```

### 4. Driver Mobile API Endpoints

```javascript
// server/src/controllers/driver/driverController.js
import Route from '../../models/Route.js';
import TrackingService from '../../services/trackingService.js';

export const getDriverRoute = async (req, res) => {
  try {
    const { userId } = req.auth;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const route = await Route.findOne({
      driverId: req.user._id,
      date: { $gte: today, $lt: tomorrow },
      status: { $in: ['planned', 'in_progress'] }
    })
    .populate('stops.orderId', 'orderNumber products customer farmer')
    .populate('vehicleId', 'vehicleNumber type');

    if (!route) {
      return res.json({
        success: true,
        message: 'No route assigned for today',
        data: null
      });
    }

    res.json({
      success: true,
      data: route
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching route',
      error: error.message
    });
  }
};

export const updateLocation = async (req, res) => {
  try {
    const { latitude, longitude, speed, heading, accuracy } = req.body;
    const { orderId } = req.query;

    const trackingService = new TrackingService(req.io);
    
    await trackingService.updateDriverLocation(
      req.user._id,
      req.body.vehicleId,
      { latitude, longitude, speed, heading, accuracy },
      orderId
    );

    res.json({
      success: true,
      message: 'Location updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating location',
      error: error.message
    });
  }
};

export const updateStopStatus = async (req, res) => {
  try {
    const { routeId, stopNumber, status, notes, proof } = req.body;

    const route = await Route.findById(routeId);
    if (!route) {
      return res.status(404).json({
        success: false,
        message: 'Route not found'
      });
    }

    // Update stop status
    const stop = route.stops[stopNumber];
    stop.status = status;
    stop.notes = notes;
    
    if (status === 'arrived') {
      stop.actualArrivalTime = new Date();
    } else if (status === 'completed') {
      stop.actualDepartureTime = new Date();
      stop.proof = proof;
    }

    await route.save();

    // Update order status if applicable
    if (stop.orderId) {
      const trackingService = new TrackingService(req.io);
      const orderStatus = this.mapStopStatusToOrderStatus(status, stop.type);
      
      await trackingService.updateOrderStatus(
        stop.orderId,
        orderStatus,
        stop.location,
        notes
      );
    }

    res.json({
      success: true,
      message: 'Stop status updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating stop status',
      error: error.message
    });
  }
};

const mapStopStatusToOrderStatus = (stopStatus, stopType) => {
  if (stopType === 'pickup') {
    switch (stopStatus) {
      case 'arrived': return 'pickup_started';
      case 'completed': return 'pickup_completed';
      default: return 'confirmed';
    }
  } else if (stopType === 'delivery') {
    switch (stopStatus) {
      case 'arrived': return 'delivery_started';
      case 'completed': return 'delivered';
      default: return 'in_transit';
    }
  }
  return 'confirmed';
};
```

### 5. Customer Tracking Interface

```typescript
// client/src/components/tracking/OrderTracking.tsx
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import { socketService } from '../../services/socket';
import { orderApi } from '../../services/api';

interface TrackingData {
  order: any;
  tracking: any;
  currentStatus: string;
  estimatedArrival: string;
}

const OrderTracking: React.FC = () => {
  const { orderId } = useParams();
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null);
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrackingData();
    setupRealTimeUpdates();

    return () => {
      socketService.off('location-update');
      socketService.off('order-status-update');
    };
  }, [orderId]);

  const fetchTrackingData = async () => {
    try {
      const response = await orderApi.getOrderTracking(orderId!);
      setTrackingData(response.data);
      
      // Set initial location if available
      if (response.data.tracking?.trackingPoints?.length > 0) {
        const lastPoint = response.data.tracking.trackingPoints.slice(-1)[0];
        setCurrentLocation([
          lastPoint.location.coordinates[1],
          lastPoint.location.coordinates[0]
        ]);
      }
    } catch (error) {
      console.error('Error fetching tracking data:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealTimeUpdates = () => {
    // Listen for location updates
    socketService.on('location-update', (data) => {
      if (data.orderId === orderId) {
        setCurrentLocation([
          data.location.coordinates[1],
          data.location.coordinates[0]
        ]);
        
        // Update estimated arrival
        if (trackingData) {
          setTrackingData(prev => ({
            ...prev!,
            estimatedArrival: data.estimatedArrival
          }));
        }
      }
    });

    // Listen for status updates
    socketService.on('order-status-update', (data) => {
      if (data.orderId === orderId) {
        setTrackingData(prev => ({
          ...prev!,
          currentStatus: data.status
        }));
      }
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed': return '📋';
      case 'pickup_started': return '🚚';
      case 'pickup_completed': return '📦';
      case 'in_transit': return '🚛';
      case 'delivery_started': return '🏠';
      case 'delivered': return '✅';
      default: return '⏳';
    }
  };

  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'confirmed': return 'Order confirmed, preparing for pickup';
      case 'pickup_started': return 'Driver arrived at farm for pickup';
      case 'pickup_completed': return 'Products picked up, heading to warehouse';
      case 'in_transit': return 'On the way to your location';
      case 'delivery_started': return 'Driver arrived for delivery';
      case 'delivered': return 'Order delivered successfully';
      default: return 'Processing your order';
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading tracking information...</div>;
  }

  if (!trackingData) {
    return <div className="text-center text-red-500">Order not found</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Order Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold mb-4">
          Order #{trackingData.order.orderNumber}
        </h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <h3 className="font-semibold text-gray-700">Status</h3>
            <div className="flex items-center space-x-2">
              <span className="text-2xl">{getStatusIcon(trackingData.currentStatus)}</span>
              <span className="font-medium">{getStatusMessage(trackingData.currentStatus)}</span>
            </div>
          </div>
          
          <div>
            <h3 className="font-semibold text-gray-700">Estimated Arrival</h3>
            <p className="text-lg">
              {trackingData.estimatedArrival 
                ? new Date(trackingData.estimatedArrival).toLocaleString()
                : 'Calculating...'
              }
            </p>
          </div>
          
          <div>
            <h3 className="font-semibold text-gray-700">Driver</h3>
            {trackingData.tracking?.driverId && (
              <div>
                <p className="font-medium">
                  {trackingData.tracking.driverId.profile.firstName} {trackingData.tracking.driverId.profile.lastName}
                </p>
                <p className="text-sm text-gray-600">
                  📞 {trackingData.tracking.driverId.profile.phone}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Map */}
      {currentLocation && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Live Tracking</h2>
          <div className="h-96 rounded-lg overflow-hidden">
            <MapContainer
              center={currentLocation}
              zoom={13}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <Marker position={currentLocation} />
              
              {/* Delivery destination marker */}
              {trackingData.order.delivery?.location?.coordinates && (
                <Marker 
                  position={[
                    trackingData.order.delivery.location.coordinates[1],
                    trackingData.order.delivery.location.coordinates[0]
                  ]} 
                />
              )}
            </MapContainer>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Order Timeline</h2>
        <div className="space-y-4">
          {trackingData.order.timeline.map((event: any, index: number) => (
            <div key={index} className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                {index + 1}
              </div>
              <div className="flex-grow">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{getStatusMessage(event.status)}</p>
                    {event.notes && (
                      <p className="text-sm text-gray-600 mt-1">{event.notes}</p>
                    )}
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(event.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Products */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Order Items</h2>
        <div className="space-y-3">
          {trackingData.order.products.map((item: any, index: number) => (
            <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <div>
                <p className="font-medium">{item.productId.name}</p>
                <p className="text-sm text-gray-600">
                  Quantity: {item.quantity} {item.unit}
                </p>
              </div>
              <p className="font-semibold">${item.totalPrice.toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;
```

This implementation provides a complete in-house delivery system with:

1. **Route Optimization**: Efficient pickup and delivery routing
2. **Real-time Tracking**: Live location updates for customers
3. **Driver Mobile Interface**: Easy-to-use mobile API for drivers
4. **Warehouse Management**: Inventory and quality control
5. **Customer Experience**: Beautiful tracking interface with live updates

The system gives you complete control over the delivery process while providing transparency and excellent customer experience through real-time tracking.

Would you like me to implement any specific part of this system or help you with the next steps?