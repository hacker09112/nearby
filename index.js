import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import connectDB from './database/dbConnection.js';
import { initializeSocket } from './socket/socketHandler.js';
import { errorMiddleware } from './middleware/error.js';
import userRouter from './routers/userRoute.js';
import locationRouter from './routers/locationRoute.js';
import chatRouter from './routers/chatRoute.js';
import reportRouter from './routers/reportRoute.js';
import cookieParser from "cookie-parser";
import { removeUnverifiedAccounts } from './automation/removeUnverifiedUsers.js';
import { removeExpiredChats } from './automation/removeExpiredChats.js';

const app = express();
const server = createServer(app);

// Initialize Socket.io
const io = initializeSocket(server);

// Start cron jobs
removeUnverifiedAccounts();
removeExpiredChats();

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "http://localhost:5000",
  "http://10.0.2.2:19000",
  "http://192.168.100.12:19000",
  // Back4app deployment URLs - replace 'your-app-name' with your actual Back4app app name
  "https://your-app-name.back4app.io",
  "https://your-app-name.parsecloud.com",
  // Allow any back4app.io subdomain for flexibility
  /\.back4app\.io$/,
  /\.parsecloud\.com$/,
];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) {
        return callback(null, true);
      }
      
      // Check if origin is in allowedOrigins array (exact match for strings)
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      // Check for regex patterns
      for (const allowedOrigin of allowedOrigins) {
        if (allowedOrigin instanceof RegExp && allowedOrigin.test(origin)) {
          return callback(null, true);
        }
      }
      
      callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  })
);

connectDB();

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send('Anonymous Nearby Chat API is running....');
});

// Define routes
app.use('/api/user', userRouter);
app.use('/api/location', locationRouter);
app.use('/api/chat', chatRouter);
app.use('/api/report', reportRouter);

app.use(errorMiddleware);

// Export for server.js
export { app, server, io };