import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

/**
 * Workflow Engine — executes JSON-based process definitions.
 *
 * Flow JSON structure:
 * {
 *   nodes: [{ id, type: 'start'|'approval'|'cc'|'condition'|'end'|'parallel', label, data }],
 *   edges: [{ id, source, target, condition? }]
 * }
 *
 * Node types:
 * - start: entry point
 * - approval: requires an approver to approve/reject
 * - cc: carbon-copy notification, auto-completes
 * - condition: branching based on form data
 * - parallel: fork into multiple branches
 * - end: terminal node
 */

export interface FlowNode {
  id: string;
  type: 'start' | 'approval' | 'cc' | 'condition' | 'end' | 'parallel';
  label: string;
  data?: {
    assigneeType?: 'user' | 'role' | 'org_manager';
    assigneeValue?: string;
    timeoutHours?: number;
    branches?: string[]; // for parallel nodes
  };
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  condition?: string; // expression for conditional routing
}

export interface FlowGraph {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

@Injectable()
export class WorkflowEngine {
  private readonly logger = new Logger(WorkflowEngine.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Execute a node — returns the next node IDs to activate.
   * For approval nodes, this creates a ProcessTask.
   * For CC nodes, it creates the task and auto-completes it.
   * For condition nodes, it evaluates the branch.
   */
  async executeNode(
    instanceId: string,
    nodeId: string,
    flow: FlowGraph,
    formData: Record<string, any>,
  ): Promise<{ nextNodeIds: string[]; isComplete: boolean }> {
    const node = flow.nodes.find((n) => n.id === nodeId);
    if (!node) throw new Error(`Node ${nodeId} not found in flow`);

    this.logger.log(`Executing node [${node.type}] "${node.label}" (${nodeId})`);

    switch (node.type) {
      case 'start':
        return this.getNextNodes(nodeId, flow, formData);

      case 'approval': {
        // Resolve assignee and create a pending task
        let assigneeId = await this.resolveAssignee(node, instanceId);
        if (!assigneeId) {
          // Absolute fallback: assign to a super admin
          const admin = await this.prisma.user.findFirst({ where: { isSuperAdmin: true, status: 1 } });
          assigneeId = admin?.id || '';
          this.logger.warn(`No assignee resolved for ${node.label}, assigning to super admin`);
        }
        if (assigneeId) {
          // Check if task already exists for this node (avoid duplicates)
          const existing = await this.prisma.processTask.findFirst({
            where: { instanceId, nodeId: node.id, status: 'pending' },
          });
          if (!existing) {
            await this.prisma.processTask.create({
              data: {
                instanceId,
                nodeId: node.id,
                nodeName: node.label,
                assigneeId,
                assigneeName: '',
                status: 'pending',
                dueAt: node.data?.timeoutHours
                  ? new Date(Date.now() + node.data.timeoutHours * 3600 * 1000)
                  : null,
              },
            });
          }
        }
        // Wait for the approver — no next nodes yet
        return { nextNodeIds: [], isComplete: false };
      }

      case 'cc': {
        const assigneeId = await this.resolveAssignee(node, instanceId);
        if (assigneeId) {
          // Auto-complete CC tasks immediately (notification only)
          await this.prisma.processTask.create({
            data: {
              instanceId,
              nodeId: node.id,
              nodeName: node.label,
              assigneeId,
              assigneeName: '',
              status: 'approved',
              comment: 'Auto-confirmed (CC)',
              completedAt: new Date(),
            },
          });
        }
        return this.getNextNodes(nodeId, flow, formData);
      }

      case 'parallel': {
        const branches = node.data?.branches || [];
        const nextIds: string[] = [];
        for (const branch of branches) {
          const branchStartEdges = flow.edges.filter(
            (e) => e.source === nodeId && e.id.includes(branch),
          );
          for (const edge of branchStartEdges) {
            nextIds.push(edge.target);
          }
        }
        // Also include non-conditional edges
        const directEdges = flow.edges.filter(
          (e) => e.source === nodeId && !branches.some((b) => e.id.includes(b)),
        );
        for (const edge of directEdges) {
          nextIds.push(edge.target);
        }
        return { nextNodeIds: nextIds, isComplete: nextIds.length === 0 };
      }

      case 'condition': {
        // Evaluate condition expressions against formData
        const edges = flow.edges.filter((e) => e.source === nodeId);
        let matched = false;
        for (const edge of edges) {
          if (edge.condition && this.evaluateCondition(edge.condition, formData)) {
            matched = true;
            return { nextNodeIds: [edge.target], isComplete: false };
          }
        }
        // Fallback: take the first edge without a condition (default branch)
        const defaultEdge = edges.find((e) => !e.condition);
        if (defaultEdge) {
          return { nextNodeIds: [defaultEdge.target], isComplete: false };
        }
        return { nextNodeIds: [], isComplete: !matched };
      }

      case 'end':
        return { nextNodeIds: [], isComplete: true };

      default:
        return this.getNextNodes(nodeId, flow, formData);
    }
  }

  /**
   * Called when a task is completed (approved/rejected).
   * Drives the process forward recursively from the completed node.
   */
  async onTaskCompleted(
    instanceId: string,
    nodeId: string,
    action: 'approved' | 'rejected',
    comment: string,
  ): Promise<{ nextTasks: { nodeId: string; nodeName: string; assigneeId: string }[]; isProcessComplete: boolean }> {
    const instance = await this.prisma.processInstance.findUnique({
      where: { id: instanceId },
    });
    if (!instance) throw new Error('Instance not found');

    const flow = instance.flowSnapshot as unknown as FlowGraph;
    const currentNodeIds = instance.currentNodeIds as unknown as string[];

    if (action === 'rejected') {
      await this.prisma.processInstance.update({
        where: { id: instanceId },
        data: { status: 'rejected', completedAt: new Date(), currentNodeIds: [] as any },
      });
      await this.prisma.processTask.updateMany({
        where: { instanceId, status: 'pending' },
        data: { status: 'rejected', completedAt: new Date(), comment: 'Process rejected' },
      });
      return { nextTasks: [], isProcessComplete: true };
    }

    // Remove the completed node from current
    const remaining = currentNodeIds.filter((id) => id !== nodeId);

    // From the completed node, get its outgoing edges and execute those targets
    const formData = (instance.formData as Record<string, any>) || {};
    let waveIds = this.getNextNodeIdsFromFlow(nodeId, flow, formData);
    const executed = new Set<string>();
    const finalCurrent: string[] = [];

    while (waveIds.length > 0) {
      const nextWave: string[] = [];
      for (const nid of waveIds) {
        if (executed.has(nid)) continue;
        executed.add(nid);

        const { nextNodeIds, isComplete } = await this.executeNode(instanceId, nid, flow, formData);

        if (nextNodeIds.length === 0 && !isComplete) {
          // Waiting node (approval) — keep alive
          if (!finalCurrent.includes(nid)) finalCurrent.push(nid);
        }
        if (nextNodeIds.length > 0) {
          nextWave.push(...nextNodeIds);
        }
      }
      waveIds = nextWave;
    }

    // Merge remaining (other parallel branches) with newly discovered waiting nodes
    const newCurrent = [...remaining, ...finalCurrent.filter((id) => !remaining.includes(id))];

    if (newCurrent.length === 0) {
      await this.prisma.processInstance.update({
        where: { id: instanceId },
        data: { status: 'approved', completedAt: new Date(), currentNodeIds: [] as any },
      });
      return { nextTasks: [], isProcessComplete: true };
    }

    await this.prisma.processInstance.update({
      where: { id: instanceId },
      data: { currentNodeIds: newCurrent as any },
    });

    // Collect newly created tasks
    const nextTasks: { nodeId: string; nodeName: string; assigneeId: string }[] = [];
    for (const nid of finalCurrent) {
      const node = flow.nodes.find((n) => n.id === nid);
      if (node && (node.type === 'approval' || node.type === 'cc')) {
        const tasks = await this.prisma.processTask.findMany({
          where: { instanceId, nodeId: nid, status: 'pending' },
        });
        for (const t of tasks) {
          nextTasks.push({ nodeId: nid, nodeName: node.label, assigneeId: t.assigneeId });
        }
      }
    }

    return { nextTasks, isProcessComplete: false };
  }

  // ─── Helpers ──────────────────────────────────────

  /** Get target node IDs from a source node via edges (no execution, just lookup). */
  private getNextNodeIdsFromFlow(
    nodeId: string,
    flow: FlowGraph,
    formData: Record<string, any>,
  ): string[] {
    const edges = flow.edges.filter((e) => e.source === nodeId);
    const ids: string[] = [];
    for (const edge of edges) {
      if (edge.condition) {
        if (this.evaluateCondition(edge.condition, formData)) ids.push(edge.target);
      } else {
        ids.push(edge.target);
      }
    }
    return ids;
  }

  private getNextNodes(
    nodeId: string,
    flow: FlowGraph,
    formData: Record<string, any>,
  ): { nextNodeIds: string[]; isComplete: boolean } {
    const edges = flow.edges.filter((e) => e.source === nodeId);
    const nextIds: string[] = [];

    for (const edge of edges) {
      if (edge.condition) {
        if (this.evaluateCondition(edge.condition, formData)) {
          nextIds.push(edge.target);
        }
      } else {
        nextIds.push(edge.target);
      }
    }

    return { nextNodeIds: nextIds, isComplete: nextIds.length === 0 };
  }

  private evaluateCondition(expr: string, data: Record<string, any>): boolean {
    try {
      // Simple expression evaluator: supports "field op value" e.g., "amount > 5000"
      const parts = expr.trim().split(/\s+/);
      if (parts.length === 3) {
        const [field, op, val] = parts;
        const fieldValue = data[field];
        const compareValue = isNaN(Number(val)) ? val.replace(/['"]/g, '') : Number(val);

        switch (op) {
          case '>': return Number(fieldValue) > Number(compareValue);
          case '<': return Number(fieldValue) < Number(compareValue);
          case '>=': return Number(fieldValue) >= Number(compareValue);
          case '<=': return Number(fieldValue) <= Number(compareValue);
          case '==': return String(fieldValue) === String(compareValue);
          case '!=': return String(fieldValue) !== String(compareValue);
          default: return false;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  private async resolveAssignee(node: FlowNode, instanceId: string): Promise<string | null> {
    const assigneeType = node.data?.assigneeType;
    const assigneeValue = node.data?.assigneeValue;

    if (assigneeType === 'user' && assigneeValue) {
      return assigneeValue;
    }

    if (assigneeType === 'role') {
      // Find users with the specified role
      const role = await this.prisma.role.findUnique({
        where: { code: assigneeValue || '' },
        include: { users: { include: { user: true } } },
      });
      if (role?.users?.[0]) return role.users[0].user.id;
    }

    if (assigneeType === 'org_manager') {
      // Find the applicant's org manager
      const instance = await this.prisma.processInstance.findUnique({
        where: { id: instanceId },
      });
      if (instance?.applicantId) {
        const employee = await this.prisma.employee.findFirst({
          where: { userId: instance.applicantId },
          include: { organization: { include: { manager: true } } },
        });
        if (employee?.organization?.manager?.id) {
          return employee.organization.manager.id;
        }
      }
    }

    // Fallback: return system admin
    const admin = await this.prisma.user.findFirst({
      where: { isSuperAdmin: true, status: 1 },
    });
    return admin?.id || null;
  }
}
