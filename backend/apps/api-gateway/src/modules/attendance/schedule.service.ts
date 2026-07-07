import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ScheduleService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: { employeeId: string; shiftId: string; scheduleDate: string }) {
    return this.prisma.shiftSchedule.upsert({
      where: { employeeId_scheduleDate: { employeeId: dto.employeeId, scheduleDate: new Date(dto.scheduleDate) } },
      update: { shiftId: dto.shiftId },
      create: { employeeId: dto.employeeId, shiftId: dto.shiftId, scheduleDate: new Date(dto.scheduleDate) },
    });
  }

  async batchCreate(records: { employeeId: string; shiftId: string; scheduleDate: string }[]) {
    const results: any[] = [];
    for (const r of records) {
      results.push(await this.create(r));
    }
    return results;
  }

  async findByDateRange(startDate: string, endDate: string, employeeId?: string) {
    const where: any = {
      scheduleDate: { gte: new Date(startDate), lte: new Date(endDate) },
    };
    if (employeeId) where.employeeId = employeeId;

    return this.prisma.shiftSchedule.findMany({
      where,
      include: {
        employee: { select: { id: true, realName: true, employeeNo: true, organization: { select: { id: true, name: true } } } },
        shift: { select: { id: true, name: true, startTime: true, endTime: true, color: true } },
      },
      orderBy: { scheduleDate: 'asc' },
    });
  }

  async findByEmployee(employeeId: string, date: string) {
    return this.prisma.shiftSchedule.findUnique({
      where: { employeeId_scheduleDate: { employeeId, scheduleDate: new Date(date) } },
      include: { shift: true },
    });
  }

  async remove(id: string) {
    return this.prisma.shiftSchedule.delete({ where: { id } });
  }
}
