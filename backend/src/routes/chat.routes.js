import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { 
  chat, 
  listSessions, 
  getSessionMessages, 
  deleteSession 
} from '../controllers/chat.controller.js';
import authMiddleware from '../middleware/auth.js';

const router = Router();

// Rate limiter specifically for AI queries: max 30 questions per 15 minutes
const chatRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: {
    success: false,
    message: 'Too many queries from this IP address. Please try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Main query endpoint
router.post('/', authMiddleware, chatRateLimiter, chat);

// Conversation Thread Ingresses
router.get('/sessions', authMiddleware, listSessions);
router.get('/sessions/:sessionId/messages', authMiddleware, getSessionMessages);
router.delete('/sessions/:sessionId', authMiddleware, deleteSession);

export default router;
