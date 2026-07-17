import logger from '../utils/logger.js';

const redisUrlString = process.env.REDIS_URL || 'redis://localhost:6379';

let redisConfig = {};

try {
  const url = new URL(redisUrlString);
  redisConfig = {
    host: url.hostname,
    port: parseInt(url.port || '6379', 10),
    username: url.username || undefined,
    password: url.password || undefined,
    tls: url.protocol === 'rediss:' ? {} : undefined,
    maxRetriesPerRequest: null, // Required by BullMQ
  };
} catch (error) {
  logger.error('Failed to parse REDIS_URL, falling back to local defaults', { error });
  redisConfig = {
    host: 'localhost',
    port: 6379,
    maxRetriesPerRequest: null, // Required by BullMQ
  };
}

export default redisConfig;
