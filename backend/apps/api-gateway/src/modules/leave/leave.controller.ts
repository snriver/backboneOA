import { Controller, Get, Post, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LeaveService } from './leave.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('OA - Leave')
@Controller('leaves')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  @Post()
  @Permissions('oa:leave:create')
  @ApiOperation({ summary: 'Submit a leave request' })
  create(@Body() dto: any, @CurrentUser() user: any) {
    return this.leaveService.create({
      ...dto,
      applicantId: user.id,
      applicantName: user.realName || user.username,
    });
  }

  @Get()
  @Permissions('oa:leave:read')
  @ApiOperation({ summary: 'List leave requests' })
  findAll(@CurrentUser() user: any, @Query('all') all?: string) {
    return this.leaveService.findAll(all === 'true' ? undefined : user.id);
  }

  @Get(':id')
  @Permissions('oa:leave:read')
  findOne(@Param('id') id: string) {
    return this.leaveService.findOne(id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @Permissions('oa:leave:create')
  cancel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.leaveService.cancel(id, user.id);
  }
}
