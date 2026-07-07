import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SapClientService, SapConnection } from './sap-client.service';
import { SyncEngineService } from './sync-engine.service';

@Injectable()
export class IntegrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sapClient: SapClientService,
    private readonly syncEngine: SyncEngineService,
  ) {}

  // ─── Integration Configs ─────────────────────────

  async createConfig(dto: any) {
    return this.prisma.integrationConfig.create({ data: dto });
  }

  async getConfigs() {
    return this.prisma.integrationConfig.findMany({
      include: { _count: { select: { mappings: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getConfig(id: string) {
    const cfg = await this.prisma.integrationConfig.findUnique({ where: { id }, include: { mappings: true } });
    if (!cfg) throw new NotFoundException('Config not found');
    return cfg;
  }

  async updateConfig(id: string, dto: any) {
    await this.getConfig(id);
    return this.prisma.integrationConfig.update({ where: { id }, data: dto });
  }

  async deleteConfig(id: string) {
    await this.getConfig(id);
    return this.prisma.integrationConfig.delete({ where: { id } });
  }

  async testConfig(id: string) {
    const cfg = await this.getConfig(id);
    const conn: SapConnection = {
      baseUrl: cfg.baseUrl, username: cfg.username || undefined,
      password: cfg.password || undefined, clientId: cfg.clientId || undefined,
      authType: cfg.authType, timeout: cfg.timeout, retryCount: 1, retryDelay: 1000,
    };
    return this.sapClient.testConnection(conn);
  }

  // ─── Data Mappings ───────────────────────────────

  async createMapping(dto: any) {
    // Parse fieldsJson if it's a string
    if (typeof dto.fieldsJson === 'string') {
      dto.fieldsJson = JSON.parse(dto.fieldsJson);
    }
    return this.prisma.dataMapping.create({ data: dto });
  }

  async getMappings(configId?: string) {
    const where: any = {};
    if (configId) where.configId = configId;
    return this.prisma.dataMapping.findMany({ where, include: { config: { select: { id: true, name: true, code: true } } }, orderBy: { entity: 'asc' } });
  }

  async getMapping(id: string) {
    const m = await this.prisma.dataMapping.findUnique({ where: { id }, include: { config: true } });
    if (!m) throw new NotFoundException('Mapping not found');
    return m;
  }

  async updateMapping(id: string, dto: any) {
    await this.getMapping(id);
    return this.prisma.dataMapping.update({ where: { id }, data: dto });
  }

  async deleteMapping(id: string) {
    await this.getMapping(id);
    return this.prisma.dataMapping.delete({ where: { id } });
  }

  // ─── Sync ────────────────────────────────────────

  async triggerSync(configId: string, entity: string, direction: string) {
    return this.syncEngine.executeSync(configId, entity, direction as 'import' | 'export');
  }

  async getSyncLogs(configId?: string, entity?: string, limit: number = 50) {
    limit = Number(limit) || 50;
    const where: any = {};
    if (configId) where.configId = configId;
    if (entity) where.entity = entity;
    return this.prisma.syncLog.findMany({
      where,
      include: { config: { select: { id: true, name: true, code: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
