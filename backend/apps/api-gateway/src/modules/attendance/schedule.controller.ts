import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ScheduleService } from './schedule.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Attendance - Schedules')
@Controller('schedules')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class ScheduleController {
  constructor(private readonly service: ScheduleService) {}

  @Post() @Permissions('attendance:manage')
  @ApiOperation({ summary: 'Assign shift (single)' })
  create(@Body() dto: any) { return this.service.create(dto); }

  @Post('batch') @Permissions('attendance:manage')
  @ApiOperation({ summary: 'Batch assign shifts' })
  batchCreate(@Body() dto: { records: any[] }) { return this.service.batchCreate(dto.records); }

  @Get() @Permissions('attendance:read')
  @ApiOperation({ summary: 'Query schedules by date range' })
  findByDateRange(@Query('startDate') startDate: string, @Query('endDate') endDate: string, @Query('employeeId') employeeId?: string) {
    return this.service.findByDateRange(startDate, endDate, employeeId);
  }

  @Delete(':id') @HttpCode(HttpStatus.OK) @Permissions('attendance:manage')
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
