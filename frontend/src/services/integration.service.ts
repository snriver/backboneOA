import http from './request';

export const integrationService = {
  // Configs
  createConfig: (data: any) => http.post('/integration/configs', data),
  getConfigs: () => http.get('/integration/configs'),
  getConfig: (id: string) => http.get(`/integration/configs/${id}`),
  updateConfig: (id: string, data: any) => http.put(`/integration/configs/${id}`, data),
  deleteConfig: (id: string) => http.delete(`/integration/configs/${id}`),
  testConfig: (id: string) => http.post(`/integration/configs/${id}/test`),

  // Mappings
  createMapping: (data: any) => http.post('/integration/mappings', data),
  getMappings: (configId?: string) => http.get('/integration/mappings', { params: { configId } }),
  getMapping: (id: string) => http.get(`/integration/mappings/${id}`),
  updateMapping: (id: string, data: any) => http.put(`/integration/mappings/${id}`, data),
  deleteMapping: (id: string) => http.delete(`/integration/mappings/${id}`),

  // Sync
  triggerSync: (data: { configId: string; entity: string; direction: string }) => http.post('/integration/sync', data),
  getSyncLogs: (configId?: string, entity?: string) => http.get('/integration/sync-logs', { params: { configId, entity } }),
};
