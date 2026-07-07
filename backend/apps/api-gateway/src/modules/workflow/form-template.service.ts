import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class FormTemplateService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: { name: string; code: string; description?: string; fieldsJson: any }) {
    return this.prisma.formTemplate.create({ data: dto as any });
  }

  async findAll() {
    return this.prisma.formTemplate.findMany({
      where: { status: 1 },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const ft = await this.prisma.formTemplate.findUnique({
      where: { id },
      include: { processDefs: { select: { id: true, name: true } } },
    });
    if (!ft) throw new NotFoundException('Form template not found');
    return ft;
  }

  async update(id: string, dto: { name?: string; description?: string; fieldsJson?: any; status?: number }) {
    await this.findOne(id);
    return this.prisma.formTemplate.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.formTemplate.update({ where: { id }, data: { status: 0 } });
  }
}
