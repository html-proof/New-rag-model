import mammoth from 'mammoth';
import logger from '../utils/logger.js';

/**
 * Parses a DOCX buffer and extracts raw text.
 * Since Word documents do not have absolute pages, we map it to page 1.
 * 
 * @param {Buffer} buffer - DOCX file buffer
 * @returns {Promise<Array<{ pageNumber: number, text: string }>>}
 */
export async function parseDocx(buffer) {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return [
      {
        pageNumber: 1,
        text: result.value || '',
      }
    ];
  } catch (error) {
    logger.error('Failed to parse DOCX document', { error });
    throw new Error(`DOCX Parsing failed: ${error.message}`);
  }
}
