import 'dotenv/config';
import { countTokens } from '../src/utils/tokenizer.js';
import { generateChunks } from '../src/services/chunk.service.js';
import { generateAnswer } from '../src/services/gemini.service.js';
import logger from '../src/utils/logger.js';

/**
 * Runs a suite of mock tests to verify text processing and LLM grounding.
 */
async function runTests() {
  logger.info('=== Starting RAG Backend verification tests ===');

  // Test 1: Tokenizer check
  const sentence = "Node.js RAG backend powered by Gemini 2.5 Flash is highly scalable.";
  const estTokens = countTokens(sentence);
  logger.info(`[Test 1] Tokenizer: "${sentence}" => approx ${estTokens} tokens.`);

  // Test 2: Chunking check
  const textBody = [
    "Google released Gemini 2.5 Flash as their high-speed, cost-effective multimodal model.",
    "It excels at quick tasks like text extraction, summarization, and retrieval-augmented generation.",
    "This backend architecture uses a sentence-boundary sliding window algorithm to ensure chunks preserve coherence.",
    "By maintaining overlaps, RAG contexts preserve the beginning and end of paragraphs without losing sentences."
  ].join('\n\n');

  logger.info('[Test 2] Chunking: Parsing sample text with a tiny chunk size (30 tokens, 10 overlap)...');
  const chunks = generateChunks([{ pageNumber: 1, text: textBody }], 30, 10);
  
  chunks.forEach((chunk, index) => {
    logger.info(`Chunk #${index + 1} (Page ${chunk.pageNumber}): "${chunk.content}"`);
  });

  // Test 3 & 4: API Grounding check
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== 'YOUR_NEW_API_KEY' && apiKey.trim() !== '') {
    logger.info('[Test 3] Live Gemini API: Requesting grounded answer for "What is Gemini 2.5 Flash?"');
    
    const context = [
      {
        content: "Google Gemini 2.5 Flash is a lightweight, high-performance generative AI model optimized for speed, cost, and efficiency in multimodal RAG applications.",
        metadata: { filename: "tech_spec.pdf", page: 2 }
      },
      {
        content: "ChromaDB acts as our vector database while Postgres handles document metadata.",
        metadata: { filename: "architecture.md", page: 1 }
      }
    ];

    try {
      const answer = await generateAnswer({
        question: "What is Gemini 2.5 Flash?",
        contextChunks: context,
        history: [],
        stream: false
      });
      logger.info(`[Test 3] Answer: "${answer}"`);

      logger.info('[Test 4] Grounding Check: Requesting ungrounded question "Who founded Google?"');
      const groundedAnswer = await generateAnswer({
        question: "Who founded Google?",
        contextChunks: context,
        history: [],
        stream: false
      });
      logger.info(`[Test 4] Answer: "${groundedAnswer}" (Should output: "I couldn't find that information.")`);

    } catch (apiError) {
      logger.error('[API Test Error] Live Gemini API call failed', { error: apiError.message });
    }
  } else {
    logger.warn('[API Test Skipped] Please add your GEMINI_API_KEY to backend/.env to run LLM grounding tests.');
  }

  logger.info('=== Verification tests complete ===');
}

runTests().catch(err => {
  logger.error('Tests terminated abruptly', { err });
});
