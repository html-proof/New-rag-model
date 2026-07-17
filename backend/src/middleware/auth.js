import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';
import logger from '../utils/logger.js';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey123';

/**
 * Middleware to authenticate requests via JWT.
 * Attaches the authenticated user details to `req.user`.
 */
export default async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access token missing or invalid. Format: Bearer <token>',
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    // Fetch user from database to ensure they still exist
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user associated with this token no longer exists.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.warn('Authentication token verification failed', { error: error.message });
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}
