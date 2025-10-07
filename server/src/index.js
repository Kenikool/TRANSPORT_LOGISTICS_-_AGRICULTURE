import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, "../.env") });

import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import cookieParser from "cookie-parser";
import session from "express-session";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { verifyToken, verifyAdminToken } from "./middleware/auth.js";
import User from "./models/User.js";

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 5002;

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3002",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Store connected users
const connectedUsers = new Map();

// Socket.IO authentication middleware - supports both user and admin tokens
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error"));
    }

    // Try admin token first, then regular user token
    let decoded = verifyAdminToken(token);
    let tokenType = "admin";

    if (!decoded) {
      decoded = verifyToken(token);
      tokenType = "user";
    }

    if (!decoded) {
      return next(new Error("Invalid token"));
    }

    // Verify user exists and is active
    const user = await User.findById(decoded.userId).select("-password");
    if (!user || !user.isActive) {
      return next(new Error("User not found or inactive"));
    }

    socket.userId = decoded.userId;
    socket.userRole = user.role;
    socket.tokenType = tokenType;
    socket.user = user;

    console.log(
      `🔌 ${tokenType === "admin" ? "Admin" : "User"} ${
        socket.userId
      } connected via Socket.IO`
    );
    next();
  } catch (err) {
    console.error("Socket.IO auth error:", err);
    next(new Error("Authentication error"));
  }
});

// Socket.IO connection handling
io.on("connection", (socket) => {
  // Store user connection
  connectedUsers.set(socket.userId, {
    socketId: socket.id,
    role: socket.userRole,
    tokenType: socket.tokenType,
    connectedAt: new Date(),
  });

  // Join user to their personal room
  socket.join(`user_${socket.userId}`);

  // Auto-join admin room if user is admin and using admin token
  if (
    ["admin", "moderator"].includes(socket.userRole) &&
    socket.tokenType === "admin"
  ) {
    socket.join("admin_room");
    console.log(`👑 Admin ${socket.userId} joined admin room`);
  }

  // Handle disconnection
  socket.on("disconnect", () => {
    console.log(
      `🔌 ${socket.tokenType === "admin" ? "Admin" : "User"} ${
        socket.userId
      } disconnected`
    );
    connectedUsers.delete(socket.userId);
  });

  // Handle manual admin room joining (for compatibility)
  socket.on("join_admin", () => {
    if (["admin", "moderator"].includes(socket.userRole)) {
      socket.join("admin_room");
      console.log(`👑 Admin ${socket.userId} joined admin room`);
    } else {
      console.warn(
        `⚠️ User ${socket.userId} attempted to join admin room without privileges`
      );
    }
  });

  // Handle admin-specific events
  socket.on("admin_broadcast", (data) => {
    if (
      ["admin", "moderator"].includes(socket.userRole) &&
      socket.tokenType === "admin"
    ) {
      socket.to("admin_room").emit("admin_notification", data);
    }
  });

  // Handle user-specific events
  socket.on("user_activity", (data) => {
    // Broadcast to admin room if admins are connected
    socket.to("admin_room").emit("user_activity_update", {
      userId: socket.userId,
      activity: data,
      timestamp: new Date(),
    });
  });
});

// Make io available globally for notifications
app.set("io", io);
global.io = io;
global.connectedUsers = connectedUsers;

// Helper function to send notifications to specific user types
global.sendToAdmins = (event, data) => {
  io.to("admin_room").emit(event, data);
};

global.sendToUser = (userId, event, data) => {
  io.to(`user_${userId}`).emit(event, data);
};

global.sendToAll = (event, data) => {
  io.emit(event, data);
};

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3002",
    credentials: true,
  })
);

console.log(
  "🌐 CORS configured for:",
  process.env.CLIENT_URL || "http://localhost:3002"
);

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());

app.use("/uploads", express.static(join(__dirname, "../uploads")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "your-session-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

import authRoutes from "./routes/auth.js";
// TODO: Import transport and agriculture routes
// import transportRoutes from "./routes/transport.js";
// import agricultureRoutes from "./routes/agriculture.js";
// import ordersRoutes from "./routes/orders.js";
// import deliveryRoutes from "./routes/delivery.js";
// import adminRoutes from "./routes/admin.js";
// import notificationRoutes from "./routes/notifications.js";
// import paymentRoutes from "./routes/payment.js";
// import supportRoutes from "./routes/support.js";

app.use("/api/auth", authRoutes);
// TODO: Add transport and agriculture routes
// app.use("/api/transport", transportRoutes);
// app.use("/api/agriculture", agricultureRoutes);
// app.use("/api/orders", ordersRoutes);
// app.use("/api/delivery", deliveryRoutes);
// app.use("/api/admin", adminRoutes);
// app.use("/api/notifications", notificationRoutes);
// app.use("/api/payment", paymentRoutes);
// app.use("/api/support", supportRoutes);
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Transport & Agriculture Platform API is running!",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

app.post("/api/seed", async (req, res) => {
  try {
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        success: false,
        message: "Seeding not allowed in production",
      });
    }

    const { seedDatabase } = await import("./utils/seedData.js");
    const result = await seedDatabase();

    res.json({
      success: true,
      message: "Database seeded successfully",
      data: result,
    });
  } catch (error) {
    console.error("Seed error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to seed database",
      error: error.message,
    });
  }
});
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: "Something went wrong!",
    error:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Internal server error",
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB");

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🌐 API URL: http://localhost:${PORT}/api`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🔌 Socket.IO server ready for real-time notifications`);

      // TODO: Initialize background jobs for transport and agriculture
      // accountDeletionJobs.initialize();
    });
  })
  .catch((error) => {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1);
  });

process.on("SIGTERM", () => {
  console.log("SIGTERM received. Shutting down gracefully...");
  mongoose.connection.close(() => {
    console.log("MongoDB connection closed.");
    process.exit(0);
  });
});

export default app;
