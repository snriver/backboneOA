import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IntegrationService } from './integration.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Integration')
@Controller('integration')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class IntegrationController {
  constructor(private readonly service: IntegrationService) {}

  // ── Configs ──────────────────────────────────────

  @Post('configs') @Permissions('integration:manage')
  @ApiOperation({ summary: 'Create integration config (SAP connection)' })
  createConfig(@Body() dto: any) { return this.service.createConfig(dto); }

  @Get('configs') @Permissions('integration:read')
  @ApiOperation({ summary: 'List integration configs' })
  getConfigs() { return this.service.getConfigs(); }

  @Get('configs/:id') @Permissions('integration:read')
  getConfig(@Param('id') id: string) { return this.service.getConfig(id); }

  @Put('configs/:id') @Permissions('integration:manage')
  updateConfig(@Param('id') id: string, @Body() dto: any) { return this.service.updateConfig(id, dto); }

  @Delete('configs/:id') @HttpCode(HttpStatus.OK) @Permissions('integration:manage')
  deleteConfig(@Param('id') id: string) { return this.service.deleteConfig(id); }

  @Post('configs/:id/test') @HttpCode(HttpStatus.OK) @Permissions('integration:manage')
  @ApiOperation({ summary: 'Test SAP connection' })
  testConfig(@Param('id') id: string) { return this.service.testConfig(id); }

  // ── Mappings ─────────────────────────────────────

  @Post('mappings') @Permissions('integration:manage')
  @ApiOperation({ summary: 'Create data mapping' })
  createMapping(@Body() dto: any) { return this.service.createMapping(dto); }

  @Get('mappings') @Permissions('integration:read')
  @ApiOperation({ summary: 'List data mappings' })
  getMappings(@Query('configId') configId?: string) { return this.service.getMappings(configId); }

  @Get('mappings/:id') @Permissions('integration:read')
  getMapping(@Param('id') id: string) { return this.service.getMapping(id); }

  @Put('mappings/:id') @Permissions('integration:manage')
  updateMapping(@Param('id') id: string, @Body() dto: any) { return this.service.updateMapping(id, dto); }

  @Delete('mappings/:id') @HttpCode(HttpStatus.OK) @Permissions('integration:manage')
  deleteMapping(@Param('id') id: string) { return this.service.deleteMapping(id); }

  // ── Sync ─────────────────────────────────────────

  @Post('sync') @Permissions('integration:sync')
  @ApiOperation({ summary: 'Trigger bi-directional sync' })
  triggerSync(@Body() dto: { configId: string; entity: string; direction: string }) {
    return this.service.triggerSync(dto.configId, dto.entity, dto.direction);
  }

  @Get('sync-logs') @Permissions('integration:read')
  @ApiOperation({ summary: 'View sync operation logs' })
  getSyncLogs(@Query('configId') configId?: string, @Query('entity') entity?: string, @Query('limit') limit?: number) {
    return this.service.getSyncLogs(configId, entity, limit);
  }
}
