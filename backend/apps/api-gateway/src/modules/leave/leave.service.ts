import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { WorkflowService } from '../workflow/workflow.service';

@Injectable()
export class LeaveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wfService: WorkflowService,
  ) {}

  async create(dto: {
    applicantId: string; applicantName: string;
    leaveType: string; startDate: string; endDate: string; days: number; reason?: string;
    definitionId?: string; // workflow definition to use
  }) {
    // Create leave record
    const leave = await this.prisma.leaveRequest.create({
      data: {
        applicantId: dto.applicantId,
        applicantName: dto.applicantName,
        leaveType: dto.leaveType,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        days: dto.days,
        reason: dto.reason,
        status: 'pending',
      },
    });

    // Start workflow if a definition is specified
    if (dto.definitionId) {
      const instance = await this.wfService.startProcess({
        definitionId: dto.definitionId,
        title: `${dto.applicantName}'s ${dto.leaveType} Leave (${dto.days} day(s))`,
        businessType: 'leave',
        businessId: leave.id,
        formData: {
          leaveType: dto.leaveType,
          startDate: dto.startDate,
          endDate: dto.endDate,
          days: dto.days,
          reason: dto.reason,
        },
        applicantId: dto.applicantId,
        applicantName: dto.applicantName,
      });

      await this.prisma.leaveRequest.update({
        where: { id: leave.id },
        data: { instanceId: instance.id },
      });

      return { leave, instance };
    }

    return { leave };
  }

  async findAll(userId?: string) {
    const where: any = {};
    if (userId) where.applicantId = userId;
    return this.prisma.leaveRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    return this.prisma.leaveRequest.findUnique({ where: { id } });
  }

  async cancel(id: string, userId: string) {
    const leave = await this.findOne(id);
    if (!leave || leave.applicantId !== userId) throw new Error('Not authorized');

    if (leave.instanceId) {
      await this.wfService.cancelInstance(leave.instanceId, userId);
    }

    return this.prisma.leaveRequest.update({
      where: { id },
      data: { status: 'cancelled' },
    });
  }
}
