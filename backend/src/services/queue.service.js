import { Queue } from 'bullmq';
import redisConfig from '../config/redis.js';
import logger from '../utils/logger.js';

// Initialize the indexing queue connected to Redis
export const documentQueue = new Queue('document-indexing', {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000, // Start with 5s delay, then 10s, 20s...
    },
    removeOnComplete: true, // Clean up successful jobs
    removeOnFail: false,    // Keep failed jobs for inspection
  }
});

/**
 * Queues a new document indexing job.
 * 
 * @param {object} params 
 * @param {string} params.documentId 
 * @param {string} params.filename 
 * @param {string} params.mimeType 
 * @param {string} params.filePath - Path to the saved file on disk
 * @param {string} params.ownerId 
 */
export async function queueDocumentIndexing({ documentId, filename, mimeType, filePath, ownerId }) {
  try {
    const job = await documentQueue.add('index-file', {
      documentId,
      filename,
      mimeType,
      filePath,
      ownerId,
    });
    logger.info(`Queued indexing job ${job.id} for document ${documentId}`);
    return job;
  } catch (error) {
    logger.error('Failed to queue document indexing job', { error, documentId });
    throw error;
  }
}
