import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserInfo } from '@/types/api';

interface AuthState {
  // Tokens
  accessToken: string | null;
  refreshToken: string | null;

  // User info
  user: UserInfo | null;
  permissions: string[];

  // Status
  isAuthenticated: boolean;
  isInitialized: boolean;

  // Actions
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: UserInfo) => void;
  login: (accessToken: string, refreshToken: string, user: UserInfo) => void;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
  setInitialized: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      accessToken: null,
      refreshToken: null,
      user: null,
      permissions: [],
      isAuthenticated: false,
      isInitialized: false,

      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken }),

      setUser: (user) =>
        set({ user, permissions: user.permissions || [] }),

      login: (accessToken, refreshToken, user) =>
        set({
          accessToken,
          refreshToken,
          user,
          permissions: user.permissions || [],
          isAuthenticated: true,
          isInitialized: true,
        }),

      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          permissions: [],
          isAuthenticated: false,
          isInitialized: true,
        }),

      hasPermission: (permission) => {
        const { permissions, user } = get();
        if (user?.isSuperAdmin) return true;
        return permissions.includes(permission) || permissions.includes('*:*');
      },

      setInitialized: () => set({ isInitialized: true }),
    }),
    {
      name: 'smarthub-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        permissions: state.permissions,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
