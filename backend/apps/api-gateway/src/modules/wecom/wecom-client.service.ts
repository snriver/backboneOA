import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * WeChat Work (WeCom) API Client
 *
 * API docs: https://developer.work.weixin.qq.com/document
 *
 * Core capabilities:
 * - Access token management (cached, auto-refresh)
 * - JS-SDK signature generation
 * - OAuth2 login (authorization code → user identity)
 * - Message push (text, news, template cards)
 * - User/department sync
 */

@Injectable()
export class WecomClientService {
  private readonly logger = new Logger(WecomClientService.name);
  private accessToken: string | null = null;
  private tokenExpiresAt = 0;
  private jsTicket: string | null = null;
  private ticketExpiresAt = 0;

  constructor(private readonly configService: ConfigService) {}

  // ─── Access Token ────────────────────────────────

  async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 60000) {
      return this.accessToken!;
    }

    const corpId = this.configService.get<string>('WECOM_CORP_ID');
    const secret = this.configService.get<string>('WECOM_SECRET');

    if (!corpId || !secret) {
      this.logger.warn('WeCom credentials not configured — using dev mode');
      return 'dev-mode-no-wecom-config';
    }

    try {
      const url = `https://qyapi.weixin.qq.com/cgi-bin/gettoken?corpid=${corpId}&corpsecret=${secret}`;
      const res = await fetch(url);
      const data = await res.json() as any;

      if (data.errcode !== 0) {
        throw new Error(`WeCom token error: ${data.errmsg} (${data.errcode})`);
      }

      this.accessToken = data.access_token;
      this.tokenExpiresAt = Date.now() + (data.expires_in || 7200) * 1000;
      this.logger.log('WeCom access token refreshed');
      return this.accessToken!;
    } catch (err: any) {
      this.logger.error(`Failed to get WeCom token: ${err.message}`);
      throw err;
    }
  }

  // ─── JS-SDK Ticket ───────────────────────────────

  async getJsApiTicket(): Promise<string> {
    if (this.jsTicket && Date.now() < this.ticketExpiresAt - 60000) {
      return this.jsTicket!;
    }

    const token = await this.getAccessToken();
    // Dev mode: no WeCom configured
    if (token === 'dev-mode-no-wecom-config') {
      return 'dev-mode-ticket';
    }
    try {
      const url = `https://qyapi.weixin.qq.com/cgi-bin/get_jsapi_ticket?access_token=${token}`;
      const res = await fetch(url);
      const data = await res.json() as any;

      if (data.errcode !== 0) {
        throw new Error(`WeCom ticket error: ${data.errmsg}`);
      }

      this.jsTicket = data.ticket;
      this.ticketExpiresAt = Date.now() + (data.expires_in || 7200) * 1000;
      return this.jsTicket!;
    } catch (err: any) {
      this.logger.error(`Failed to get JS ticket: ${err.message}`);
      throw err;
    }
  }

  /**
   * Generate JS-SDK signature for a given URL.
   * Frontend uses this to call wx.config().
   */
  async getJsConfig(url: string) {
    const ticket = await this.getJsApiTicket();
    const nonceStr = crypto.randomBytes(16).toString('hex');
    const timestamp = Math.floor(Date.now() / 1000);

    const signStr = `jsapi_ticket=${ticket}&noncestr=${nonceStr}&timestamp=${timestamp}&url=${url}`;

    const signature = crypto.createHash('sha1').update(signStr).digest('hex');

    return {
      corpId: this.configService.get<string>('WECOM_CORP_ID'),
      agentId: this.configService.get<string>('WECOM_AGENT_ID'),
      timestamp,
      nonceStr,
      signature,
    };
  }

  // ─── OAuth2 Login ────────────────────────────────

  getOAuthUrl(redirectUri: string, state = 'login'): string {
    const corpId = this.configService.get<string>('WECOM_CORP_ID');
    const encoded = encodeURIComponent(redirectUri);
    return `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${corpId}&redirect_uri=${encoded}&response_type=code&scope=snsapi_base&state=${state}#wechat_redirect`;
  }

  async getUserIdByCode(code: string): Promise<string | null> {
    const token = await this.getAccessToken();
    try {
      const url = `https://qyapi.weixin.qq.com/cgi-bin/auth/getuserinfo?access_token=${token}&code=${code}`;
      const res = await fetch(url);
      const data = await res.json() as any;

      if (data.errcode !== 0) {
        throw new Error(`WeCom auth error: ${data.errmsg}`);
      }

      return data.UserId || data.userid || null;
    } catch (err: any) {
      this.logger.error(`WeCom OAuth failed: ${err.message}`);
      return null;
    }
  }

  async getUserInfo(userId: string): Promise<any> {
    const token = await this.getAccessToken();
    try {
      const url = `https://qyapi.weixin.qq.com/cgi-bin/user/get?access_token=${token}&userid=${userId}`;
      const res = await fetch(url);
      const data = await res.json() as any;
      return data.errcode === 0 ? data : null;
    } catch {
      return null;
    }
  }

  // ─── Message Push ────────────────────────────────

  async sendTextMessage(userIds: string[], content: string): Promise<boolean> {
    const token = await this.getAccessToken();
    if (token === 'dev-mode-no-wecom-config') { this.logger.log(`[DEV] Would send to ${userIds.length} users: ${content}`); return true; }
    const agentId = this.configService.get<string>('WECOM_AGENT_ID');

    try {
      const body = {
        touser: userIds.join('|'),
        msgtype: 'text',
        agentid: Number(agentId) || 0,
        text: { content },
        safe: 0,
      };

      const res = await fetch(
        `https://qyapi.weixin.qq.com/cgi-bin/message/send?access_token=${token}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
      );
      const data = await res.json() as any;

      if (data.errcode !== 0) {
        this.logger.warn(`WeCom message failed: ${data.errmsg}`);
        return false;
      }
      this.logger.log(`WeCom message sent to ${userIds.length} user(s)`);
      return true;
    } catch (err: any) {
      this.logger.error(`WeCom message error: ${err.message}`);
      return false;
    }
  }

  /**
   * Send a template card notification (approval notification).
   */
  async sendApprovalCard(
    userId: string,
    title: string,
    description: string,
    url: string,
  ): Promise<boolean> {
    const token = await this.getAccessToken();
    if (token === 'dev-mode-no-wecom-config') { this.logger.log(`[DEV] Would send card to ${userId}: ${title}`); return true; }
    const agentId = this.configService.get<string>('WECOM_AGENT_ID');

    try {
      const body = {
        touser: userId,
        msgtype: 'textcard',
        agentid: Number(agentId) || 0,
        textcard: {
          title,
          description,
          url,
          btntxt: 'View Details',
        },
      };

      const res = await fetch(
        `https://qyapi.weixin.qq.com/cgi-bin/message/send?access_token=${token}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
      );
      const data = await res.json() as any;

      return data.errcode === 0;
    } catch {
      return false;
    }
  }

  // ─── Department / User Sync ──────────────────────

  async getDepartmentList(parentId?: string): Promise<any[]> {
    const token = await this.getAccessToken();
    try {
      const idParam = parentId ? `&id=${parentId}` : '';
      const url = `https://qyapi.weixin.qq.com/cgi-bin/department/list?access_token=${token}${idParam}`;
      const res = await fetch(url);
      const data = await res.json() as any;
      return data.errcode === 0 ? (data.department || []) : [];
    } catch {
      return [];
    }
  }

  async getDepartmentUsers(departmentId: string, fetchChild = 1): Promise<any[]> {
    const token = await this.getAccessToken();
    try {
      const url = `https://qyapi.weixin.qq.com/cgi-bin/user/list?access_token=${token}&department_id=${departmentId}&fetch_child=${fetchChild}`;
      const res = await fetch(url);
      const data = await res.json() as any;
      return data.errcode === 0 ? (data.userlist || []) : [];
    } catch {
      return [];
    }
  }
}
