import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WecomService } from './wecom.service';
import { WecomClientService } from './wecom-client.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('WeCom')
@Controller('wecom')
export class WecomController {
  constructor(
    private readonly wecomService: WecomService,
    private readonly wecomClient: WecomClientService,
  ) {}

  @Get('js-config')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Get JS-SDK config for WeCom frontend' })
  getJsConfig(@Query('url') url: string) {
    return this.wecomService.getJsConfig(url || '');
  }

  @Get('oauth/callback')
  @Public()
  @ApiOperation({ summary: 'WeCom OAuth2 callback — exchange code for user' })
  oauthCallback(@Query('code') code: string) {
    return this.wecomService.handleOAuthCallback(code);
  }

  @Get('oauth/url')
  @Public()
  @ApiOperation({ summary: 'Get WeCom OAuth2 authorization URL' })
  getOAuthUrl(@Query('redirectUri') redirectUri: string) {
    return { url: this.wecomClient.getOAuthUrl(redirectUri || '') };
  }

  @Post('sync/users')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('integration:sync')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Sync WeCom users to SmartHub' })
  syncUsers(@Body('departmentId') departmentId: string) {
    return this.wecomService.syncUsers(departmentId || '1');
  }

  @Post('sync/departments')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('integration:sync')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Sync WeCom departments to SmartHub orgs' })
  syncDepartments() {
    return this.wecomService.syncDepartments();
  }

  @Post('notify/approval')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('workflow:approve')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Send WeCom approval notification' })
  sendApproval(@Body() dto: { userId: string; title: string; description: string; url: string }) {
    return this.wecomService.sendApprovalNotification(dto.userId, dto.title, dto.description, dto.url);
  }

  @Post('notify/batch')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('integration:sync')
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Send batch WeCom message' })
  sendBatch(@Body() dto: { userIds: string[]; content: string }) {
    return this.wecomService.sendBatchMessage(dto.userIds, dto.content);
  }
}
