import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: { page?: number; pageSize?: number; userId?: string; action?: string }) {
    const { page = 1, pageSize = 20, userId, action } = query;
    const where: any = {};

    if (userId) where.userId = userId;
    if (action) where.action = action;

    const [list, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { list, total, page, pageSize };
  }
}
