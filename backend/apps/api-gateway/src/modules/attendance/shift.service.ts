import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ShiftService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: { name: string; code: string; startTime: string; endTime: string; graceMinutes?: number; color?: string; description?: string }) {
    const exist = await this.prisma.shift.findUnique({ where: { code: dto.code } });
    if (exist) throw new ConflictException('Shift code exists');
    return this.prisma.shift.create({ data: dto as any });
  }

  async findAll() {
    return this.prisma.shift.findMany({
      where: { status: 1 },
      include: { _count: { select: { schedules: true } } },
      orderBy: { startTime: 'asc' },
    });
  }

  async findOne(id: string) {
    const s = await this.prisma.shift.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('Shift not found');
    return s;
  }

  async update(id: string, dto: any) {
    await this.findOne(id);
    return this.prisma.shift.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.shift.update({ where: { id }, data: { status: 0 } });
  }
}
