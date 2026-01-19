import express from "express";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import cors from "cors";
import paymentRoutes from './routes/paymentRoutes.js'

// Import routes
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import instructorRoutes from './routes/instructorRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import contentRoutes from './routes/contentRoutes.js'
import downloadRoutes from './routes/downloadRoutes.js';
import liveClassRoutes from './routes/liveClassRoutes.js'
import progressRoutes from './routes/progressRoutes.js'

dotenv.config();
const app = express();

// Database Connection with retry logic
const connect = async (retries = 5, delay = 3000) => {
  // Validate MONGO_URL exists
  if (!process.env.MONGO_URL) {
    console.error("❌ MONGO_URL is not set in .env file!");
    console.error("Please add MONGO_URL to your .env file:");
    console.error("For local MongoDB: MONGO_URL=mongodb://localhost:27017/lms");
    console.error("For MongoDB Atlas: MONGO_URL=mongodb+srv://username:password@cluster.mongodb.net/lms");
    process.exit(1);
  }

  for (let i = 0; i < retries; i++) {
    try {
      const mongoUrl = process.env.MONGO_URL;
      
      // Validate connection string format
      if (!mongoUrl.startsWith('mongodb://') && !mongoUrl.startsWith('mongodb+srv://')) {
        throw new Error('Invalid MONGO_URL format. Must start with mongodb:// or mongodb+srv://');
      }

      console.log(`🔄 Attempting to connect to MongoDB... (Attempt ${i + 1}/${retries})`);
      
      await mongoose.connect(mongoUrl, {
        serverSelectionTimeoutMS: 10000, // 10 seconds timeout
        socketTimeoutMS: 45000,
        retryWrites: true,
        w: 'majority'
      });
      
      console.log("✅ Connected to MongoDB successfully!");
      return;
    } catch (error) {
      console.error(`❌ MongoDB Connection Error (Attempt ${i + 1}/${retries}):`, error.message);
      
      if (error.code === 'ENOTFOUND') {
        console.error("💡 DNS Resolution Error - Possible issues:");
        console.error("   1. Check if your MongoDB Atlas cluster exists and is accessible");
        console.error("   2. Verify your MONGO_URL connection string is correct");
        console.error("   3. Check your internet connection");
        console.error("   4. If using MongoDB Atlas, ensure your IP is whitelisted");
      } else if (error.code === 'EAUTH') {
        console.error("💡 Authentication Error - Check your username and password in MONGO_URL");
      } else if (error.name === 'MongoServerError') {
        console.error("💡 MongoDB Server Error - Check your connection string and cluster status");
      }
      
      if (i < retries - 1) {
        console.log(`⏳ Retrying in ${delay / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.error("❌ Failed to connect to MongoDB after all retry attempts");
        console.error("💡 Tips:");
        console.error("   - For local MongoDB: Ensure MongoDB is running locally");
        console.error("   - For MongoDB Atlas: Check cluster status and network access");
        console.error("   - Verify your .env file has the correct MONGO_URL");
        // Don't exit - let the server start but log the error
        // The server can still run, but database operations will fail
      }
    }
  }
};

mongoose.connection.on("disconnected", () => {
  console.log("⚠️  MongoDB Disconnected");
});

mongoose.connection.on("error", (error) => {
  console.error("❌ MongoDB Connection Error:", error.message);
});

mongoose.connection.on("reconnected", () => {
  console.log("✅ MongoDB Reconnected");
});

// Middleware
app.use(
  cors({
    origin: "*",
    methods: "GET,POST,PUT,DELETE,PATCH",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true })); // for form-data



// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/students', studentRoutes);
app.use('/api/v1/instructors', instructorRoutes);
app.use('/api/v1/courses', courseRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/contacts', contactRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/certificates', certificateRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/content', contentRoutes);
app.use('/api/v1/downloads', downloadRoutes);
app.use('/api/v1/live-classes', liveClassRoutes);
app.use('/api/v1/progress', progressRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    const status = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';
    res.status(status).json({ success: false, message });
});
  

const PORT = process.env.PORT || 6600;
app.listen(PORT, () => {
  connect();
  console.log(`Server Running on Port ${PORT}`);
});