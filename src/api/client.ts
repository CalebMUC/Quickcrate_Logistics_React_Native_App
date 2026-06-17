/**
 * Quickcrate Express — Axios API Client
 *
 * Features:
 * ✅  Auth token attached to every request
 * ✅  Auto token refresh on 401
 * ✅  Logout + token clear on refresh failure
 * ✅  15s timeout
 * ✅  Dev/Prod base URL toggle via __DEV__
 */

import axios, {
  AxiosInstance,
  InternalAxiosRequestConfig,
  AxiosResponse,
  AxiosError,
} from 'axios';
import { getSecureItem, setSecureItem, clearAllSecureItems } from '@utils/secureStorage';
import { API_ENDPOINTS } from './endpoints';
import { AppConfig } from '@config/appConfig';

// ─── Base URL ─────────────────────────────────────────────────
// Driven by .env / .env.staging / .env.production via react-native-config.
// Switch envs at build time: ENVFILE=.env.production npx react-native run-android
export const API_BASE_URL = AppConfig.apiBaseUrl;

// ─── Client Instance ─────────────────────────────────────────
export const apiClient: AxiosInstance = axios.create({
  baseURL: AppConfig.apiBaseUrl,
  timeout: AppConfig.apiTimeoutMs,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// ─── Request Interceptor: Attach Bearer Token ─────────────────
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await getSecureItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

// ─── Response Interceptor: Auto-Refresh on 401 ───────────────
let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null) => {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  pendingQueue = [];
};

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Unwrap the backend envelope: { isSuccess, data, error, errors }
    const body = response.data;
    if (body && typeof body === 'object' && 'isSuccess' in body) {
      if (body.isSuccess) {
        response.data = body.data;
      } else {
        const msg = body.error ?? (Array.isArray(body.errors) ? body.errors.join(', ') : 'Request failed');
        return Promise.reject({ response: { ...response, data: { message: msg } } });
      }
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue requests that come in while refresh is in progress
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch(Promise.reject.bind(Promise));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await getSecureItem('refreshToken');

        if (!refreshToken) {
          throw new Error('No refresh token stored');
        }

        const { data } = await axios.post(
          `${AppConfig.apiBaseUrl}${API_ENDPOINTS.AUTH.REFRESH}`,
          { refreshToken },
          { headers: { 'Content-Type': 'application/json' } },
        );

        await setSecureItem('accessToken', data.accessToken);
        await setSecureItem('refreshToken', data.refreshToken);

        processQueue(null, data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);

        // Clear all secure tokens — onTokenExpired will trigger logout in Phase 2
        await clearAllSecureItems();
        onTokenExpired?.();

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

// ─── Logout Hook ─────────────────────────────────────────────
// Set this from the auth store in Phase 2 to redirect to Login
let onTokenExpired: (() => void) | null = null;

export const setOnTokenExpiredCallback = (cb: () => void): void => {
  onTokenExpired = cb;
};

export default apiClient;
