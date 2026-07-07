import http from './request';
import type { PaginatedData } from '@/types/api';

export interface EmployeeRecord {
  id: string;
  employeeNo: string;
  realName: string;
  gender?: number;
  birthday?: string;
  email?: string;
  phone?: string;
  idCardNo?: string;
  hireDate?: string;
  status: number;
  orgId?: string;
  positionId?: string;
  organization?: { id: string; name: string };
  position?: { id: string; name: string };
  createdAt: string;
}

export const employeeService = {
  list: (params?: any): Promise<PaginatedData<EmployeeRecord>> =>
    http.get('/employees', { params }),

  get: (id: string): Promise<EmployeeRecord> =>
    http.get(`/employees/${id}`),

  create: (data: any) =>
    http.post('/employees', data),

  update: (id: string, data: any) =>
    http.put(`/employees/${id}`, data),

  delete: (id: string) =>
    http.delete(`/employees/${id}`),
};
