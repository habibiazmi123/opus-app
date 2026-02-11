import { create } from 'zustand';
import type { User } from '@viralclip/shared';
import Cookies from 'js-cookie';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  // Initialize from cookie if available (client-side only)
  token: typeof window !== 'undefined' ? Cookies.get('accessToken') || null : null,
  isAuthenticated: typeof window !== 'undefined' ? !!Cookies.get('accessToken') : false,

  setAuth: (user, token) => {
    // Set cookie with 7 day expiry
    Cookies.set('accessToken', token, { expires: 7, secure: window.location.protocol === 'https:' });
    localStorage.setItem('accessToken', token); // Keep localStorage as backup/legacy
    set({ user, token, isAuthenticated: true });
  },

  clearAuth: () => {
    Cookies.remove('accessToken');
    localStorage.removeItem('accessToken');
    set({ user: null, token: null, isAuthenticated: false });
  },

  setUser: (user) => {
    set({ user });
  },
}));
