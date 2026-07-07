import {
  Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WorkflowService } from './workflow.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Workflow')
@Controller('workflow')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class WorkflowController {
  constructor(private readonly wfService: WorkflowService) {}

  // ── Definitions ──────────────────────────────────

  @Post('definitions')
  @Permissions('workflow:create')
  @ApiOperation({ summary: 'Create process definition' })
  createDef(@Body() dto: any) {
    return this.wfService.createDefinition(dto);
  }

  @Get('definitions')
  @Permissions('workflow:read')
  @ApiOperation({ summary: 'List process definitions' })
  getDefs(@Query('category') category?: string) {
    return this.wfService.getDefinitions(category);
  }

  @Get('definitions/:id')
  @Permissions('workflow:read')
  getDef(@Param('id') id: string) {
    return this.wfService.getDefinition(id);
  }

  @Put('definitions/:id')
  @Permissions('workflow:update')
  updateDef(@Param('id') id: string, @Body() dto: any) {
    return this.wfService.updateDefinition(id, dto);
  }

  @Delete('definitions/:id')
  @Permissions('workflow:delete')
  @HttpCode(HttpStatus.OK)
  deleteDef(@Param('id') id: string) {
    return this.wfService.deleteDefinition(id);
  }

  // ── Instances ────────────────────────────────────

  @Post('instances')
  @Permissions('workflow:start')
  @ApiOperation({ summary: 'Start a process instance' })
  startProcess(@Body() dto: any, @CurrentUser() user: any) {
    return this.wfService.startProcess({
      ...dto,
      applicantId: user.id,
      applicantName: user.realName || user.username,
    });
  }

  @Get('instances/my')
  @Permissions('workflow:read')
  @ApiOperation({ summary: 'My submitted processes' })
  getMyInstances(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.wfService.getMyInstances(user.id, status);
  }

  @Get('instances/:id')
  @Permissions('workflow:read')
  getInstance(@Param('id') id: string) {
    return this.wfService.getInstance(id);
  }

  @Post('instances/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @Permissions('workflow:start')
  cancelInstance(@Param('id') id: string, @CurrentUser() user: any) {
    return this.wfService.cancelInstance(id, user.id);
  }

  // ── Tasks ────────────────────────────────────────

  @Get('tasks/my')
  @Permissions('workflow:read')
  @ApiOperation({ summary: 'My pending/done approval tasks' })
  getMyTasks(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.wfService.getMyTasks(user.id, status);
  }

  @Get('tasks/count')
  @Permissions('workflow:read')
  @ApiOperation({ summary: 'Count of my pending tasks' })
  getMyTaskCount(@CurrentUser() user: any) {
    return this.wfService.getMyTaskCount(user.id);
  }

  @Post('tasks/:id/complete')
  @HttpCode(HttpStatus.OK)
  @Permissions('workflow:approve')
  @ApiOperation({ summary: 'Approve or reject a task' })
  completeTask(
    @Param('id') id: string,
    @Body() dto: { action: 'approved' | 'rejected'; comment?: string },
    @CurrentUser() user: any,
  ) {
    return this.wfService.completeTask(id, user.id, dto);
  }
}
