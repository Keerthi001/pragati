import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response, Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import prisma from './config/database';
import { testConnection, disconnectDatabase } from './config/database';
import authRoutes from './routes/auth.routes';
import meRoutes from './routes/me.routes';
import performanceRoutes from './routes/performance.routes';
import attendanceRoutes from './routes/attendance.routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

const app: Application = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint with DB status
app.get('/health', async (_req: Request, res: Response) => {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: 'connected',
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      error: 'Database connection failed',
    });
  }
});

// Root endpoint
app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'Indivillage Performance Platform API',
    version: '1.0.0',
    status: 'running',
  });
});

// API Routes - v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/me', meRoutes);
app.use('/api/v1/performance', performanceRoutes);
app.use('/api/v1/attendance', attendanceRoutes);

// 404 handler - for undefined routes
app.use(notFoundHandler);

// Global error handler - must be last
app.use(errorHandler);

// Start server
const server = app.listen(PORT, async () => {
  console.log(`🚀 API server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔐 Auth endpoints: http://localhost:${PORT}/api/v1/auth`);
  console.log(`👤 Me endpoints: http://localhost:${PORT}/api/v1/me`);
  console.log(`📈 Performance endpoints: http://localhost:${PORT}/api/v1/performance`);
  console.log(`📅 Attendance endpoints: http://localhost:${PORT}/api/v1/attendance`);

  // Log environment variables (for debugging)
  console.log(`\n📋 Environment Variables:`);
  console.log(`   NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
  console.log(`   PORT: ${process.env.PORT || 'not set (using default 3001)'}`);
  console.log(`   DATABASE_URL: ${process.env.DATABASE_URL ? 'set' : 'NOT SET - REQUIRED!'}`);
  console.log(`   JWT_SECRET: ${process.env.JWT_SECRET ? 'set' : 'NOT SET - USING DEFAULT!'}`);
  console.log(`   CORS_ORIGIN: ${process.env.CORS_ORIGIN || 'not set'}\n`);

  // Test database connection on startup
  await testConnection();
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await disconnectDatabase();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await disconnectDatabase();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
