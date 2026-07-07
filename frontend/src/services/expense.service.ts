import http from './request';

export const expenseService = {
  create: (data: any) => http.post('/expenses', data),
  list: (all?: boolean) => http.get('/expenses', { params: { all: all ? 'true' : 'false' } }),
  get: (id: string) => http.get(`/expenses/${id}`),
  cancel: (id: string) => http.post(`/expenses/${id}/cancel`),
};
