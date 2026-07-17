/**
 * Approximates the token count of a given text.
 * A standard approximation for English is 1 token ≈ 4 characters, or 1 word ≈ 1.3 tokens (words / 0.75).
 * 
 * @param {string} text 
 * @returns {number}
 */
export function countTokens(text) {
  if (!text) return 0;
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  
  const words = trimmed.split(/\s+/).length;
  // 1 word = 1.33 tokens
  const tokenEstimate = Math.ceil(words * 1.33);
  return tokenEstimate;
}

/**
 * Splits text into paragraphs or sentences.
 * Used by the chunking service.
 */
export function splitIntoSentences(text) {
  if (!text) return [];
  // Split on periods, exclamation marks, question marks followed by space or newline
  return text.split(/(?<=[.!?])\s+/);
}
