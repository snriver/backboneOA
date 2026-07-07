import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FormTemplateService } from './form-template.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Workflow - Forms')
@Controller('form-templates')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class FormTemplateController {
  constructor(private readonly ftService: FormTemplateService) {}

  @Post()
  @Permissions('workflow:create')
  @ApiOperation({ summary: 'Create form template' })
  create(@Body() dto: any) {
    return this.ftService.create(dto);
  }

  @Get()
  @Permissions('workflow:read')
  @ApiOperation({ summary: 'List form templates' })
  findAll() {
    return this.ftService.findAll();
  }

  @Get(':id')
  @Permissions('workflow:read')
  findOne(@Param('id') id: string) {
    return this.ftService.findOne(id);
  }

  @Put(':id')
  @Permissions('workflow:update')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.ftService.update(id, dto);
  }

  @Delete(':id')
  @Permissions('workflow:delete')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string) {
    return this.ftService.remove(id);
  }
}
