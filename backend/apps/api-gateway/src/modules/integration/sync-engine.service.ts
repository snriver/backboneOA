import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SapClientService, SapConnection } from './sap-client.service';

/**
 * Bi-directional Sync Engine
 * Imports/exports data between SmartHub and SAP based on DataMapping configs.
 *
 * Sync flow:
 * 1. Load DataMapping → get field mappings + direction
 * 2. For Import: fetch from SAP → transform → upsert into SmartHub
 * 3. For Export: fetch from SmartHub → transform → push to SAP
 * 4. Log results to SyncLog
 */

interface FieldMapping {
  source: string;    // SAP field name
  target: string;    // SmartHub field name
  transform?: string; // uppercase, lowercase, date, number, boolean, reverse
}

@Injectable()
export class SyncEngineService {
  private readonly logger = new Logger(SyncEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sapClient: SapClientService,
  ) {}

  /**
   * Execute a full sync for a given entity.
   */
  async executeSync(configId: string, entity: string, direction: 'import' | 'export') {
    const mapping = await this.prisma.dataMapping.findUnique({
      where: { configId_entity: { configId, entity } },
      include: { config: true },
    });

    if (!mapping || !mapping.syncEnabled) {
      throw new Error(`No active mapping for ${entity}`);
    }

    // Create sync log
    const syncLog = await this.prisma.syncLog.create({
      data: { configId, entity, direction, status: 'running', startedAt: new Date() },
    });

    const fields = (mapping.fieldsJson as any) as FieldMapping[];
    const conn: SapConnection = {
      baseUrl: mapping.config.baseUrl,
      username: mapping.config.username || undefined,
      password: mapping.config.password || undefined,
      clientId: mapping.config.clientId || undefined,
      authType: mapping.config.authType,
      timeout: mapping.config.timeout,
      retryCount: mapping.config.retryCount,
      retryDelay: mapping.config.retryDelay,
    };

    try {
      let recordCount = 0;
      let errorCount = 0;

      if (direction === 'import') {
        const result = await this.importFromSap(conn, entity, fields);
        recordCount = result.created + result.updated;
        errorCount = result.errors;
      } else {
        const result = await this.exportToSap(conn, entity, fields);
        recordCount = result.synced;
        errorCount = result.errors;
      }

      await this.prisma.syncLog.update({
        where: { id: syncLog.id },
        data: { status: 'success', recordCount, errorCount, completedAt: new Date() },
      });

      // Update last sync timestamp
      await this.prisma.dataMapping.update({
        where: { id: mapping.id },
        data: { lastSyncAt: new Date() },
      });

      this.logger.log(`Sync ${entity}/${direction} complete: ${recordCount} records, ${errorCount} errors`);
      return { syncLogId: syncLog.id, recordCount, errorCount, status: 'success' };
    } catch (err: any) {
      await this.prisma.syncLog.update({
        where: { id: syncLog.id },
        data: { status: 'failed', errorDetail: err.message, completedAt: new Date() },
      });
      throw err;
    }
  }

  /**
   * Import: SAP → SmartHub
   */
  private async importFromSap(conn: SapConnection, entity: string, fields: FieldMapping[]) {
    let created = 0, updated = 0, errors = 0;

    try {
      // Fetch from SAP (configurable endpoint per entity)
      const sapEndpoint = this.getOdataEndpoint(entity);
      const response = await this.sapClient.odataGet(conn, sapEndpoint, { '$top': '1000' });

      if (!response.success || !response.data) {
        errors++;
        return { created, updated, errors };
      }

      // Extract results (OData wraps in {d: {results: [...]}})
      const records = this.extractOdataResults(response.data);
      this.logger.log(`Fetched ${records.length} ${entity} records from SAP`);

      for (const sapRecord of records) {
        try {
          // Transform using field mappings
          const smartHubData = this.transformRecord(sapRecord, fields, 'import');

          // Upsert into SmartHub
          await this.upsertEntity(entity, smartHubData, fields);

          created++;
        } catch (err: any) {
          this.logger.warn(`Failed to import ${entity} record: ${err.message}`);
          errors++;
        }
      }
    } catch (err: any) {
      this.logger.error(`Import ${entity} failed: ${err.message}`);
      errors++;
    }

    return { created, updated, errors };
  }

  /**
   * Export: SmartHub → SAP
   */
  private async exportToSap(conn: SapConnection, entity: string, fields: FieldMapping[]) {
    let synced = 0, errors = 0;

    try {
      // Fetch from SmartHub
      const records = await this.fetchEntity(entity);

      for (const record of records) {
        try {
          // Transform
          const sapData = this.transformRecord(record, fields, 'export');

          // Push to SAP
          const sapEndpoint = this.getOdataEndpoint(entity);
          await this.sapClient.odataPost(conn, sapEndpoint, sapData, 'PUT');

          synced++;
        } catch (err: any) {
          this.logger.warn(`Failed to export ${entity} record: ${err.message}`);
          errors++;
        }
      }
    } catch (err: any) {
      this.logger.error(`Export ${entity} failed: ${err.message}`);
      errors++;
    }

    return { synced, errors };
  }

  // ─── Entity-specific helpers ──────────────────────

  private getOdataEndpoint(entity: string): string {
    const endpoints: Record<string, string> = {
      employee: '/sap/opu/odata/sap/ZHR_EMP_SRV/EmployeeSet',
      org: '/sap/opu/odata/sap/ZHR_ORG_SRV/OrgSet',
      attendance: '/sap/opu/odata/sap/ZHR_ATT_SRV/AttendanceSet',
    };
    return endpoints[entity] || `/sap/opu/odata/sap/${entity}`;
  }

  private extractOdataResults(data: any): any[] {
    if (Array.isArray(data)) return data;
    if (data?.d?.results) return data.d.results;
    if (data?.value) return data.value;
    if (data?.results) return data.results;
    return [];
  }

  private transformRecord(source: Record<string, any>, fields: FieldMapping[], direction: string): Record<string, any> {
    const result: Record<string, any> = {};

    for (const mapping of fields) {
      const fromField = direction === 'import' ? mapping.source : mapping.target;
      const toField = direction === 'import' ? mapping.target : mapping.source;
      let value = source[fromField];

      // Apply transformation
      if (mapping.transform && value !== undefined && value !== null) {
        switch (mapping.transform) {
          case 'uppercase': value = String(value).toUpperCase(); break;
          case 'lowercase': value = String(value).toLowerCase(); break;
          case 'number': value = Number(value); break;
          case 'boolean': value = value === 'X' || value === true || value === 'true'; break;
          case 'date': value = new Date(value).toISOString(); break;
        }
      }

      result[toField] = value;
    }

    return result;
  }

  private async upsertEntity(entity: string, data: any, fields: FieldMapping[]) {
    switch (entity) {
      case 'employee': {
        // Find matching employee by employeeNo (which maps from SAP PERNR)
        const sapIdField = fields.find((f) => f.source === 'PERNR');
        const employeeNo = sapIdField ? data[sapIdField.target] : data.employeeNo;

        if (!employeeNo) return;

        const existing = await this.prisma.employee.findUnique({ where: { employeeNo } });
        if (existing) {
          await this.prisma.employee.update({ where: { id: existing.id }, data });
        } else {
          await this.prisma.employee.create({ data: { ...data, employeeNo } as any });
        }
        break;
      }
      case 'org': {
        const code = data.code;
        if (!code) return;
        const existing = await this.prisma.organization.findUnique({ where: { code } });
        if (existing) {
          await this.prisma.organization.update({ where: { id: existing.id }, data: { name: data.name } });
        } else {
          await this.prisma.organization.create({ data: data as any });
        }
        break;
      }
      case 'attendance': {
        // Upsert attendance by employee + date
        if (data.employeeNo && data.recordDate) {
          await this.prisma.attendanceRecord.upsert({
            where: {
              // need a compound unique — using first matching record
              id: (await this.prisma.attendanceRecord.findFirst({
                where: { employeeNo: data.employeeNo, recordDate: new Date(data.recordDate) },
              }))?.id || '',
            },
            update: data,
            create: data,
          });
        }
        break;
      }
    }
  }

  private async fetchEntity(entity: string): Promise<any[]> {
    switch (entity) {
      case 'employee':
        return this.prisma.employee.findMany({ where: { status: 1 } });
      case 'org':
        return this.prisma.organization.findMany();
      case 'attendance':
        return this.prisma.attendanceRecord.findMany({
          where: { recordDate: { gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) } },
        });
      default:
        return [];
    }
  }
}
