import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreatePositionDto, UpdatePositionDto } from './dto/position.dto';

@Injectable()
export class PositionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePositionDto) {
    if (dto.code) {
      const existing = await this.prisma.position.findUnique({ where: { code: dto.code } });
      if (existing) throw new ConflictException('Position code already exists');
    }
    return this.prisma.position.create({
      data: { name: dto.name, code: dto.code, sortOrder: dto.sortOrder ?? 0 },
    });
  }

  async findAll(keyword?: string) {
    const where: any = {};
    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { code: { contains: keyword } },
      ];
    }
    const [list, total] = await Promise.all([
      this.prisma.position.findMany({
        where,
        include: { _count: { select: { employees: true } } },
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.position.count({ where }),
    ]);
    return { list, total };
  }

  async findAllActive() {
    return this.prisma.position.findMany({
      where: { status: 1 },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true, code: true },
    });
  }

  async findOne(id: string) {
    const pos = await this.prisma.position.findUnique({
      where: { id },
      include: {
        employees: {
          select: { id: true, realName: true, employeeNo: true },
        },
      },
    });
    if (!pos) throw new NotFoundException('Position not found');
    return pos;
  }

  async update(id: string, dto: UpdatePositionDto) {
    await this.findOne(id);
    return this.prisma.position.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    const count = await this.prisma.employee.count({ where: { positionId: id } });
    if (count > 0) {
      throw new ConflictException(`Cannot delete: ${count} employee(s) assigned`);
    }
    await this.prisma.position.delete({ where: { id } });
    return { message: 'Position deleted' };
  }
}
