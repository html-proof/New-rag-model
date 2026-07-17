import chromaClient from '../config/chroma.js';
import logger from '../utils/logger.js';

const COLLECTION_NAME = process.env.CHROMA_COLLECTION || 'documents';

/**
 * Gets the active Chroma collection, creating it with Cosine similarity space if absent.
 */
async function getOrCreateCollection() {
  try {
    return await chromaClient.getOrCreateCollection({
      name: COLLECTION_NAME,
      metadata: { "hnsw:space": "cosine" } // Use Cosine similarity for better text comparison
    });
  } catch (error) {
    logger.error('Failed to get or create Chroma collection', { error });
    throw error;
  }
}

/**
 * Indexes chunks in the Chroma vector store.
 * 
 * @param {Array<{ id: string, content: string, pageNumber: number, chunkIndex: number }>} chunks 
 * @param {Array<Array<number>>} embeddings 
 * @param {object} metadataBase - { documentId, filename, ownerId }
 */
export async function addChunksToVectorStore(chunks, embeddings, metadataBase) {
  try {
    const collection = await getOrCreateCollection();
    
    const ids = [];
    const metadatas = [];
    const documents = [];
    const vectors = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = embeddings[i];
      
      ids.push(chunk.id);
      vectors.push(embedding);
      documents.push(chunk.content);
      
      metadatas.push({
        documentId: metadataBase.documentId,
        filename: metadataBase.filename,
        page: chunk.pageNumber || 1,
        chunk: chunk.chunkIndex,
        owner: metadataBase.ownerId,
        createdAt: new Date().toISOString()
      });
    }

    await collection.add({
      ids,
      embeddings: vectors,
      metadatas,
      documents
    });

    logger.info(`Successfully added ${chunks.length} chunks to Chroma vector store`, {
      documentId: metadataBase.documentId,
      ownerId: metadataBase.ownerId
    });
  } catch (error) {
    logger.error('Error adding chunks to Chroma vector store', { error, documentId: metadataBase.documentId });
    throw error;
  }
}

/**
 * Queries the vector database for similar chunks, isolating by ownerId.
 * 
 * @param {Array<number>} queryEmbedding - The embedding of the user's question
 * @param {string} ownerId - Current authenticated user ID
 * @param {number} topK - Limit of chunks to retrieve
 * @returns {Promise<Array<{ id: string, score: number, content: string, metadata: object }>>}
 */
export async function queryVectorStore(queryEmbedding, ownerId, topK = 5) {
  try {
    const collection = await getOrCreateCollection();
    
    const response = await collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: topK,
      where: { owner: ownerId } // Restrict search to document chunks belonging to this user
    });

    const results = [];
    if (response && response.ids && response.ids[0]) {
      for (let i = 0; i < response.ids[0].length; i++) {
        results.push({
          id: response.ids[0][i],
          // distances in chroma cosine space are distance (1 - cos_similarity)
          // a lower distance means more similar
          score: response.distances ? response.distances[0][i] : 1.0,
          content: response.documents ? response.documents[0][i] : '',
          metadata: response.metadatas ? response.metadatas[0][i] : {}
        });
      }
    }

    return results;
  } catch (error) {
    logger.error('Error querying Chroma vector store', { error, ownerId });
    throw error;
  }
}

/**
 * Deletes all chunks associated with a specific document.
 * 
 * @param {string} documentId 
 */
export async function deleteDocumentFromVectorStore(documentId) {
  try {
    const collection = await getOrCreateCollection();
    await collection.delete({
      where: { documentId: documentId }
    });
    logger.info(`Deleted Chroma vectors for document: ${documentId}`);
  } catch (error) {
    logger.error('Error deleting document from Chroma vector store', { error, documentId });
    throw error;
  }
}
