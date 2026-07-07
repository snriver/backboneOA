import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { WorkflowService } from '../workflow/workflow.service';

@Injectable()
export class ExpenseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wfService: WorkflowService,
  ) {}

  async create(dto: {
    applicantId: string; applicantName: string;
    expenseType: string; amount: number; description?: string; attachments?: string[];
    definitionId?: string;
  }) {
    const expense = await this.prisma.expenseRequest.create({
      data: {
        applicantId: dto.applicantId,
        applicantName: dto.applicantName,
        expenseType: dto.expenseType,
        amount: dto.amount,
        description: dto.description,
        attachments: dto.attachments as any,
        status: 'pending',
      },
    });

    if (dto.definitionId) {
      const instance = await this.wfService.startProcess({
        definitionId: dto.definitionId,
        title: `${dto.applicantName}'s ${dto.expenseType} Expense (¥${dto.amount})`,
        businessType: 'expense',
        businessId: expense.id,
        formData: {
          expenseType: dto.expenseType,
          amount: dto.amount,
          description: dto.description,
        },
        applicantId: dto.applicantId,
        applicantName: dto.applicantName,
      });

      await this.prisma.expenseRequest.update({
        where: { id: expense.id },
        data: { instanceId: instance.id },
      });

      return { expense, instance };
    }

    return { expense };
  }

  async findAll(userId?: string) {
    const where: any = {};
    if (userId) where.applicantId = userId;
    return this.prisma.expenseRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    return this.prisma.expenseRequest.findUnique({ where: { id } });
  }

  async cancel(id: string, userId: string) {
    const exp = await this.findOne(id);
    if (!exp || exp.applicantId !== userId) throw new Error('Not authorized');
    if (exp.instanceId) {
      await this.wfService.cancelInstance(exp.instanceId, userId);
    }
    return this.prisma.expenseRequest.update({
      where: { id },
      data: { status: 'cancelled' },
    });
  }
}
