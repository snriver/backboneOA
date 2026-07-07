import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateDictDto, UpdateDictDto } from './dto/system.dto';

@Injectable()
export class SystemService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Data Dictionary ───────────────────────────────

  async getDictGroups() {
    const dicts = await this.prisma.dataDict.findMany({
      where: { status: 1 },
      orderBy: [{ groupCode: 'asc' }, { sortOrder: 'asc' }],
    });

    const grouped: Record<string, any[]> = {};
    for (const d of dicts) {
      if (!grouped[d.groupCode]) grouped[d.groupCode] = [];
      grouped[d.groupCode].push(d);
    }
    return grouped;
  }

  async getDictByGroup(groupCode: string) {
    return this.prisma.dataDict.findMany({
      where: { groupCode, status: 1 },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createDict(dto: CreateDictDto) {
    return this.prisma.dataDict.create({ data: dto });
  }

  async updateDict(id: string, dto: UpdateDictDto) {
    return this.prisma.dataDict.update({ where: { id }, data: dto });
  }

  async deleteDict(id: string) {
    await this.prisma.dataDict.delete({ where: { id } });
    return { message: 'Dict entry deleted' };
  }

  // ─── System Config ────────────────────────────────

  async getConfigs() {
    return this.prisma.systemConfig.findMany({
      select: {
        id: true,
        configKey: true,
        configValue: true,
        configType: true,
        description: true,
        updatedAt: true,
        // Never expose encrypted values
      },
    });
  }

  async getConfig(key: string) {
    const config = await this.prisma.systemConfig.findUnique({ where: { configKey: key } });
    if (!config) throw new NotFoundException('Config not found');
    return config;
  }

  async setConfig(key: string, value: string) {
    return this.prisma.systemConfig.upsert({
      where: { configKey: key },
      update: { configValue: value },
      create: { configKey: key, configValue: value },
    });
  }
}
