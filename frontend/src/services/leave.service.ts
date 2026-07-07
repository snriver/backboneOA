import http from './request';

export const leaveService = {
  create: (data: any) => http.post('/leaves', data),
  list: (all?: boolean) => http.get('/leaves', { params: { all: all ? 'true' : 'false' } }),
  get: (id: string) => http.get(`/leaves/${id}`),
  cancel: (id: string) => http.post(`/leaves/${id}/cancel`),
};
