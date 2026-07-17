import logger from '../utils/logger.js';

/**
 * Parses raw text/markdown buffers.
 * 
 * @param {Buffer} buffer - File buffer
 * @returns {Promise<Array<{ pageNumber: number, text: string }>>}
 */
export async function parseText(buffer) {
  try {
    const text = buffer.toString('utf-8');
    return [
      {
        pageNumber: 1,
        text,
      }
    ];
  } catch (error) {
    logger.error('Failed to parse text document', { error });
    throw new Error(`Text parsing failed: ${error.message}`);
  }
}
