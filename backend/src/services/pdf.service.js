import pdfParse from 'pdf-parse';
import logger from '../utils/logger.js';

/**
 * Parses a PDF buffer and extracts text, mapping it page-by-page.
 * 
 * @param {Buffer} buffer - PDF file buffer
 * @returns {Promise<Array<{ pageNumber: number, text: string }>>}
 */
export async function parsePdf(buffer) {
  const pages = [];
  
  // Custom pagerender to capture text per page index
  const options = {
    pagerender: async (pageData) => {
      try {
        const textContent = await pageData.getTextContent();
        let lastY = -1;
        let pageText = '';
        
        for (const item of textContent.items) {
          if (lastY !== item.transform[5] && lastY !== -1) {
            pageText += '\n';
          }
          pageText += item.str;
          lastY = item.transform[5];
        }

        pages.push({
          pageNumber: pageData.pageIndex + 1,
          text: pageText,
        });
        
        return pageText;
      } catch (err) {
        logger.error(`Error rendering page ${pageData.pageIndex + 1} during PDF parse`, { err });
        return '';
      }
    }
  };

  try {
    const data = await pdfParse(buffer, options);
    
    // Sort pages by pageNumber to guarantee order (since async pagerender might resolve out of order)
    pages.sort((a, b) => a.pageNumber - b.pageNumber);
    
    // If for some reason pages wasn't populated but we got data, fallback to single page block
    if (pages.length === 0 && data.text) {
      logger.warn('Page-by-page PDF extraction yielded no items. Falling back to single-page mapping.');
      pages.push({
        pageNumber: 1,
        text: data.text,
      });
    }

    return pages;
  } catch (error) {
    logger.error('Failed to parse PDF document', { error });
    throw new Error(`PDF Parsing failed: ${error.message}`);
  }
}
