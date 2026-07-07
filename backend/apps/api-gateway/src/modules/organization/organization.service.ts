import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateOrgDto, UpdateOrgDto } from './dto/organization.dto';

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrgDto) {
    if (dto.parentId) {
      await this.findOne(dto.parentId); // validate parent exists
    }
    return this.prisma.organization.create({ data: dto as any });
  }

  async findAll() {
    const orgs = await this.prisma.organization.findMany({
      include: {
        _count: { select: { employees: true, children: true } },
        manager: { select: { id: true, realName: true } },
      },
      orderBy: { sortOrder: 'asc' },
    });
    return this.buildTree(orgs);
  }

  async findOne(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        parent: { select: { id: true, name: true } },
        children: { select: { id: true, name: true } },
        employees: {
          select: { id: true, realName: true, employeeNo: true },
        },
      },
    });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async update(id: string, dto: UpdateOrgDto) {
    await this.findOne(id);
    if (dto.parentId && dto.parentId === id) {
      throw new ConflictException('Cannot set self as parent');
    }
    return this.prisma.organization.update({ where: { id }, data: dto as any });
  }

  async remove(id: string) {
    await this.findOne(id);
    const children = await this.prisma.organization.count({ where: { parentId: id } });
    if (children > 0) {
      throw new ConflictException('Cannot delete org with sub-organizations');
    }
    await this.prisma.organization.delete({ where: { id } });
    return { message: 'Organization deleted' };
  }

  // ─── helpers ─────────────────────────────────────────

  private buildTree(orgs: any[]) {
    const map = new Map<string, any>();
    const tree: any[] = [];

    for (const org of orgs) {
      map.set(org.id, { ...org, children: [] });
    }
    for (const org of orgs) {
      const node = map.get(org.id);
      if (org.parentId && map.has(org.parentId)) {
        map.get(org.parentId).children.push(node);
      } else {
        tree.push(node);
      }
    }
    return tree;
  }
}
