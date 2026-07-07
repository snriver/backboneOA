import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SystemService } from './system.service';
import { CreateDictDto, UpdateDictDto } from './dto/system.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('System')
@Controller('system')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  // ─── Data Dictionary ───────────────────────────────

  @Get('dicts/groups')
  @Permissions('system:config:read')
  @ApiOperation({ summary: 'Get all dict groups (for frontend selects)' })
  getDictGroups() {
    return this.systemService.getDictGroups();
  }

  @Get('dicts/:groupCode')
  @Permissions('system:config:read')
  @ApiOperation({ summary: 'Get dict entries by group code' })
  getDictByGroup(@Param('groupCode') groupCode: string) {
    return this.systemService.getDictByGroup(groupCode);
  }

  @Post('dicts')
  @Permissions('system:config:create')
  @ApiOperation({ summary: 'Create dict entry' })
  createDict(@Body() dto: CreateDictDto) {
    return this.systemService.createDict(dto);
  }

  @Put('dicts/:id')
  @Permissions('system:config:update')
  @ApiOperation({ summary: 'Update dict entry' })
  updateDict(@Param('id') id: string, @Body() dto: UpdateDictDto) {
    return this.systemService.updateDict(id, dto);
  }

  @Delete('dicts/:id')
  @Permissions('system:config:delete')
  @ApiOperation({ summary: 'Delete dict entry' })
  deleteDict(@Param('id') id: string) {
    return this.systemService.deleteDict(id);
  }

  // ─── System Config ────────────────────────────────

  @Get('configs')
  @Permissions('system:config:read')
  @ApiOperation({ summary: 'List all system configs' })
  getConfigs() {
    return this.systemService.getConfigs();
  }

  @Get('configs/:key')
  @Permissions('system:config:read')
  @ApiOperation({ summary: 'Get config value by key' })
  getConfig(@Param('key') key: string) {
    return this.systemService.getConfig(key);
  }

  @Put('configs/:key')
  @Permissions('system:config:update')
  @ApiOperation({ summary: 'Set config value' })
  setConfig(@Param('key') key: string, @Body('value') value: string) {
    return this.systemService.setConfig(key, value);
  }
}
