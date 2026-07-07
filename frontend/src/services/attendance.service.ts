import http from './request';

export interface Shift {
  id: string; name: string; code: string;
  startTime: string; endTime: string; graceMinutes: number;
  color?: string; _count?: { schedules: number };
}

export interface AttendanceRecord {
  id: string; employeeId: string; employeeNo?: string; employeeName?: string;
  recordDate: string; shiftId?: string;
  checkIn?: string; checkOut?: string;
  status: string; lateMinutes: number; workHours: number;
  source: string; deviceName?: string;
  employee?: { id: string; realName: string; employeeNo: string; organization?: { id: string; name: string } };
  shift?: { id: string; name: string; startTime: string; endTime: string };
  createdAt: string;
}

export const attendanceService = {
  // ── Shifts ──
  createShift: (data: any) => http.post('/shifts', data),
  getShifts: (): Promise<Shift[]> => http.get('/shifts'),
  updateShift: (id: string, data: any) => http.put(`/shifts/${id}`, data),
  deleteShift: (id: string) => http.delete(`/shifts/${id}`),

  // ── Schedules ──
  assignSchedule: (data: any) => http.post('/schedules', data),
  batchSchedule: (records: any[]) => http.post('/schedules/batch', { records }),
  getSchedules: (params: any) => http.get('/schedules', { params }),
  deleteSchedule: (id: string) => http.delete(`/schedules/${id}`),

  // ── Check-in/out ──
  checkIn: (data: any) => http.post('/attendance/check-in', data),
  checkOut: (data: any) => http.post('/attendance/check-out', data),

  // ── Records ──
  getRecords: (params: any) => http.get('/attendance/records', { params }),
  getTodayStats: () => http.get('/attendance/today-stats'),
  getMonthlyReport: (year?: number, month?: number) => http.get('/attendance/monthly-report', { params: { year, month } }),

  // ── Devices ──
  getDevices: () => http.get('/attendance-devices'),
  createDevice: (data: any) => http.post('/attendance-devices', data),
  updateDevice: (id: string, data: any) => http.put(`/attendance-devices/${id}`, data),
  deleteDevice: (id: string) => http.delete(`/attendance-devices/${id}`),
};
