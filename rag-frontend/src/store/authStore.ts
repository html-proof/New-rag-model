import { create } from 'zustand';
import api from '../services/api.js';

interface User {
  id: string;
  email: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  clearError: () => void;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  initialize: () => {
    const token = localStorage.getItem('rag_token');
    const userStr = localStorage.getItem('rag_user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ token, user, isAuthenticated: true });
      } catch (e) {
        // Corrupted localStorage data
        localStorage.removeItem('rag_token');
        localStorage.removeItem('rag_user');
      }
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('rag_token', token);
      localStorage.setItem('rag_user', JSON.stringify(user));
      
      set({ token, user, isAuthenticated: true, isLoading: false });
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Login failed. Invalid credentials.';
      set({ error: errorMsg, isLoading: false });
      return false;
    }
  },

  signup: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/auth/signup', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('rag_token', token);
      localStorage.setItem('rag_user', JSON.stringify(user));
      
      set({ token, user, isAuthenticated: true, isLoading: false });
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Signup failed. Email may already be in use.';
      set({ error: errorMsg, isLoading: false });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('rag_token');
    localStorage.removeItem('rag_user');
    set({ token: null, user: null, isAuthenticated: false });
  },

  clearError: () => set({ error: null }),
}));
