import http from './request';
import type { LoginRequest, LoginResponse, UserInfo } from '@/types/api';

export const authService = {
  /** Login with username/email + password */
  login: (data: LoginRequest): Promise<LoginResponse> =>
    http.post('/auth/login', data),

  /** Register new user */
  register: (data: {
    username: string;
    password: string;
    realName: string;
    email?: string;
    phone?: string;
  }) => http.post('/auth/register', data),

  /** Refresh access token */
  refresh: (refreshToken: string): Promise<LoginResponse> =>
    http.post('/auth/refresh', { refreshToken }),

  /** Logout */
  logout: (refreshToken?: string) =>
    http.post('/auth/logout', { refreshToken }),

  /** Get current user profile with permissions */
  getProfile: (): Promise<UserInfo> =>
    http.get('/auth/profile'),

  /** Change password */
  changePassword: (oldPassword: string, newPassword: string) =>
    http.post('/auth/change-password', { oldPassword, newPassword }),
};
