/**
 * Quickcrate Express — Auth Store (Zustand + Immer)
 *
 * Single source of truth for authentication state.
 *
 * Why Zustand over Redux Toolkit?
 * ✅  No boilerplate (no slices, reducers, dispatch)
 * ✅  Immer middleware for safe mutation syntax
 * ✅  Tiny bundle (~1kb)
 * ✅  Works great with React Native and TypeScript
 * ✅  Easy to extend with middleware (persist, devtools, etc.)
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { UserProfile, UserRole } from '@api/types';
import {
  getSecureItem,
  setSecureItem,
  clearAllSecureItems,
} from '@utils/secureStorage';
import { extractRole, isTokenExpired } from '@utils/tokenUtils';

// ─── State Shape ──────────────────────────────────────────────

interface AuthState {
  /** Has the app finished checking stored credentials */
  isHydrated: boolean;
  /** True when a login/refresh operation is in flight */
  isLoading: boolean;
  isAuthenticated: boolean;

  accessToken: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  role: UserRole | null;
}

// ─── Action Shape ─────────────────────────────────────────────

interface AuthActions {
  /**
   * Call after a successful login / register / token refresh response.
   * Persists tokens to Keychain and updates the in-memory store.
   */
  setAuth: (payload: {
    accessToken: string;
    refreshToken: string;
    user: UserProfile;
  }) => Promise<void>;

  /** Patch the user profile (e.g. after /auth/me refresh) */
  updateUser: (partial: Partial<UserProfile>) => void;

  setLoading: (loading: boolean) => void;

  /**
   * Full logout: clears Keychain + resets store.
   * Called on user action or token refresh failure.
   */
  logout: () => Promise<void>;

  /**
   * Called once on app boot. Reads tokens from Keychain,
   * validates expiry, and rehydrates the store.
   * Implemented fully in Phase 2.
   */
  hydrate: () => Promise<void>;
}

type AuthStore = AuthState & AuthActions;

// ─── Store ────────────────────────────────────────────────────

export const useAuthStore = create<AuthStore>()(
  immer((set, _get) => ({
    // ── Initial State ────────────────────────────────────────
    isHydrated: false,
    isLoading: false,
    isAuthenticated: false,
    accessToken: null,
    refreshToken: null,
    user: null,
    role: null,

    // ── Actions ──────────────────────────────────────────────

    setAuth: async ({ accessToken, refreshToken, user }) => {
      // Try extracting from JWT first; fall back to user.userType from the API response
      const role = extractRole(accessToken) ?? (user.userType as UserRole | undefined) ?? null;
      if (!role) throw new Error('[AuthStore] Token missing role claim');

      // Persist to Keychain
      await Promise.all([
        setSecureItem('accessToken', accessToken),
        setSecureItem('refreshToken', refreshToken),
        setSecureItem('userProfile', JSON.stringify(user)),
      ]);

      set((state) => {
        state.isAuthenticated = true;
        state.accessToken = accessToken;
        state.refreshToken = refreshToken;
        state.user = user;
        state.role = role;
        state.isLoading = false;
        state.isHydrated = true;
      });
    },

    updateUser: (partial) => {
      set((state) => {
        if (state.user) {
          Object.assign(state.user, partial);
        }
      });
    },

    setLoading: (loading) => {
      set((state) => {
        state.isLoading = loading;
      });
    },

    logout: async () => {
      await clearAllSecureItems();
      set((state) => {
        state.isAuthenticated = false;
        state.accessToken = null;
        state.refreshToken = null;
        state.user = null;
        state.role = null;
        state.isLoading = false;
      });
    },

    hydrate: async () => {
      /**
       * Phase 1 stub — just marks as hydrated so the app can render.
       *
       * Phase 2 will implement:
       *   1. Read accessToken + refreshToken from Keychain
       *   2. If accessToken valid → restore session
       *   3. If accessToken expired but refreshToken valid → refresh
       *   4. If both invalid/missing → stay on Login
       */
      try {
        const storedToken = await getSecureItem('accessToken');
        const storedRefresh = await getSecureItem('refreshToken');
        const storedUser = await getSecureItem('userProfile');

        if (storedToken && !isTokenExpired(storedToken) && storedUser) {
          const user: UserProfile = JSON.parse(storedUser);
          const role = extractRole(storedToken);

          // Only restore session if phone is verified — otherwise force re-login
          if (role && user.isPhoneVerified) {
            set((state) => {
              state.isAuthenticated = true;
              state.accessToken = storedToken;
              state.refreshToken = storedRefresh;
              state.user = user;
              state.role = role;
            });
          }
        }
      } catch (err) {
        console.warn('[AuthStore] Hydration failed:', err);
      } finally {
        set((state) => {
          state.isHydrated = true;
          state.isLoading = false;
        });
      }
    },
  })),
);
