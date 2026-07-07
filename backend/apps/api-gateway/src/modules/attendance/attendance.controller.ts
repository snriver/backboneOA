import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Attendance - Records')
@Controller('attendance')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class AttendanceController {
  constructor(private readonly service: AttendanceService) {}

  @Post('check-in')
  @Permissions('attendance:checkin')
  @ApiOperation({ summary: 'Employee check-in (device/manual/GPS)' })
  checkIn(@Body() dto: any, @CurrentUser() user: any) {
    return this.service.checkIn({
      employeeId: dto.employeeId || user.id,
      employeeNo: dto.employeeNo || '',
      employeeName: dto.employeeName || user.realName || user.username,
      source: dto.source, deviceId: dto.deviceId, deviceName: dto.deviceName,
      location: dto.location, latitude: dto.latitude, longitude: dto.longitude,
    });
  }

  @Post('check-out')
  @Permissions('attendance:checkin')
  @ApiOperation({ summary: 'Employee check-out' })
  checkOut(@Body() dto: any, @CurrentUser() user: any) {
    return this.service.checkOut({
      employeeId: dto.employeeId || user.id,
      source: dto.source, deviceId: dto.deviceId, deviceName: dto.deviceName,
    });
  }

  @Get('records')
  @Permissions('attendance:read')
  @ApiOperation({ summary: 'Query attendance records' })
  findAll(
    @Query('page') page?: number, @Query('pageSize') pageSize?: number,
    @Query('employeeId') employeeId?: string, @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string, @Query('status') status?: string,
    @Query('orgId') orgId?: string,
  ) {
    return this.service.findAll({ page, pageSize, employeeId, startDate, endDate, status, orgId });
  }

  @Get('today-stats')
  @Permissions('attendance:read')
  @ApiOperation({ summary: 'Today attendance summary' })
  todayStats() { return this.service.getTodayStats(); }

  @Get('monthly-report')
  @Permissions('attendance:read')
  @ApiOperation({ summary: 'Monthly attendance report for charts' })
  monthlyReport(@Query('year') year?: number, @Query('month') month?: number) {
    const now = new Date();
    return this.service.getMonthlyReport(year || now.getFullYear(), month || (now.getMonth() + 1));
  }
}
