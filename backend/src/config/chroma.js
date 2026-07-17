import { ChromaClient } from 'chromadb';
import logger from '../utils/logger.js';

const chromaUrl = process.env.CHROMA_URL || 'http://localhost:8000';

logger.info(`Initializing ChromaDB client at: ${chromaUrl}`);

const chromaClient = new ChromaClient({
  path: chromaUrl,
});

export default chromaClient;
