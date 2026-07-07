import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { WorkflowEngine, FlowGraph } from './workflow.engine';

@Injectable()
export class WorkflowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: WorkflowEngine,
  ) {}

  // ─── Process Definitions ──────────────────────────

  async createDefinition(dto: { name: string; code: string; category?: string; description?: string; flowJson: any; formTemplateId?: string }) {
    return this.prisma.processDefinition.create({ data: dto as any });
  }

  async updateDefinition(id: string, dto: { name?: string; description?: string; flowJson?: any; status?: number; formTemplateId?: string }) {
    await this.getDefinition(id);
    return this.prisma.processDefinition.update({ where: { id }, data: dto });
  }

  async getDefinitions(category?: string) {
    const where: any = {};
    if (category) where.category = category;
    return this.prisma.processDefinition.findMany({
      where,
      include: { formTemplate: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getDefinition(id: string) {
    const def = await this.prisma.processDefinition.findUnique({
      where: { id },
      include: { formTemplate: true },
    });
    if (!def) throw new NotFoundException('Process definition not found');
    return def;
  }

  async deleteDefinition(id: string) {
    await this.getDefinition(id);
    return this.prisma.processDefinition.update({ where: { id }, data: { status: 2 } });
  }

  // ─── Process Instances ────────────────────────────

  async startProcess(dto: {
    definitionId: string;
    title: string;
    businessType: string;
    businessId?: string;
    formData?: any;
    applicantId: string;
    applicantName: string;
  }) {
    const def = await this.getDefinition(dto.definitionId);
    if (def.status !== 1) throw new Error('Process definition is not published');

    const flow = def.flowJson as unknown as FlowGraph;
    const flowSnapshot = def.flowJson;

    // Create the instance
    const instance = await this.prisma.processInstance.create({
      data: {
        definitionId: def.id,
        title: dto.title,
        businessType: dto.businessType,
        businessId: dto.businessId,
        flowSnapshot: flowSnapshot as any,
        formData: (dto.formData || {}) as any,
        status: 'running',
        currentNodeIds: [] as any,
        applicantId: dto.applicantId,
        applicantName: dto.applicantName,
      },
    });

    // Find the start node and kick off execution
    const startNode = flow.nodes.find((n) => n.type === 'start');
    if (!startNode) throw new Error('Flow has no start node');

    // Execute nodes recursively: start → next nodes → their children, etc.
    const formData = dto.formData || {};
    let currentIds: string[] = [startNode.id];
    const executed = new Set<string>();
    const finalCurrent: string[] = [];

    while (currentIds.length > 0) {
      const nextWave: string[] = [];
      for (const nodeId of currentIds) {
        if (executed.has(nodeId)) continue;
        executed.add(nodeId);

        const { nextNodeIds, isComplete } = await this.engine.executeNode(
          instance.id, nodeId, flow, formData,
        );

        if (isComplete) {
          // This branch ended — check if all branches are done
        } else if (nextNodeIds.length === 0) {
          // This is a waiting node (approval) — keep it in current
          finalCurrent.push(nodeId);
        } else {
          // Continue to next nodes
          nextWave.push(...nextNodeIds);
        }
      }
      currentIds = nextWave;
    }

    // If no waiting nodes remain, process is complete
    if (finalCurrent.length === 0) {
      await this.prisma.processInstance.update({
        where: { id: instance.id },
        data: { status: 'approved', completedAt: new Date(), currentNodeIds: [] as any },
      });
    } else {
      await this.prisma.processInstance.update({
        where: { id: instance.id },
        data: { currentNodeIds: finalCurrent as any },
      });
    }

    return this.getInstance(instance.id);
  }

  async getInstance(id: string) {
    const inst = await this.prisma.processInstance.findUnique({
      where: { id },
      include: {
        definition: { select: { id: true, name: true, code: true } },
        tasks: { orderBy: { assignedAt: 'asc' } },
      },
    });
    if (!inst) throw new NotFoundException('Process instance not found');
    return inst;
  }

  async getMyInstances(userId: string, status?: string) {
    const where: any = { applicantId: userId };
    if (status) where.status = status;
    return this.prisma.processInstance.findMany({
      where,
      include: {
        definition: { select: { id: true, name: true, code: true } },
        _count: { select: { tasks: true } },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async cancelInstance(id: string, userId: string) {
    const inst = await this.getInstance(id);
    if (inst.applicantId !== userId) throw new Error('Only the applicant can cancel');
    if (inst.status !== 'running') throw new Error('Can only cancel running processes');

    await this.prisma.processInstance.update({
      where: { id },
      data: { status: 'cancelled', completedAt: new Date(), currentNodeIds: [] as any },
    });
    await this.prisma.processTask.updateMany({
      where: { instanceId: id, status: 'pending' },
      data: { status: 'cancelled', completedAt: new Date() },
    });
    return this.getInstance(id);
  }

  // ─── Tasks ────────────────────────────────────────

  async getMyTasks(userId: string, status?: string) {
    const where: any = { assigneeId: userId };
    if (status) where.status = status;
    return this.prisma.processTask.findMany({
      where,
      include: {
        instance: {
          select: {
            id: true, title: true, businessType: true, applicantName: true,
            submittedAt: true, formData: true, status: true,
          },
        },
      },
      orderBy: { assignedAt: 'desc' },
    });
  }

  async getMyTaskCount(userId: string) {
    return this.prisma.processTask.count({
      where: { assigneeId: userId, status: 'pending' },
    });
  }

  async completeTask(taskId: string, userId: string, dto: { action: 'approved' | 'rejected'; comment?: string }) {
    const task = await this.prisma.processTask.findUnique({ where: { id: taskId } });
    if (!task || task.assigneeId !== userId) throw new Error('Task not found or not assigned to you');
    if (task.status !== 'pending') throw new Error('Task already processed');

    // Mark task
    await this.prisma.processTask.update({
      where: { id: taskId },
      data: {
        status: dto.action,
        comment: dto.comment || '',
        completedAt: new Date(),
      },
    });

    // Drive the process forward
    return this.engine.onTaskCompleted(task.instanceId, task.nodeId, dto.action, dto.comment || '');
  }
}
