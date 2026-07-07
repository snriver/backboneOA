import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateEmployeeDto, UpdateEmployeeDto, QueryEmployeeDto } from './dto/employee.dto';

@Injectable()
export class EmployeeService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateEmployeeDto) {
    return this.prisma.employee.create({
      data: dto as any,
      include: this.include(),
    });
  }

  async findAll(query: QueryEmployeeDto) {
    const { page = 1, pageSize = 20, keyword, status, orgId } = query;
    const where: any = {};

    if (keyword) {
      where.OR = [
        { realName: { contains: keyword } },
        { employeeNo: { contains: keyword } },
        { phone: { contains: keyword } },
      ];
    }
    if (status !== undefined) where.status = status;
    if (orgId) where.orgId = orgId;

    const [list, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        include: this.include(),
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.employee.count({ where }),
    ]);

    return { list, total, page, pageSize };
  }

  async findOne(id: string) {
    const emp = await this.prisma.employee.findUnique({
      where: { id },
      include: this.include(),
    });
    if (!emp) throw new NotFoundException('Employee not found');
    return emp;
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    await this.findOne(id);
    return this.prisma.employee.update({
      where: { id },
      data: dto as any,
      include: this.include(),
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.employee.update({
      where: { id },
      data: { status: 3, deletedAt: new Date() },
    });
    return { message: 'Employee deactivated' };
  }

  private include() {
    return {
      organization: { select: { id: true, name: true } },
      position: { select: { id: true, name: true } },
    } as const;
  }
}
