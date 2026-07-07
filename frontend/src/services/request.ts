import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/auth';
import type { ApiResponse } from '@/types/api';

const http = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request interceptor: attach access token ───────
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ─── Response interceptor ───────────────────────────
let isRefreshing = false;
let pendingQueue: Array<{ resolve: (token: string) => void; reject: (err: any) => void }> = [];

http.interceptors.response.use(
  (response) => {
    const body = response.data;
    // If response has the standard {code, message, data} wrapper, unwrap it
    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code !== 200) {
        const err = new Error(body.message || 'Request failed');
        (err as any).apiMessage = body.message;
        return Promise.reject(err);
      }
      return body.data ?? body;
    }
    // Raw response — return as-is
    return body;
  },
  async (error: AxiosError<ApiResponse>) => {
    const { response, config } = error;

    // Handle 401 — try refresh or redirect to login
    if (response?.status === 401 && config) {
      const authStore = useAuthStore.getState();

      if (!authStore.refreshToken) {
        authStore.logout();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const res = await http.post('/auth/refresh', {
            refreshToken: authStore.refreshToken,
          });
          const { accessToken, refreshToken } = res as any;
          authStore.setTokens(accessToken, refreshToken);

          pendingQueue.forEach(({ resolve }) => resolve(accessToken));
          pendingQueue = [];

          if (config.headers) {
            config.headers.Authorization = `Bearer ${accessToken}`;
          }
          return http(config);
        } catch (refreshError) {
          pendingQueue.forEach(({ reject }) => reject(refreshError));
          pendingQueue = [];
          authStore.logout();
          window.location.href = '/login';
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      } else {
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: (token: string) => {
              if (config.headers) {
                config.headers.Authorization = `Bearer ${token}`;
              }
              resolve(http(config));
            },
            reject,
          });
        });
      }
    }

    // Handle other errors — don't toast, let the page handle it
    const msg = response?.data?.message || error.message || 'Network error';
    const enriched = new Error(msg);
    (enriched as any).statusCode = response?.status;
    (enriched as any).apiMessage = response?.data?.message;
    return Promise.reject(enriched);
  },
);

export default http;
