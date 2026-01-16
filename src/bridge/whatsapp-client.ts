/**
 * WhatsApp Bridge Client
 * Handles communication with the WhatsApp API for logging and approval requests
 */

import { readFileSync } from 'fs';
import { join } from 'path';

interface WhatsAppConfig {
  apiUrl: string;
  webhookUrl: string;
  adminPhones: string[];
  notificationGroup: string;
}

interface GuardPolicy {
  whatsapp: WhatsAppConfig;
}

export interface ApprovalRequest {
  id: string;
  command: string;
  reason: string;
  riskLevel: string;
  timestamp: Date;
  status: 'pending' | 'approved' | 'denied' | 'timeout';
}

export class WhatsAppClient {
  private config: WhatsAppConfig;
  private pendingApprovals: Map<string, ApprovalRequest> = new Map();

  constructor(policyPath?: string) {
    const configPath = policyPath || join(process.cwd(), 'config', 'guard_policy.json');
    const policyContent = readFileSync(configPath, 'utf-8');
    const policy: GuardPolicy = JSON.parse(policyContent);
    this.config = policy.whatsapp;
  }

  /**
   * Send a log message to WhatsApp (for YELLOW commands)
   */
  async logCommand(command: string, level: string, result?: string): Promise<void> {
    const message = this.formatLogMessage(command, level, result);
    await this.sendMessage(message);
  }

  /**
   * Send a blocked command notification (for BLACKLISTED commands)
   */
  async notifyBlocked(command: string, reason: string): Promise<void> {
    const message = `🚫 *BLOCKED COMMAND*\n\n` +
      `Command: \`${this.truncate(command, 200)}\`\n` +
      `Reason: ${reason}\n` +
      `Time: ${new Date().toISOString()}\n\n` +
      `_This command was hard-blocked by the Execution Guard._`;

    await this.sendMessage(message);
  }

  /**
   * Request approval for a RED command
   * Returns the approval ID for tracking
   */
  async requestApproval(command: string, reason: string, timeoutSeconds: number): Promise<string> {
    const approvalId = this.generateApprovalId();

    const request: ApprovalRequest = {
      id: approvalId,
      command,
      reason,
      riskLevel: 'RED',
      timestamp: new Date(),
      status: 'pending'
    };

    this.pendingApprovals.set(approvalId, request);

    const message = `⚠️ *APPROVAL REQUIRED*\n\n` +
      `ID: \`${approvalId}\`\n` +
      `Command: \`${this.truncate(command, 200)}\`\n` +
      `Risk Level: 🔴 RED\n` +
      `Reason: ${reason}\n` +
      `Timeout: ${timeoutSeconds} seconds\n\n` +
      `Reply with:\n` +
      `✅ \`!approve ${approvalId}\` to execute\n` +
      `❌ \`!deny ${approvalId}\` to block`;

    await this.sendMessage(message);

    return approvalId;
  }

  /**
   * Wait for approval response
   */
  async waitForApproval(approvalId: string, timeoutSeconds: number): Promise<'approved' | 'denied' | 'timeout'> {
    const request = this.pendingApprovals.get(approvalId);
    if (!request) {
      return 'denied';
    }

    const startTime = Date.now();
    const timeoutMs = timeoutSeconds * 1000;

    while (Date.now() - startTime < timeoutMs) {
      const currentRequest = this.pendingApprovals.get(approvalId);
      if (currentRequest && currentRequest.status !== 'pending') {
        this.pendingApprovals.delete(approvalId);
        return currentRequest.status as 'approved' | 'denied';
      }

      // Poll every 2 seconds
      await this.sleep(2000);

      // Check for approval via webhook callback
      await this.checkApprovalStatus(approvalId);
    }

    // Timeout reached
    request.status = 'timeout';
    this.pendingApprovals.delete(approvalId);

    await this.sendMessage(`⏰ *APPROVAL TIMEOUT*\n\nRequest \`${approvalId}\` has expired.`);

    return 'timeout';
  }

  /**
   * Handle incoming approval/denial from WhatsApp
   */
  handleApprovalResponse(approvalId: string, approved: boolean): void {
    const request = this.pendingApprovals.get(approvalId);
    if (request) {
      request.status = approved ? 'approved' : 'denied';
    }
  }

  /**
   * Send heartbeat to confirm agent is alive
   */
  async sendHeartbeat(): Promise<void> {
    const message = `💓 *Agent Heartbeat*\n` +
      `Status: Active\n` +
      `Time: ${new Date().toISOString()}\n` +
      `Pending Approvals: ${this.pendingApprovals.size}`;

    await this.sendMessage(message);
  }

  private async sendMessage(message: string): Promise<void> {
    try {
      const response = await fetch(`${this.config.apiUrl}/api/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.WHATSAPP_API_KEY || 'your-secure-api-key-change-this-in-production'
        },
        body: JSON.stringify({
          phoneNumber: this.config.adminPhones[0],
          message: message,
          countryCode: '972'
        })
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.error(`WhatsApp API error: ${response.status} - ${errorBody}`);
      } else {
        console.error('WhatsApp notification sent successfully');
      }
    } catch (error) {
      console.error('Failed to send WhatsApp message:', error);
    }
  }

  private async checkApprovalStatus(approvalId: string): Promise<void> {
    // This would typically check a webhook endpoint or database
    // For now, we rely on the webhook callback to update status
  }

  private formatLogMessage(command: string, level: string, result?: string): string {
    const emoji = level === 'GREEN' ? '🟢' : level === 'YELLOW' ? '🟡' : '🔴';

    let message = `${emoji} *Command Executed*\n\n` +
      `Level: ${level}\n` +
      `Command: \`${this.truncate(command, 200)}\`\n` +
      `Time: ${new Date().toISOString()}`;

    if (result) {
      message += `\nResult: ${this.truncate(result, 300)}`;
    }

    return message;
  }

  private truncate(str: string, maxLength: number): string {
    if (str.length <= maxLength) return str;
    return str.substring(0, maxLength - 3) + '...';
  }

  private generateApprovalId(): string {
    return `APR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
