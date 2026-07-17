import { Router } from 'express';
import Redis from 'ioredis';
import prisma from '../config/database.js';
import redisConfig from '../config/redis.js';
import chromaClient from '../config/chroma.js';
import logger from '../utils/logger.js';

const router = Router();

/**
 * Health check endpoint checking system dependencies.
 * GET /health
 */
router.get('/', async (req, res) => {
  const healthStatus = {
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    services: {
      database: 'UNKNOWN',
      redis: 'UNKNOWN',
      chroma: 'UNKNOWN',
    }
  };

  let isUnhealthy = false;

  // 1. Validate PostgreSQL connection
  try {
    await prisma.$queryRaw`SELECT 1`;
    healthStatus.services.database = 'UP';
  } catch (err) {
    healthStatus.services.database = 'DOWN';
    isUnhealthy = true;
    logger.error('Health check failure: PostgreSQL connection', { error: err.message });
  }

  // 2. Validate Redis connection
  let tempRedis = null;
  try {
    tempRedis = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      username: redisConfig.username,
      password: redisConfig.password,
      tls: redisConfig.tls,
      maxRetriesPerRequest: 1, // Quick timeout for check
      connectTimeout: 2000,
    });
    
    const pingResponse = await tempRedis.ping();
    healthStatus.services.redis = pingResponse === 'PONG' ? 'UP' : 'DOWN';
  } catch (err) {
    healthStatus.services.redis = 'DOWN';
    isUnhealthy = true;
    logger.error('Health check failure: Redis connection', { error: err.message });
  } finally {
    if (tempRedis) {
      tempRedis.quit().catch(() => {});
    }
  }

  // 3. Validate ChromaDB connection
  try {
    const heartbeat = await chromaClient.heartbeat();
    healthStatus.services.chroma = heartbeat ? 'UP' : 'DOWN';
  } catch (err) {
    healthStatus.services.chroma = 'DOWN';
    isUnhealthy = true;
    logger.error('Health check failure: ChromaDB heartbeat', { error: err.message });
  }

  const statusCode = isUnhealthy ? 503 : 200;
  
  res.status(statusCode).json({
    success: !isUnhealthy,
    ...healthStatus
  });
});

export default router;
