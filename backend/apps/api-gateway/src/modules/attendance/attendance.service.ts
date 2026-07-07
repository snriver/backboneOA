import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Check-in: create an attendance record with check-in time.
   * Detects lateness based on scheduled shift start + grace period.
   */
  async checkIn(dto: {
    employeeId: string; employeeNo: string; employeeName: string;
    source?: string; deviceId?: string; deviceName?: string;
    location?: string; latitude?: number; longitude?: number;
  }) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();

    // Find scheduled shift for today
    const schedule = await this.prisma.shiftSchedule.findUnique({
      where: { employeeId_scheduleDate: { employeeId: dto.employeeId, scheduleDate: today } },
      include: { shift: true },
    });

    let status = 'normal';
    let lateMinutes = 0;

    if (schedule?.shift) {
      const shiftStart = this.timeToMinutes(schedule.shift.startTime);
      const grace = schedule.shift.graceMinutes || 0;
      const checkInMinutes = now.getHours() * 60 + now.getMinutes();

      if (checkInMinutes > shiftStart + grace) {
        status = 'late';
        lateMinutes = checkInMinutes - shiftStart;
      }
    }

    // Check existing record for today
    const existing = await this.prisma.attendanceRecord.findFirst({
      where: { employeeId: dto.employeeId, recordDate: today },
    });

    if (existing?.checkIn) {
      // Already checked in — maybe they're checking in again (ignore or update)
      return existing;
    }

    if (existing) {
      return this.prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: {
          checkIn: now,
          status,
          lateMinutes,
          source: dto.source || 'manual',
          deviceId: dto.deviceId,
          deviceName: dto.deviceName,
          location: dto.location,
          latitude: dto.latitude,
          longitude: dto.longitude,
        },
      });
    }

    return this.prisma.attendanceRecord.create({
      data: {
        employeeId: dto.employeeId,
        employeeNo: dto.employeeNo,
        employeeName: dto.employeeName,
        recordDate: today,
        shiftId: schedule?.shiftId,
        checkIn: now,
        status,
        lateMinutes,
        source: dto.source || 'manual',
        deviceId: dto.deviceId,
        deviceName: dto.deviceName,
        location: dto.location,
        latitude: dto.latitude,
        longitude: dto.longitude,
      },
    });
  }

  /**
   * Check-out: update the record with check-out time and compute work hours.
   */
  async checkOut(dto: {
    employeeId: string;
    source?: string; deviceId?: string; deviceName?: string;
  }) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();

    const record = await this.prisma.attendanceRecord.findFirst({
      where: { employeeId: dto.employeeId, recordDate: today },
    });

    if (!record) throw new NotFoundException('No check-in record found for today');
    if (record.checkOut) return record; // already checked out

    // Calculate work hours
    let workHours = 0;
    if (record.checkIn) {
      workHours = (now.getTime() - new Date(record.checkIn).getTime()) / (1000 * 3600);
      workHours = Math.round(workHours * 10) / 10; // round to 1 decimal
    }

    // Detect early leave (if shift not yet ended)
    let status = record.status;
    if (status === 'normal') {
      const schedule = await this.prisma.shiftSchedule.findUnique({
        where: { employeeId_scheduleDate: { employeeId: dto.employeeId, scheduleDate: today } },
        include: { shift: true },
      });
      if (schedule?.shift) {
        const shiftEnd = this.timeToMinutes(schedule.shift.endTime);
        const checkOutMinutes = now.getHours() * 60 + now.getMinutes();
        if (checkOutMinutes < shiftEnd) {
          status = 'early';
        }
        if (workHours > 9) status = 'overtime';
      }
    }

    return this.prisma.attendanceRecord.update({
      where: { id: record.id },
      data: { checkOut: now, workHours, status, source: dto.source || record.source },
    });
  }

  /**
   * Query attendance records with filters.
   */
  async findAll(query: {
    page?: number; pageSize?: number; employeeId?: string;
    startDate?: string; endDate?: string; status?: string; orgId?: string;
  }) {
    const page = Number(query.page) || 1;
    const pageSize = Number(query.pageSize) || 20;
    const { employeeId, startDate, endDate, status, orgId } = query;
    const where: any = {};

    if (employeeId) where.employeeId = employeeId;
    if (status) where.status = status;
    if (startDate || endDate) {
      where.recordDate = {};
      if (startDate) where.recordDate.gte = new Date(startDate);
      if (endDate) where.recordDate.lte = new Date(endDate);
    }
    if (orgId) {
      where.employee = { orgId };
    }

    const [list, total] = await Promise.all([
      this.prisma.attendanceRecord.findMany({
        where,
        include: {
          employee: { select: { id: true, realName: true, employeeNo: true, organization: { select: { id: true, name: true } } } },
          shift: { select: { id: true, name: true, startTime: true, endTime: true } },
        },
        orderBy: { recordDate: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.attendanceRecord.count({ where }),
    ]);

    return { list, total, page, pageSize };
  }

  /**
   * Get today's attendance summary stats.
   */
  async getTodayStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [total, present, late, absent] = await Promise.all([
      this.prisma.employee.count({ where: { status: 1 } }),
      this.prisma.attendanceRecord.count({ where: { recordDate: today, checkIn: { not: null } } }),
      this.prisma.attendanceRecord.count({ where: { recordDate: today, status: 'late' } }),
      this.prisma.attendanceRecord.count({ where: { recordDate: today, status: 'absent' } }),
    ]);

    return { total, present, late, absent, rate: total > 0 ? Math.round((present / total) * 10000) / 100 : 0 };
  }

  /**
   * Get monthly report for dashboard charts.
   */
  async getMonthlyReport(year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const records = await this.prisma.attendanceRecord.findMany({
      where: { recordDate: { gte: startDate, lte: endDate } },
      select: { recordDate: true, status: true, checkIn: true },
    });

    // Aggregate by date
    const daily: Record<string, { present: number; late: number; absent: number }> = {};
    for (const r of records) {
      const key = new Date(r.recordDate).toISOString().slice(0, 10);
      if (!daily[key]) daily[key] = { present: 0, late: 0, absent: 0 };
      if (r.checkIn) daily[key].present++;
      if (r.status === 'late') daily[key].late++;
      if (r.status === 'absent') daily[key].absent++;
    }

    return Object.entries(daily).map(([date, stats]) => ({ date, ...stats })).sort((a, b) => a.date.localeCompare(b.date));
  }

  // ─── helpers ──────────────────────────────────────

  private timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  }
}
