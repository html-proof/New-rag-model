import { Worker } from 'bullmq';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';
import redisConfig from '../config/redis.js';
import prisma from '../config/database.js';
import { parsePdf } from '../services/pdf.service.js';
import { parseDocx } from '../services/docx.service.js';
import { parseText } from '../services/text.service.js';
import { generateChunks } from '../services/chunk.service.js';
import { getEmbeddingsBatch } from '../services/embedding.service.js';
import { addChunksToVectorStore } from '../vectorstore/chroma.js';
import logger from '../utils/logger.js';

// Retrieve config options with defaults
const CHUNK_SIZE = parseInt(process.env.CHUNK_SIZE || '1000', 10);
const CHUNK_OVERLAP = parseInt(process.env.CHUNK_OVERLAP || '200', 10);

/**
 * Directly processes the document indexing inline, bypassing the queue.
 * Useful as a fail-safe fallback when Redis is down.
 */
export async function processDocumentIndexDirectly({ documentId, filename, mimeType, filePath, ownerId }) {
  logger.info(`Starting direct document indexing for ${documentId} (${filename})`);

  try {
    // 1. Update document status to PROCESSING
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'PROCESSING' },
    });

    // 2. Read file from disk
    const fileBuffer = await fs.readFile(filePath);

    // 3. Choose the appropriate parser
    let pages = [];
    if (mimeType === 'application/pdf') {
      pages = await parsePdf(fileBuffer);
    } else if (
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      filename.endsWith('.docx')
    ) {
      pages = await parseDocx(fileBuffer);
    } else if (
      mimeType.startsWith('text/') ||
      mimeType === 'application/json' ||
      filename.endsWith('.txt') ||
      filename.endsWith('.md')
    ) {
      pages = await parseText(fileBuffer);
    } else {
      throw new Error(`Unsupported MIME type: ${mimeType}`);
    }

    if (pages.length === 0) {
      throw new Error('Document extraction returned no readable text.');
    }

    logger.info(`Extracted ${pages.length} pages/segments from document`);

    // 4. Chunk text page-by-page using Sliding Window
    const rawChunks = generateChunks(pages, CHUNK_SIZE, CHUNK_OVERLAP);
    if (rawChunks.length === 0) {
      throw new Error('No coherent text chunks could be generated.');
    }

    logger.info(`Split document into ${rawChunks.length} chunks`);

    const chunks = rawChunks.map((c) => ({
      id: uuidv4(),
      content: c.content,
      pageNumber: c.pageNumber,
      chunkIndex: c.chunkIndex,
      documentId,
      ownerId,
    }));

    // 5. Generate embeddings in batches to prevent payload or rate limits
    const chunkTexts = chunks.map((c) => c.content);
    logger.info(`Requesting embeddings for ${chunks.length} chunks...`);
    
    const embeddings = [];
    const batchSize = 10; // Embed 10 chunks at a time
    for (let i = 0; i < chunkTexts.length; i += batchSize) {
      const batchTexts = chunkTexts.slice(i, i + batchSize);
      const batchEmbeddings = await getEmbeddingsBatch(batchTexts);
      embeddings.push(...batchEmbeddings);
    }

    // 6. Save chunks to relational Database
    logger.info(`Saving chunks to Database...`);
    await prisma.chunk.createMany({
      data: chunks.map((c) => ({
        id: c.id,
        content: c.content,
        pageNumber: c.pageNumber,
        chunkIndex: c.chunkIndex,
        documentId: c.documentId,
        ownerId: c.ownerId,
      })),
    });

    // 7. Store embeddings and text in Chroma vector DB
    logger.info(`Adding embeddings to Chroma Vector DB...`);
    await addChunksToVectorStore(chunks, embeddings, {
      documentId,
      filename,
      ownerId,
    });

    // 8. Mark document as COMPLETED
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'COMPLETED' },
    });

    logger.info(`Successfully completed indexing for document ${documentId}`);
  } catch (error) {
    logger.error(`Error indexing document ${documentId}`, { error });
    
    // Update DB document status to FAILED
    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: 'FAILED',
        errorMessage: error.message || 'Unknown ingestion error',
      },
    }).catch((dbErr) => {
      logger.error('Failed to update document status to FAILED', { dbErr });
    });

    throw error;
  } finally {
    // 9. Clean up temporary uploaded file from disk
    try {
      await fs.unlink(filePath);
      logger.info(`Cleaned up temp upload file: ${filePath}`);
    } catch (unlinkErr) {
      logger.warn(`Could not delete temporary file: ${filePath}`, { unlinkErr });
    }
  }
}

/**
 * Helper to process the document indexing job from BullMQ.
 */
async function processIndexingJob(job) {
  logger.info(`Starting index worker job ${job.id}`);
  await processDocumentIndexDirectly(job.data);
  logger.info(`Successfully completed indexing job ${job.id}`);
}

/**
 * Initializes and starts the BullMQ worker.
 * 
 * @returns {Worker}
 */
export function startIndexerWorker() {
  const worker = new Worker('document-indexing', processIndexingJob, {
    connection: redisConfig,
    concurrency: 2, // Process up to 2 documents in parallel
  });

  worker.on('active', (job) => {
    logger.info(`Worker active on job ${job.id}`);
  });

  worker.on('completed', (job) => {
    logger.info(`Worker completed job ${job.id}`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Worker failed job ${job?.id || 'unknown'}`, { err });
  });

  return worker;
}
