import http from './request';

export interface PositionRecord {
  id: string;
  name: string;
  code?: string;
  sortOrder: number;
  status: number;
  _count?: { employees: number };
}

export const positionService = {
  list: (keyword?: string) => http.get('/positions', { params: { keyword } }),

  active: (): Promise<PositionRecord[]> => http.get('/positions/active'),

  get: (id: string): Promise<PositionRecord> => http.get(`/positions/${id}`),

  create: (data: any) => http.post('/positions', data),

  update: (id: string, data: any) => http.put(`/positions/${id}`, data),

  delete: (id: string) => http.delete(`/positions/${id}`),
};
