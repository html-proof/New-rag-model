import { Router } from 'express';
import { uploadDocument, listDocuments, deleteDocument } from '../controllers/upload.controller.js';
import authMiddleware from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = Router();

// Apply auth middleware to protect all document-related routes
router.use(authMiddleware);

// POST /upload - Ingest file
router.post('/', upload.single('file'), uploadDocument);

// GET /documents - List user files
router.get('/', listDocuments);

// DELETE /documents/:id - Purge file
router.delete('/:id', deleteDocument);

export default router;
