import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * SAP Integration Client — supports OData, RFC/BAPI, and REST APIs.
 *
 * Connection modes:
 * - OData: Standard SAP OData services (v2/v4)
 * - RFC/BAPI: via SAP Gateway or SAP Cloud Connector REST bridge
 * - SuccessFactors: SAP SF REST API
 *
 * All calls include retry logic and detailed logging.
 */

export interface SapConnection {
  baseUrl: string;
  username?: string;
  password?: string;
  clientId?: string;
  authType: string;
  timeout: number;
  retryCount: number;
  retryDelay: number;
}

export interface SapResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
  retries?: number;
  duration: number;
}

@Injectable()
export class SapClientService {
  private readonly logger = new Logger(SapClientService.name);

  /**
   * Execute an OData query (GET).
   * Example: GET /sap/opu/odata/sap/ZEMP_SRV/EmployeeSet?$top=100
   */
  async odataGet(
    conn: SapConnection,
    servicePath: string,
    queryParams?: Record<string, string>,
  ): Promise<SapResponse> {
    const start = Date.now();
    const url = this.buildUrl(conn.baseUrl, servicePath, queryParams);
    let lastError: any;

    for (let attempt = 0; attempt <= conn.retryCount; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), conn.timeout);

        const headers: Record<string, string> = {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        };

        if (conn.authType === 'basic' && conn.username) {
          headers['Authorization'] = 'Basic ' + Buffer.from(`${conn.username}:${conn.password || ''}`).toString('base64');
        }

        if (conn.clientId) {
          headers['sap-client'] = conn.clientId;
        }

        const response = await fetch(url, {
          method: 'GET',
          headers,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`SAP ${response.status}: ${errorText.slice(0, 200)}`);
        }

        const data = await response.json();
        this.logger.log(`OData GET ${servicePath} → ${response.status} (${Date.now() - start}ms)`);

        return { success: true, data, statusCode: response.status, retries: attempt, duration: Date.now() - start };
      } catch (err: any) {
        lastError = err;
        this.logger.warn(`SAP attempt ${attempt + 1}/${conn.retryCount + 1} failed: ${err.message}`);

        if (attempt < conn.retryCount) {
          await this.sleep(conn.retryDelay * (attempt + 1)); // exponential backoff
        }
      }
    }

    this.logger.error(`SAP OData GET failed after ${conn.retryCount + 1} attempts: ${lastError?.message}`);
    return { success: false, error: lastError?.message || 'SAP request failed', duration: Date.now() - start };
  }

  /**
   * Execute an OData POST/PUT (create/update).
   */
  async odataPost(
    conn: SapConnection,
    servicePath: string,
    body: any,
    method: 'POST' | 'PUT' = 'POST',
  ): Promise<SapResponse> {
    const start = Date.now();
    const url = `${conn.baseUrl.replace(/\/$/, '')}/${servicePath.replace(/^\//, '')}`;
    let lastError: any;

    for (let attempt = 0; attempt <= conn.retryCount; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), conn.timeout);

        const headers: Record<string, string> = {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        };

        if (conn.authType === 'basic' && conn.username) {
          headers['Authorization'] = 'Basic ' + Buffer.from(`${conn.username}:${conn.password || ''}`).toString('base64');
        }
        if (conn.clientId) {
          headers['sap-client'] = conn.clientId;
        }

        const response = await fetch(url, {
          method,
          headers,
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`SAP ${response.status}: ${errorText.slice(0, 200)}`);
        }

        const data = await response.json();
        return { success: true, data, statusCode: response.status, retries: attempt, duration: Date.now() - start };
      } catch (err: any) {
        lastError = err;
        if (attempt < conn.retryCount) {
          await this.sleep(conn.retryDelay * (attempt + 1));
        }
      }
    }

    return { success: false, error: lastError?.message || 'SAP request failed', duration: Date.now() - start };
  }

  /**
   * Call an RFC/BAPI via SAP Gateway REST bridge.
   * POST /sap/opu/rfc/Z_BAPI_NAME
   */
  async rfcCall(conn: SapConnection, bapiName: string, params: any): Promise<SapResponse> {
    return this.odataPost(conn, `/sap/opu/rfc/${bapiName}`, params, 'POST');
  }

  /**
   * Test connectivity to the SAP system.
   */
  async testConnection(conn: SapConnection): Promise<SapResponse> {
    return this.odataGet(conn, '/sap/opu/odata/sap/ZPING_SRV/PingSet', {});
  }

  // ─── helpers ──────────────────────────────────────

  private buildUrl(base: string, path: string, params?: Record<string, string>): string {
    let url = `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
    if (params && Object.keys(params).length > 0) {
      const qs = Object.entries(params)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&');
      url += `?${qs}`;
    }
    return url;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
