import http from './request';

export interface OrgNode {
  id: string;
  name: string;
  code?: string;
  parentId?: string;
  sortOrder: number;
  managerId?: string;
  manager?: { id: string; realName: string };
  children?: OrgNode[];
  _count?: { employees: number; children: number };
}

export const orgService = {
  tree: () => http.get('/organizations'),

  get: (id: string): Promise<OrgNode> => http.get(`/organizations/${id}`),

  create: (data: any) => http.post('/organizations', data),

  update: (id: string, data: any) => http.put(`/organizations/${id}`, data),

  delete: (id: string) => http.delete(`/organizations/${id}`),
};
