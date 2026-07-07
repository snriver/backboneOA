import http from './request';

export interface ProcessDefinition {
  id: string; name: string; code: string; category: string;
  description?: string; version: number; status: number;
  flowJson: any; formTemplateId?: string;
  formTemplate?: { id: string; name: string };
  createdAt: string;
}

export interface ProcessInstance {
  id: string; title: string; businessType: string; businessId?: string;
  flowSnapshot: any; formData: any;
  status: string; applicantId: string; applicantName?: string;
  definition: { id: string; name: string; code: string };
  tasks: ProcessTask[]; submittedAt: string; completedAt?: string;
}

export interface ProcessTask {
  id: string; instanceId: string; nodeId: string; nodeName?: string;
  assigneeId: string; assigneeName?: string;
  status: string; comment?: string;
  assignedAt: string; completedAt?: string; dueAt?: string;
  instance?: { id: string; title: string; businessType: string; applicantName?: string; submittedAt: string; formData: any; status: string };
}

export const workflowService = {
  // ── Definitions ──
  createDef: (data: any) => http.post('/workflow/definitions', data),
  getDefs: (category?: string) => http.get('/workflow/definitions', { params: { category } }),
  getDef: (id: string): Promise<ProcessDefinition> => http.get(`/workflow/definitions/${id}`),
  updateDef: (id: string, data: any) => http.put(`/workflow/definitions/${id}`, data),
  deleteDef: (id: string) => http.delete(`/workflow/definitions/${id}`),

  // ── Instances ──
  startProcess: (data: any) => http.post('/workflow/instances', data),
  getMyInstances: (status?: string) => http.get('/workflow/instances/my', { params: { status } }),
  getInstance: (id: string): Promise<ProcessInstance> => http.get(`/workflow/instances/${id}`),
  cancelInstance: (id: string) => http.post(`/workflow/instances/${id}/cancel`),

  // ── Tasks ──
  getMyTasks: (status?: string): Promise<ProcessTask[]> => http.get('/workflow/tasks/my', { params: { status } }),
  getMyTaskCount: (): Promise<number> => http.get('/workflow/tasks/count'),
  completeTask: (id: string, data: { action: string; comment?: string }) => http.post(`/workflow/tasks/${id}/complete`, data),

  // ── Forms ──
  createForm: (data: any) => http.post('/form-templates', data),
  getForms: () => http.get('/form-templates'),
  updateForm: (id: string, data: any) => http.put(`/form-templates/${id}`, data),
};
