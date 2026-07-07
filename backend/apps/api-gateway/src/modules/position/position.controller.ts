import {
  Controller, Get, Post, Put, Delete,
  Body, Param, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PositionService } from './position.service';
import { CreatePositionDto, UpdatePositionDto } from './dto/position.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Positions')
@Controller('positions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class PositionController {
  constructor(private readonly positionService: PositionService) {}

  @Post()
  @Permissions('employee:create')
  @ApiOperation({ summary: 'Create position' })
  create(@Body() dto: CreatePositionDto) {
    return this.positionService.create(dto);
  }

  @Get()
  @Permissions('employee:read')
  @ApiOperation({ summary: 'List all positions' })
  findAll(@Query('keyword') keyword?: string) {
    return this.positionService.findAll(keyword);
  }

  @Get('active')
  @Permissions('employee:read')
  @ApiOperation({ summary: 'List active positions (for selects/dropdowns)' })
  findAllActive() {
    return this.positionService.findAllActive();
  }

  @Get(':id')
  @Permissions('employee:read')
  @ApiOperation({ summary: 'Get position detail' })
  findOne(@Param('id') id: string) {
    return this.positionService.findOne(id);
  }

  @Put(':id')
  @Permissions('employee:update')
  @ApiOperation({ summary: 'Update position' })
  update(@Param('id') id: string, @Body() dto: UpdatePositionDto) {
    return this.positionService.update(id, dto);
  }

  @Delete(':id')
  @Permissions('employee:delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete position' })
  remove(@Param('id') id: string) {
    return this.positionService.remove(id);
  }
}
