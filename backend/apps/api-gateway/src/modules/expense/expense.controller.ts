import { Controller, Get, Post, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ExpenseService } from './expense.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('OA - Expense')
@Controller('expenses')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT')
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  @Post()
  @Permissions('oa:expense:create')
  @ApiOperation({ summary: 'Submit an expense/reimbursement request' })
  create(@Body() dto: any, @CurrentUser() user: any) {
    return this.expenseService.create({
      ...dto,
      applicantId: user.id,
      applicantName: user.realName || user.username,
    });
  }

  @Get()
  @Permissions('oa:expense:read')
  @ApiOperation({ summary: 'List expense requests' })
  findAll(@CurrentUser() user: any, @Query('all') all?: string) {
    return this.expenseService.findAll(all === 'true' ? undefined : user.id);
  }

  @Get(':id')
  @Permissions('oa:expense:read')
  findOne(@Param('id') id: string) {
    return this.expenseService.findOne(id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @Permissions('oa:expense:create')
  cancel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.expenseService.cancel(id, user.id);
  }
}
