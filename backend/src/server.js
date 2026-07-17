import 'dotenv/config'; // Load environment variables before anything else
import app from './app.js';
import { startIndexerWorker } from './workers/indexer.worker.js';
import prisma from './config/database.js';
import logger from './utils/logger.js';

const PORT = process.env.PORT || 5000;

// 1. Bootstrap Express HTTP Server
const server = app.listen(PORT, () => {
  logger.info(`=== RAG Backend Server Started ===`);
  logger.info(`Port: ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// 2. Initialize the BullMQ Background Indexer worker
let worker = null;
try {
  worker = startIndexerWorker();
  logger.info('Background Document Indexer worker initialized and polling Redis');
} catch (workerErr) {
  logger.error('Failed to start BullMQ worker daemon', { error: workerErr.message });
}

/**
 * Handles graceful shutdowns to avoid database corruption or orphan locks in Redis.
 * 
 * @param {string} signal - The signal received (SIGINT or SIGTERM)
 */
async function handleShutdown(signal) {
  logger.info(`Received ${signal}. Shutting down RAG backend gracefully...`);

  // Stop accepting new HTTP requests
  server.close(async () => {
    logger.info('Express HTTP server closed.');

    // Shut down BullMQ worker
    if (worker) {
      try {
        await worker.close();
        logger.info('BullMQ worker connection closed.');
      } catch (err) {
        logger.error('Error closing BullMQ worker', { err });
      }
    }

    // Disconnect Prisma Client from PostgreSQL
    try {
      await prisma.$disconnect();
      logger.info('Prisma database client disconnected.');
    } catch (err) {
      logger.error('Error disconnecting Prisma client', { err });
    }

    logger.info('Graceful shutdown complete. Exiting process.');
    process.exit(0);
  });

  // Force kill if connections take too long to close (10s max)
  setTimeout(() => {
    logger.error('Forceful shutdown triggered: Connections did not close within timeout window.');
    process.exit(1);
  }, 10000);
}

// Intercept termination signals
process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

// Catch unhandled promise rejections globally
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Promise Rejection detected', { reason, promise });
});

// Catch uncaught exceptions globally
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception detected, halting process', { error });
  process.exit(1);
});
