import { Module } from '@nestjs/common';
import { ShiftController } from './shift.controller';
import { ShiftService } from './shift.service';
import { ScheduleController } from './schedule.controller';
import { ScheduleService } from './schedule.service';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { DeviceController } from './device.controller';
import { DeviceService } from './device.service';

@Module({
  controllers: [ShiftController, ScheduleController, AttendanceController, DeviceController],
  providers: [ShiftService, ScheduleService, AttendanceService, DeviceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
