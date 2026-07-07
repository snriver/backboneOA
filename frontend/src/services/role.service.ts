import http from './request';

export interface RoleRecord {
  id: string;
  name: string;
  code: string;
  description?: string;
  sortOrder: number;
  _count?: { users: number; permissions: number };
  permissions?: { permission: { id: string; code: string; name: string } }[];
  users?: { user: { id: string; username: string; realName: string } }[];
}

export const roleService = {
  list: (params?: any) => http.get('/roles', { params }),

  get: (id: string): Promise<RoleRecord> => http.get(`/roles/${id}`),

  create: (data: any) => http.post('/roles', data),

  update: (id: string, data: any) => http.put(`/roles/${id}`, data),

  delete: (id: string) => http.delete(`/roles/${id}`),

  assignPermissions: (roleId: string, permissionIds: string[]) =>
    http.post(`/roles/${roleId}/permissions`, { permissionIds }),
};
