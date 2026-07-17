import ai from '../config/gemini.js';
import logger from '../utils/logger.js';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// System prompt defining strict grounding rules to eliminate hallucinations
const SYSTEM_INSTRUCTION = `You are a helpful AI assistant.
Your task is to answer the user's question using ONLY the provided context.
Do not hallucinate. Do not use any outside knowledge.
If the answer cannot be found in the provided context, you must reply exactly with:
"I couldn't find that information."

-------------------
Context:
{context}
-------------------`;

/**
 * Generates an answer using Gemini 2.5 Flash, supporting standard or streaming responses.
 * 
 * @param {object} params
 * @param {string} params.question - Current user question
 * @param {Array<object>} params.contextChunks - Retrieved context chunks from retrieval service
 * @param {Array<object>} params.history - Historical messages from database
 * @param {boolean} params.stream - Whether to stream the response
 * @param {Function} [params.onChunk] - Callback for streaming chunks
 * @returns {Promise<string>} The complete answer string
 */
export async function generateAnswer({ question, contextChunks, history = [], stream = false, onChunk = null }) {
  try {
    // 1. Build the context string
    const contextString = contextChunks.map((chunk, index) => {
      const sourceInfo = `Source [${index + 1}]: ${chunk.metadata.filename} (Page ${chunk.metadata.page})`;
      return `${sourceInfo}\nContent:\n${chunk.content}\n`;
    }).join('\n====================\n\n');

    // 2. Format system instruction with context
    const formattedSystemInstruction = SYSTEM_INSTRUCTION.replace('{context}', contextString);

    // 3. Map conversation history for Gemini API (database USER/ASSISTANT -> API user/model)
    const contents = [];
    
    // Take the last 10 messages of history to avoid context window blowup and token costs
    const recentHistory = history.slice(-10);
    
    recentHistory.forEach((msg) => {
      contents.push({
        role: msg.role === 'USER' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      });
    });

    // Append current user message with explicit formatting
    contents.push({
      role: 'user',
      parts: [{ text: question }]
    });

    logger.info(`Sending generation request to Gemini model: ${GEMINI_MODEL}`);

    if (stream) {
      if (!onChunk) {
        throw new Error('Streaming requested but onChunk callback not provided');
      }

      // Call streaming API
      const responseStream = await ai.models.generateContentStream({
        model: GEMINI_MODEL,
        contents: contents,
        config: {
          systemInstruction: formattedSystemInstruction,
          temperature: 0.1, // Low temperature for highly grounded answers
        }
      });

      let fullAnswer = '';
      for await (const chunk of responseStream) {
        const text = chunk.text || '';
        fullAnswer += text;
        onChunk(text);
      }

      return fullAnswer;
    } else {
      // Call standard API
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: contents,
        config: {
          systemInstruction: formattedSystemInstruction,
          temperature: 0.1,
        }
      });

      const answer = response.text || '';
      return answer;
    }
  } catch (error) {
    logger.error('Error generating answer from Gemini API', { error });
    throw error;
  }
}
