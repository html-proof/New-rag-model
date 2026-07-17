import { create } from 'zustand';
import api from '../services/api.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Source {
  filename: string;
  page: number;
}

interface Message {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  sources?: Source[];
  createdAt?: string;
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatState {
  sessions: ChatSession[];
  messages: Message[];
  activeSessionId: string | null;
  isLoadingSessions: boolean;
  isLoadingMessages: boolean;
  isStreaming: boolean;
  abortController: AbortController | null;
  error: string | null;

  fetchSessions: () => Promise<void>;
  selectSession: (sessionId: string) => Promise<void>;
  createNewSession: () => void;
  deleteSession: (sessionId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  stopStreaming: () => void;
  clearError: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  messages: [],
  activeSessionId: null,
  isLoadingSessions: false,
  isLoadingMessages: false,
  isStreaming: false,
  abortController: null,
  error: null,

  fetchSessions: async () => {
    set({ isLoadingSessions: true });
    try {
      // In a full implementation, we fetch previous sessions.
      // If endpoint is not fully ready, default to empty array
      const response = await api.get('/chat/sessions').catch(() => ({ data: { sessions: [] } }));
      set({ sessions: response.data.sessions || [], isLoadingSessions: false });
    } catch (err: any) {
      set({ isLoadingSessions: false });
    }
  },

  selectSession: async (sessionId) => {
    set({ activeSessionId: sessionId, isLoadingMessages: true, messages: [], error: null });
    try {
      // In a full implementation, we fetch messages for session
      const response = await api.get(`/chat/sessions/${sessionId}/messages`).catch(() => ({ data: { messages: [] } }));
      set({ messages: response.data.messages || [], isLoadingMessages: false });
    } catch (err: any) {
      set({ isLoadingMessages: false, error: 'Failed to load conversation messages.' });
    }
  },

  createNewSession: () => {
    set({ activeSessionId: null, messages: [], error: null });
  },

  deleteSession: async (sessionId) => {
    try {
      await api.delete(`/chat/sessions/${sessionId}`).catch(() => {});
      set((state) => {
        const filtered = state.sessions.filter((s) => s.id !== sessionId);
        const nextActive = state.activeSessionId === sessionId ? null : state.activeSessionId;
        return {
          sessions: filtered,
          activeSessionId: nextActive,
          messages: nextActive === null ? [] : state.messages,
        };
      });
    } catch (err) {
      set({ error: 'Failed to delete chat session.' });
    }
  },

  sendMessage: async (messageText) => {
    const { activeSessionId, isStreaming } = get();
    if (isStreaming || !messageText.trim()) return;

    // 1. Add Optimistic User Message
    const userMessage: Message = {
      id: Math.random().toString(),
      role: 'USER',
      content: messageText,
      createdAt: new Date().toISOString(),
    };

    // 2. Add Placeholders for AI Streaming Message
    const assistantMessageId = 'assistant-placeholder-' + Math.random().toString();
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'ASSISTANT',
      content: '',
      sources: [],
      createdAt: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, userMessage, assistantMessage],
      isStreaming: true,
      error: null,
    }));

    const token = localStorage.getItem('rag_token');
    const controller = new AbortController();
    set({ abortController: controller });

    try {
      // Use standard fetch to read SSE body stream
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: messageText,
          sessionId: activeSessionId,
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to establish stream connection.');
      }

      if (!response.body) {
        throw new Error('Readable stream not supported by server response.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        // Save the last partial line back to the buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          const cleaned = line.trim();
          if (!cleaned || !cleaned.startsWith('data: ')) continue;

          const dataStr = cleaned.slice(6).trim();
          if (dataStr === '[DONE]') {
            break;
          }

          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.type === 'sources') {
              // Capture citations
              set((state) => ({
                messages: state.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, sources: parsed.sources } : m
                ),
              }));
            } else if (parsed.type === 'content') {
              // Append tokens
              set((state) => ({
                messages: state.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, content: m.content + parsed.content } : m
                ),
              }));
            }
          } catch (jsonErr) {
            console.warn('Could not parse SSE token chunk', { line, jsonErr });
          }
        }
      }

      // Finish streaming, sync active session if it was a new session
      // For simplicity, we can fetch sessions to get the new session ID
      // If we don't have activeSessionId, we fetch sessions list and set the latest one as active
      if (!activeSessionId) {
        const responseSessions = await api.get('/chat/sessions').catch(() => ({ data: { sessions: [] } }));
        const sessions = responseSessions.data.sessions || [];
        if (sessions.length > 0) {
          // Set the first session as active (which represents the most recently updated session)
          set({ sessions, activeSessionId: sessions[0].id });
        }
      } else {
        // Refresh sessions list to update titles/times
        const responseSessions = await api.get('/chat/sessions').catch(() => ({ data: { sessions: [] } }));
        set({ sessions: responseSessions.data.sessions || [] });
      }

      set({ isStreaming: false, abortController: null });
    } catch (err: any) {
      if (err.name === 'AbortError') {
        logger.info('Chat stream aborted by user');
      } else {
        set({ error: err.message || 'An error occurred during chat completion.' });
      }
      
      // Remove optimistic helper if it remains completely empty
      set((state) => {
        const target = state.messages.find((m) => m.id === assistantMessageId);
        if (target && !target.content) {
          return {
            messages: state.messages.filter((m) => m.id !== assistantMessageId),
            isStreaming: false,
            abortController: null,
          };
        }
        return { isStreaming: false, abortController: null };
      });
    }
  },

  stopStreaming: () => {
    const { abortController } = get();
    if (abortController) {
      abortController.abort();
      set({ isStreaming: false, abortController: null });
    }
  },

  clearError: () => set({ error: null }),
}));

// Setup helper logger
const logger = {
  info: (msg: string) => console.log(`[ChatStore] ${msg}`),
};
