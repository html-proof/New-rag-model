import prisma from '../config/database.js';
import { retrieveContext } from '../services/retrieval.service.js';
import { generateAnswer } from '../services/gemini.service.js';
import { getCachedData, setCachedData } from '../services/cache.service.js';
import logger from '../utils/logger.js';

/**
 * Handles chat queries with optional Server-Sent Events (SSE) streaming.
 * POST /chat
 */
export async function chat(req, res, next) {
  try {
    const { message, sessionId, stream = true } = req.body;
    const userId = req.user.id;

    if (!message || message.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Message content is required.'
      });
    }

    logger.info(`Received chat message from user ${userId} (session: ${sessionId || 'new'})`);

    // Generate unique cache key based on userId and base64 query representation
    const queryBase64 = Buffer.from(message.toLowerCase().trim()).toString('base64');
    const cacheKey = `cache:chat:${userId}:${queryBase64}`;

    // 1. Check Redis Cache
    const cachedResponse = await getCachedData(cacheKey);

    // 2. Resolve Chat Session
    let session;
    if (sessionId) {
      session = await prisma.chatSession.findFirst({
        where: { id: sessionId, userId }
      });
      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Chat session not found or access denied.'
        });
      }
    } else {
      // Create new session
      session = await prisma.chatSession.create({
        data: {
          title: message.substring(0, 30) + (message.length > 30 ? '...' : ''),
          userId
        }
      });
    }

    // Handle Cache Hit
    if (cachedResponse) {
      logger.info('Cache hit! Returning cached answer.');

      // Save messages in PostgreSQL to preserve history context
      await prisma.$transaction([
        prisma.chatMessage.create({
          data: { sessionId: session.id, role: 'USER', content: message }
        }),
        prisma.chatMessage.create({
          data: { 
            sessionId: session.id, 
            role: 'ASSISTANT', 
            content: cachedResponse.answer, 
            sources: cachedResponse.sources 
          }
        })
      ]);

      if (stream) {
        // Stream back the cached response in one go for SSE consistency
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        res.write(`data: ${JSON.stringify({ type: 'sources', sources: cachedResponse.sources })}\n\n`);
        res.write(`data: ${JSON.stringify({ type: 'content', content: cachedResponse.answer })}\n\n`);
        res.write('data: [DONE]\n\n');
        return res.end();
      } else {
        return res.status(200).json({
          success: true,
          sessionId: session.id,
          answer: cachedResponse.answer,
          sources: cachedResponse.sources
        });
      }
    }

    // 3. Fetch past messages for context window
    const history = await prisma.chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'asc' },
      take: 10 // Last 10 messages
    });

    // 4. Retrieve Grounding Context via Hybrid Search (RRF)
    const contextChunks = await retrieveContext(message, userId);
    
    // Format sources list (remove duplicates by filename + page)
    const sourcesMap = new Map();
    contextChunks.forEach(chunk => {
      const key = `${chunk.metadata.filename}-${chunk.metadata.page}`;
      if (!sourcesMap.has(key)) {
        sourcesMap.set(key, {
          filename: chunk.metadata.filename,
          page: chunk.metadata.page
        });
      }
    });
    const sources = Array.from(sourcesMap.values());

    // 5. Save the User's question to the database
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'USER',
        content: message
      }
    });

    if (stream) {
      // Configure SSE Headers
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      // Send citation metadata first
      res.write(`data: ${JSON.stringify({ type: 'sources', sources })}\n\n`);

      let fullAnswer = '';
      
      // Invoke Gemini SDK streaming response
      await generateAnswer({
        question: message,
        contextChunks,
        history,
        stream: true,
        onChunk: (textChunk) => {
          fullAnswer += textChunk;
          res.write(`data: ${JSON.stringify({ type: 'content', content: textChunk })}\n\n`);
        }
      });

      // Save Gemini's answer to Postgres
      await prisma.chatMessage.create({
        data: {
          sessionId: session.id,
          role: 'ASSISTANT',
          content: fullAnswer,
          sources: sources
        }
      });

      // Cache the completed answer
      await setCachedData(cacheKey, { answer: fullAnswer, sources }, 3600);

      // Signal stream completion
      res.write('data: [DONE]\n\n');
      res.end();
    } else {
      // Invoke Gemini SDK standard blocking response
      const answer = await generateAnswer({
        question: message,
        contextChunks,
        history,
        stream: false
      });

      // Save Assistant's answer to Postgres
      await prisma.chatMessage.create({
        data: {
          sessionId: session.id,
          role: 'ASSISTANT',
          content: answer,
          sources: sources
        }
      });

      // Cache the completed answer
      await setCachedData(cacheKey, { answer, sources }, 3600);

      res.status(200).json({
        success: true,
        sessionId: session.id,
        answer,
        sources
      });
    }
  } catch (error) {
    logger.error('Error occurred in chat controller', { error });
    next(error);
  }
}

/**
 * Lists all chat sessions for the user.
 * GET /chat/sessions
 */
export async function listSessions(req, res, next) {
  try {
    const userId = req.user.id;
    const sessions = await prisma.chatSession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' }
    });
    res.status(200).json({ success: true, sessions });
  } catch (error) {
    next(error);
  }
}

/**
 * Gets messages for a specific session.
 * GET /chat/sessions/:sessionId/messages
 */
export async function getSessionMessages(req, res, next) {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // Verify session ownership
    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, userId }
    });

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found or access denied.' });
    }

    const messages = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' }
    });

    res.status(200).json({ success: true, messages });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes a session and its cascading messages.
 * DELETE /chat/sessions/:sessionId
 */
export async function deleteSession(req, res, next) {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // Verify ownership
    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, userId }
    });

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found or access denied.' });
    }

    await prisma.chatSession.delete({
      where: { id: sessionId }
    });

    res.status(200).json({ success: true, message: 'Session and message history deleted successfully.' });
  } catch (error) {
    next(error);
  }
}
