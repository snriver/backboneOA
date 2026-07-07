import http from './request';
import type { PaginatedData } from '@/types/api';

export interface UserRecord {
  id: string;
  username: string;
  email?: string;
  phone?: string;
  realName?: string;
  avatar?: string;
  status: number;
  isSuperAdmin: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export const userService = {
  list: (params?: any): Promise<PaginatedData<UserRecord>> =>
    http.get('/users', { params }),

  get: (id: string): Promise<UserRecord> => http.get(`/users/${id}`),

  create: (data: any) => http.post('/users', data),

  update: (id: string, data: any) => http.put(`/users/${id}`, data),

  delete: (id: string) => http.delete(`/users/${id}`),

  assignRoles: (userId: string, roleIds: string[]) =>
    http.post(`/users/${userId}/roles`, { roleIds }),
};
