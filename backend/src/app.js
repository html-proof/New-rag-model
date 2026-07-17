import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

import authRoutes from './routes/auth.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import chatRoutes from './routes/chat.routes.js';
import healthRoutes from './routes/health.routes.js';
import errorHandler from './middleware/errorHandler.js';
import logger from './utils/logger.js';

const app = express();

// Security middleware to set HTTP headers
app.use(helmet());

// Enable CORS for frontend requests
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Compress all HTTP responses for efficiency
app.use(compression());

// Parse JSON request bodies
app.use(express.json());

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// Morgan request logging mapped through Winston
const morganStream = {
  write: (message) => logger.info(message.trim()),
};
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', { stream: morganStream }));

// Mount Ingress Routes
app.use('/auth', authRoutes);
app.use('/upload', uploadRoutes); // Handles POST /upload
app.use('/documents', uploadRoutes); // Handles GET /documents and DELETE /documents/:id
app.use('/chat', chatRoutes); // Handles POST /chat
app.use('/health', healthRoutes); // Handles GET /health

// Catch-all route for unregistered endpoints (404)
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
});

// Mount Global Error Handling Middleware
app.use(errorHandler);

export default app;
