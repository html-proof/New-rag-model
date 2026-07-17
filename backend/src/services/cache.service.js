import Redis from 'ioredis';
import redisConfig from '../config/redis.js';
import logger from '../utils/logger.js';

let redisClient = null;

try {
  // Build a standard Redis connection for general caching
  redisClient = new Redis({
    host: redisConfig.host,
    port: redisConfig.port,
    username: redisConfig.username,
    password: redisConfig.password,
    tls: redisConfig.tls,
  });

  redisClient.on('connect', () => {
    logger.info('Connected to Redis server for caching service');
  });

  redisClient.on('error', (err) => {
    logger.warn('Redis Cache connection error', { error: err.message });
  });
} catch (err) {
  logger.error('Could not initialize Redis client for cache', { err });
}

/**
 * Gets cached data by key.
 * 
 * @param {string} key 
 * @returns {Promise<any | null>}
 */
export async function getCachedData(key) {
  if (!redisClient || redisClient.status !== 'ready') return null;
  try {
    const cached = await redisClient.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    logger.warn(`Cache read error on key: ${key}`, { error: error.message });
    return null;
  }
}

/**
 * Sets data in the cache with a Time-to-Live (TTL).
 * 
 * @param {string} key 
 * @param {any} value 
 * @param {number} ttlSeconds - Defaults to 1 hour (3600 seconds)
 */
export async function setCachedData(key, value, ttlSeconds = 3600) {
  if (!redisClient || redisClient.status !== 'ready') return;
  try {
    await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (error) {
    logger.warn(`Cache write error on key: ${key}`, { error: error.message });
  }
}
