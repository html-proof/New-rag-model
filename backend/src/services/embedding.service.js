import ai from '../config/gemini.js';
import logger from '../utils/logger.js';

const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-004';

/**
 * Executes a function with exponential backoff retry logic.
 * Specifically handles 429 Rate Limits and 5xx Transient server errors.
 * 
 * @param {Function} fn - Async function to run
 * @param {number} maxRetries - Maximum retries
 * @param {number} initialDelay - Initial delay in milliseconds
 */
async function retryWithBackoff(fn, maxRetries = 5, initialDelay = 1000) {
  let delay = initialDelay;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      const errorMsg = error.message || '';
      const status = error.status || error.statusCode || 0;
      
      const isRateLimit = status === 429 || errorMsg.includes('429') || errorMsg.toLowerCase().includes('quota');
      const isTransient = status >= 500 || errorMsg.includes('500') || error.code === 'ECONNRESET';

      if ((isRateLimit || isTransient) && i < maxRetries - 1) {
        logger.warn(`Gemini Embedding API call failed. Retrying in ${delay}ms (Attempt ${i + 1}/${maxRetries})`, {
          error: errorMsg
        });
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2; // Exponential backoff
      } else {
        throw error;
      }
    }
  }
}

/**
 * Generates an embedding vector for the provided text.
 * 
 * @param {string} text - The input chunk text
 * @returns {Promise<Array<number>>} The 3072-dimension embedding vector
 */
export async function getEmbedding(text) {
  if (!text || text.trim() === '') {
    throw new Error('Cannot embed empty text');
  }

  return retryWithBackoff(async () => {
    const response = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text,
    });

    let vector = null;
    if (response && response.embedding && response.embedding.values) {
      vector = response.embedding.values;
    } else if (response && response.embeddings && response.embeddings[0] && response.embeddings[0].values) {
      vector = response.embeddings[0].values;
    }

    if (!vector) {
      throw new Error('Gemini API returned an invalid embedding response');
    }

    return vector;
  });
}

/**
 * Generates embeddings in batch for multiple texts.
 * 
 * @param {Array<string>} texts - The input chunk texts
 * @returns {Promise<Array<Array<number>>>} List of embedding vectors
 */
export async function getEmbeddingsBatch(texts) {
  if (!texts || texts.length === 0) return [];
  
  // Note: `@google/genai` supports batch embedding directly by passing an array of strings in contents.
  return retryWithBackoff(async () => {
    const response = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: texts,
    });

    // Check if the response contains multiple embeddings
    if (response && response.embeddings && Array.isArray(response.embeddings)) {
      return response.embeddings.map(e => e.values);
    } else if (response && response.embedding && response.embedding.values) {
      // If it returned a single embedding because array had 1 item
      return [response.embedding.values];
    } else {
      throw new Error('Gemini API returned an invalid batch embedding response');
    }
  });
}
