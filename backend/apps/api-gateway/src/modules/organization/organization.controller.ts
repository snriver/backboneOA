import {
  Controller, Get, Post, Put, Delete,
  Body, Param, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OrganizationService } from './organization.service';
import { CreateOrgDto, UpdateOrgDto } from './dto/organization.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Organizations')
@Controller('organizations')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class OrganizationController {
  constructor(private readonly orgService: OrganizationService) {}

  @Post()
  @Permissions('org:create')
  @ApiOperation({ summary: 'Create organization' })
  create(@Body() dto: CreateOrgDto) {
    return this.orgService.create(dto);
  }

  @Get()
  @Permissions('org:read')
  @ApiOperation({ summary: 'Get org tree' })
  findAll() {
    return this.orgService.findAll();
  }

  @Get(':id')
  @Permissions('org:read')
  @ApiOperation({ summary: 'Get org detail' })
  findOne(@Param('id') id: string) {
    return this.orgService.findOne(id);
  }

  @Put(':id')
  @Permissions('org:update')
  @ApiOperation({ summary: 'Update organization' })
  update(@Param('id') id: string, @Body() dto: UpdateOrgDto) {
    return this.orgService.update(id, dto);
  }

  @Delete(':id')
  @Permissions('org:delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete organization' })
  remove(@Param('id') id: string) {
    return this.orgService.remove(id);
  }
}
