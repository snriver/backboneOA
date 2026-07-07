import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class DeviceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: { name: string; deviceCode: string; deviceType: string; ipAddress?: string; port?: number; endpoint?: string; authToken?: string }) {
    return this.prisma.attendanceDevice.create({ data: dto as any });
  }

  async findAll() {
    return this.prisma.attendanceDevice.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const d = await this.prisma.attendanceDevice.findUnique({ where: { id } });
    if (!d) throw new NotFoundException('Device not found');
    return d;
  }

  async update(id: string, dto: any) {
    await this.findOne(id);
    return this.prisma.attendanceDevice.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.attendanceDevice.delete({ where: { id } });
  }

  async updateStatus(id: string, status: number) {
    return this.prisma.attendanceDevice.update({
      where: { id },
      data: { status, lastSyncAt: new Date() },
    });
  }
}
