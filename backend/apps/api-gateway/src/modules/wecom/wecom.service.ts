import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { WecomClientService } from './wecom-client.service';

@Injectable()
export class WecomService {
  private readonly logger = new Logger(WecomService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly wecomClient: WecomClientService,
  ) {}

  /**
   * Get JS-SDK config for the frontend.
   */
  async getJsConfig(url: string) {
    return this.wecomClient.getJsConfig(url);
  }

  /**
   * Handle WeCom OAuth callback — link WeCom user to SmartHub user.
   */
  async handleOAuthCallback(code: string) {
    const wecomUserId = await this.wecomClient.getUserIdByCode(code);
    if (!wecomUserId) return { success: false, error: 'Failed to get WeCom user ID' };

    // Check if this WeCom user is already linked
    const existingUser = await this.prisma.user.findFirst({
      where: { wecomUserId },
      select: { id: true, username: true, status: true },
    });

    if (existingUser) {
      if (existingUser.status !== 1) {
        return { success: false, error: 'Account is disabled' };
      }
      return { success: true, userId: existingUser.id, username: existingUser.username, linked: true };
    }

    // Fetch WeCom user info to auto-create
    const wxInfo = await this.wecomClient.getUserInfo(wecomUserId);
    return {
      success: true,
      wecomUserId,
      wecomInfo: wxInfo ? { name: wxInfo.name, email: wxInfo.email, mobile: wxInfo.mobile } : null,
      linked: false,
      suggest: 'Auto-registration available',
    };
  }

  /**
   * Send approval notification to a user via WeCom.
   */
  async sendApprovalNotification(
    userId: string,
    taskTitle: string,
    taskDescription: string,
    taskUrl: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.wecomUserId) {
      this.logger.log(`User ${userId} has no WeCom linked, skipping push`);
      return { sent: false, reason: 'No WeCom linked' };
    }

    const sent = await this.wecomClient.sendApprovalCard(
      user.wecomUserId,
      taskTitle,
      taskDescription,
      taskUrl,
    );

    return { sent };
  }

  /**
   * Send message to multiple users.
   */
  async sendBatchMessage(userIds: string[], content: string) {
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds }, wecomUserId: { not: null } },
      select: { wecomUserId: true },
    });

    const wecomIds = users.map((u) => u.wecomUserId!).filter(Boolean);
    if (wecomIds.length === 0) return { sent: false, reason: 'No WeCom users found' };

    const sent = await this.wecomClient.sendTextMessage(wecomIds, content);
    return { sent, recipients: wecomIds.length };
  }

  /**
   * Sync WeCom departments → SmartHub organizations.
   */
  async syncDepartments() {
    const departments = await this.wecomClient.getDepartmentList();
    let created = 0;

    for (const dept of departments) {
      const existing = await this.prisma.organization.findFirst({
        where: { code: `wecom_${dept.id}` },
      });

      if (!existing) {
        await this.prisma.organization.create({
          data: {
            name: dept.name,
            code: `wecom_${dept.id}`,
            sortOrder: dept.order || 0,
          },
        });
        created++;
      }
    }

    this.logger.log(`WeCom sync: ${created} new depts from ${departments.length} total`);
    return { total: departments.length, created };
  }

  /**
   * Sync WeCom users → SmartHub users.
   */
  async syncUsers(departmentId: string) {
    const wxUsers = await this.wecomClient.getDepartmentUsers(departmentId);
    let created = 0;
    let linked = 0;

    for (const wxUser of wxUsers) {
      if (!wxUser.userid) continue;

      const existing = await this.prisma.user.findFirst({
        where: { wecomUserId: wxUser.userid },
      });

      if (existing) {
        // Update linked info
        await this.prisma.user.update({
          where: { id: existing.id },
          data: {
            email: wxUser.email || existing.email,
            phone: wxUser.mobile || existing.phone,
            realName: wxUser.name || existing.realName,
          },
        });
        linked++;
      } else {
        // Create new user
        const username = `wx_${wxUser.userid}`;
        const existUsername = await this.prisma.user.findUnique({ where: { username } });
        if (!existUsername) {
          await this.prisma.user.create({
            data: {
              username,
              realName: wxUser.name || wxUser.userid,
              email: wxUser.email,
              phone: wxUser.mobile,
              wecomUserId: wxUser.userid,
              passwordHash: '', // WeCom OAuth only
              status: 1,
            },
          });
          created++;
        }
      }
    }

    this.logger.log(`WeCom user sync: ${created} new, ${linked} linked from ${wxUsers.length} total`);
    return { total: wxUsers.length, created, linked };
  }
}
