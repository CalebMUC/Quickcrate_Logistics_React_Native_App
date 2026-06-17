/**
 * Quickcrate Express — useAuth Hook
 *
 * A thin, ergonomic wrapper around the auth store.
 * Components import this instead of reaching into the store directly,
 * keeping them decoupled from the store implementation.
 */

import { useCallback } from 'react';
import { useAuthStore } from '@store/authStore';
import { AuthResponse } from '@api/types';

export const useAuth = () => {
  const {
    user,
    role,
    isAuthenticated,
    isHydrated,
    isLoading,
    setAuth,
    logout,
    updateUser,
  } = useAuthStore();

  /**
   * Call this after any successful auth endpoint response
   * (login, register, token refresh).
   * Handles persisting tokens + updating the store.
   */
  const handleAuthSuccess = useCallback(
    async (response: AuthResponse): Promise<void> => {
      await setAuth({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        user: response.user,
      });
    },
    [setAuth],
  );

  return {
    user,
    role,
    isAuthenticated,
    isHydrated,
    isLoading,
    handleAuthSuccess,
    logout,
    updateUser,
  };
};
