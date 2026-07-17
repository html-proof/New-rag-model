import { countTokens, splitIntoSentences } from '../utils/tokenizer.js';
import logger from '../utils/logger.js';

/**
 * Splits extracted pages into structured text chunks using a sliding window.
 * Respects sentence boundaries to prevent broken thoughts.
 * 
 * @param {Array<{ pageNumber: number, text: string }>} pages - Extracted text page-by-page
 * @param {number} chunkSize - Max tokens per chunk
 * @param {number} chunkOverlap - Overlap tokens between consecutive chunks
 * @returns {Array<{ content: string, pageNumber: number, chunkIndex: number }>}
 */
export function generateChunks(pages, chunkSize = 1000, chunkOverlap = 200) {
  const chunks = [];
  let chunkIndex = 0;

  for (const page of pages) {
    if (!page.text || page.text.trim() === '') continue;

    const sentences = splitIntoSentences(page.text);
    let currentChunkSentences = [];
    let currentChunkTokens = 0;

    for (const sentence of sentences) {
      const sentenceText = sentence.trim();
      if (sentenceText === '') continue;

      const sentenceTokens = countTokens(sentenceText);
      
      // Edge Case: If a single sentence is larger than chunkSize, we split it by words
      if (sentenceTokens > chunkSize) {
        if (currentChunkSentences.length > 0) {
          chunks.push({
            content: currentChunkSentences.join(' '),
            pageNumber: page.pageNumber,
            chunkIndex: chunkIndex++
          });
          currentChunkSentences = [];
          currentChunkTokens = 0;
        }

        const words = sentenceText.split(/\s+/);
        let wordChunk = [];
        let wordChunkTokens = 0;

        for (const word of words) {
          const wordTokens = countTokens(word);
          if (wordChunkTokens + wordTokens > chunkSize) {
            chunks.push({
              content: wordChunk.join(' '),
              pageNumber: page.pageNumber,
              chunkIndex: chunkIndex++
            });

            // Calculate word-level overlap
            const overlapWords = [];
            let overlapTokens = 0;
            for (let i = wordChunk.length - 1; i >= 0; i--) {
              const t = countTokens(wordChunk[i]);
              if (overlapTokens + t <= chunkOverlap) {
                overlapWords.unshift(wordChunk[i]);
                overlapTokens += t;
              } else {
                break;
              }
            }
            wordChunk = [...overlapWords, word];
            wordChunkTokens = overlapTokens + wordTokens;
          } else {
            wordChunk.push(word);
            wordChunkTokens += wordTokens;
          }
        }
        
        if (wordChunk.length > 0) {
          currentChunkSentences.push(wordChunk.join(' '));
          currentChunkTokens = wordChunkTokens;
        }
        continue;
      }

      // Standard sliding window logic
      if (currentChunkTokens + sentenceTokens > chunkSize) {
        chunks.push({
          content: currentChunkSentences.join(' '),
          pageNumber: page.pageNumber,
          chunkIndex: chunkIndex++
        });

        // Compute sentence-level overlap
        const overlapSentences = [];
        let overlapTokens = 0;
        for (let i = currentChunkSentences.length - 1; i >= 0; i--) {
          const t = countTokens(currentChunkSentences[i]);
          if (overlapTokens + t <= chunkOverlap) {
            overlapSentences.unshift(currentChunkSentences[i]);
            overlapTokens += t;
          } else {
            break;
          }
        }

        currentChunkSentences = [...overlapSentences, sentenceText];
        currentChunkTokens = overlapTokens + sentenceTokens;
      } else {
        currentChunkSentences.push(sentenceText);
        currentChunkTokens += sentenceTokens;
      }
    }

    // Flush remaining sentences for the page
    if (currentChunkSentences.length > 0) {
      chunks.push({
        content: currentChunkSentences.join(' '),
        pageNumber: page.pageNumber,
        chunkIndex: chunkIndex++
      });
    }
  }

  logger.info(`Generated ${chunks.length} chunks from document`);
  return chunks;
}
