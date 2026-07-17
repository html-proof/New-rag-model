import prisma from '../config/database.js';
import { queueDocumentIndexing } from '../services/queue.service.js';
import { processDocumentIndexDirectly } from '../workers/indexer.worker.js';
import { deleteDocumentFromVectorStore } from '../vectorstore/chroma.js';
import logger from '../utils/logger.js';

/**
 * Handles uploading a document and starting the indexing pipeline.
 * POST /upload
 */
export async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Please upload a valid .pdf, .docx, .txt, or .md file.'
      });
    }

    const { originalname, mimetype, size, path: filePath } = req.file;
    const ownerId = req.user.id;

    logger.info(`Received file upload: ${originalname} from user ${ownerId}`);

    // 1. Create a document record in PostgreSQL with PENDING status
    const document = await prisma.document.create({
      data: {
        filename: originalname,
        mimeType: mimetype,
        size,
        status: 'PENDING',
        ownerId
      }
    });

    const jobPayload = {
      documentId: document.id,
      filename: originalname,
      mimeType: mimetype,
      filePath,
      ownerId
    };

    // 2. Queue the indexing background task with fail-safe fallback
    try {
      await queueDocumentIndexing(jobPayload);
      logger.info(`Successfully added document ${document.id} to BullMQ indexing queue.`);
    } catch (queueError) {
      logger.warn(`BullMQ/Redis queue is offline. Processing document index directly in the background thread.`, {
        error: queueError.message
      });

      // Inline non-blocking background index execution
      processDocumentIndexDirectly(jobPayload).catch((directIndexError) => {
        logger.error(`Direct background indexing failed for document ${document.id}`, {
          error: directIndexError.message
        });
      });
    }

    // 3. Return 202 Accepted status
    res.status(202).json({
      success: true,
      message: 'File upload successful. Processing and indexing started in the background.',
      document: {
        id: document.id,
        filename: document.filename,
        status: document.status,
        createdAt: document.createdAt
      }
    });
  } catch (error) {
    logger.error('Failed to handle file upload', { error });
    next(error);
  }
}

/**
 * Lists all documents belonging to the authenticated user.
 * GET /documents
 */
export async function listDocuments(req, res, next) {
  try {
    const ownerId = req.user.id;

    const documents = await prisma.document.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        filename: true,
        mimeType: true,
        size: true,
        status: true,
        errorMessage: true,
        createdAt: true
      }
    });

    res.status(200).json({
      success: true,
      documents
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes a document, its database chunks, and its Chroma vector embeddings.
 * DELETE /documents/:id
 */
export async function deleteDocument(req, res, next) {
  try {
    const { id } = req.params;
    const ownerId = req.user.id;

    // Verify document exists and belongs to user
    const document = await prisma.document.findFirst({
      where: { id, ownerId }
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found or access denied.'
      });
    }

    logger.info(`Deleting document ${id} for user ${ownerId}`);

    // 1. Delete Chroma vectors first
    try {
      await deleteDocumentFromVectorStore(id);
    } catch (chromaErr) {
      logger.error(`Failed to delete vectors from Chroma for document ${id}`, { chromaErr });
      // We continue with database deletion to keep tables clean
    }

    // 2. Delete document (cascades to Chunk records due to relation setup)
    await prisma.document.delete({
      where: { id }
    });

    res.status(200).json({
      success: true,
      message: 'Document and its associated embeddings deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
}
