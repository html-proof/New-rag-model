import { GoogleGenAI } from '@google/genai';
import logger from '../utils/logger.js';

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey || apiKey === 'YOUR_NEW_API_KEY') {
  logger.error('GEMINI_API_KEY is not configured. Gemini requests will fail.');
}

const ai = new GoogleGenAI({
  apiKey: apiKey || '',
});

export default ai;
