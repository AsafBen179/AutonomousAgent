/**
 * WhatsApp Bridge Client
 * Handles communication with the WhatsApp API for logging and approval requests
 *
 * Features:
 * - Retry mechanism (3 attempts with exponential backoff)
 * - Delivery confirmation
 * - Communication error logging to Memory
 */

import { readFileSync, appendFileSync, existsSync, mkdirSync } from 'fs';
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

export interface SendResult {
  success: boolean;
  messageId?: string;
  attempts: number;
  error?: string;
}

export interface CommunicationError {
  timestamp: string;
  type: 'SEND_FAILED' | 'CONNECTION_ERROR' | 'TIMEOUT' | 'BRIDGE_OFFLINE';
  message: string;
  attempts: number;
  lastError: string;
}

const RETRY_CONFIG = {
  maxAttempts: 3,
  baseDelayMs: 1000,
  maxDelayMs: 5000
};

export class WhatsAppClient {
  private config: WhatsAppConfig;
  private pendingApprovals: Map<string, ApprovalRequest> = new Map();
  private errorLogPath: string;
  private communicationErrors: CommunicationError[] = [];

  constructor(policyPath?: string) {
    const configPath = policyPath || join(process.cwd(), 'config', 'guard_policy.json');
    const policyContent = readFileSync(configPath, 'utf-8');
    const policy: GuardPolicy = JSON.parse(policyContent);
    this.config = policy.whatsapp;

    // Setup error log directory
    const logsDir = join(process.cwd(), 'logs');
    if (!existsSync(logsDir)) {
      mkdirSync(logsDir, { recursive: true });
    }
    this.errorLogPath = join(logsDir, 'communication-errors.json');
  }

  /**
   * Check if WhatsApp bridge is online
   * Compatible with C:\WhatsAppAPI format
   */
  async checkBridgeStatus(): Promise<{ online: boolean; error?: string }> {
    try {
      const response = await fetch(`${this.config.apiUrl}/api/status`, {
        method: 'GET',
        headers: {
          'x-api-key': process.env.WHATSAPP_API_KEY || 'your-secure-api-key-change-this-in-production'
        }
      });

      if (response.ok) {
        const data = await response.json() as { success: boolean; status?: { isReady: boolean }; error?: string };
        // Handle both old format (ready) and new format (status.isReady)
        const isReady = data.status?.isReady ?? (data as any).ready ?? false;
        return { online: isReady, error: data.error };
      }

      return { online: false, error: `HTTP ${response.status}` };
    } catch (error) {
      return { online: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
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

  /**
   * Send message with retry mechanism
   * Returns SendResult with success status and delivery confirmation
   * Compatible with C:\WhatsAppAPI format (uses x-api-key header)
   */
  async sendMessageWithRetry(message: string): Promise<SendResult> {
    let lastError = '';
    let attempt = 0;

    while (attempt < RETRY_CONFIG.maxAttempts) {
      attempt++;

      try {
        const response = await fetch(`${this.config.apiUrl}/api/send`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': process.env.WHATSAPP_API_KEY || 'your-secure-api-key-change-this-in-production'
          },
          body: JSON.stringify({
            phoneNumber: this.config.adminPhones[0],
            message: message
          })
        });

        const data = await response.json() as { success: boolean; messageId?: string; error?: string };

        if (data.success) {
          console.log(`WhatsApp message sent successfully (attempt ${attempt})`);
          return {
            success: true,
            messageId: data.messageId,
            attempts: attempt
          };
        }

        // API returned success: false
        lastError = data.error || `HTTP ${response.status}`;
        console.error(`WhatsApp send attempt ${attempt} failed: ${lastError}`);

      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Unknown error';
        console.error(`WhatsApp send attempt ${attempt} error: ${lastError}`);
      }

      // Exponential backoff before retry
      if (attempt < RETRY_CONFIG.maxAttempts) {
        const delay = Math.min(
          RETRY_CONFIG.baseDelayMs * Math.pow(2, attempt - 1),
          RETRY_CONFIG.maxDelayMs
        );
        await this.sleep(delay);
      }
    }

    // All retries failed - log communication error
    const commError: CommunicationError = {
      timestamp: new Date().toISOString(),
      type: lastError.includes('ECONNREFUSED') ? 'BRIDGE_OFFLINE' : 'SEND_FAILED',
      message: message.substring(0, 100) + '...',
      attempts: attempt,
      lastError
    };

    this.logCommunicationError(commError);

    return {
      success: false,
      attempts: attempt,
      error: lastError
    };
  }

  /**
   * Legacy sendMessage - now uses retry mechanism internally
   * Task is NOT complete until delivery is confirmed
   */
  private async sendMessage(message: string): Promise<void> {
    const result = await this.sendMessageWithRetry(message);
    if (!result.success) {
      console.error(`CRITICAL: WhatsApp delivery failed after ${result.attempts} attempts: ${result.error}`);
    }
  }

  /**
   * Send message with delivery confirmation requirement
   * Returns true only if message was delivered
   */
  async sendWithConfirmation(message: string): Promise<boolean> {
    const result = await this.sendMessageWithRetry(message);
    return result.success;
  }

  /**
   * Log communication error to file (for Memory integration)
   */
  private logCommunicationError(error: CommunicationError): void {
    this.communicationErrors.push(error);

    try {
      // Append to error log file
      const logEntry = JSON.stringify(error) + '\n';
      appendFileSync(this.errorLogPath, logEntry);
      console.error(`Communication error logged: ${error.type}`);
    } catch (e) {
      console.error('Failed to log communication error:', e);
    }
  }

  /**
   * Get recent communication errors
   */
  getCommunicationErrors(): CommunicationError[] {
    return [...this.communicationErrors];
  }

  /**
   * Clear communication errors after they've been processed
   */
  clearCommunicationErrors(): void {
    this.communicationErrors = [];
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
