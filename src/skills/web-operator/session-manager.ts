/**
 * Browser Session Manager
 *
 * Provides session persistence capabilities:
 * 1. Save/load cookies and local storage
 * 2. Restore browser sessions
 * 3. Manage multiple session profiles
 * 4. Auto-save on navigation
 */

import { writeFileSync, readFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { join } from 'path';
import type { BrowserContext, Page, Cookie } from 'playwright';

export interface SessionData {
  id: string;
  name: string;
  domain: string;
  created_at: string;
  updated_at: string;
  cookies: Cookie[];
  localStorage: Record<string, string>;
  sessionStorage: Record<string, string>;
  metadata?: {
    lastUrl?: string;
    userAgent?: string;
    viewport?: { width: number; height: number };
  };
}

export interface SessionProfile {
  id: string;
  name: string;
  description: string;
  sessions: SessionData[];
  created_at: string;
  updated_at: string;
}

export class SessionManager {
  private sessionsDir: string;
  private profiles: Map<string, SessionProfile> = new Map();

  constructor(sessionsDir?: string) {
    this.sessionsDir = sessionsDir || join(process.cwd(), 'sessions');
    if (!existsSync(this.sessionsDir)) {
      mkdirSync(this.sessionsDir, { recursive: true });
    }
    this.loadProfiles();
  }

  /**
   * Load all session profiles from disk
   */
  private loadProfiles(): void {
    const files = readdirSync(this.sessionsDir).filter(f => f.endsWith('.json'));

    for (const file of files) {
      try {
        const content = readFileSync(join(this.sessionsDir, file), 'utf-8');
        const profile = JSON.parse(content) as SessionProfile;
        this.profiles.set(profile.id, profile);
      } catch (error) {
        console.error(`Failed to load session profile ${file}:`, error);
      }
    }
  }

  /**
   * Create a new session profile
   */
  createProfile(name: string, description: string = ''): SessionProfile {
    const profile: SessionProfile = {
      id: `PROFILE-${Date.now().toString(36).toUpperCase()}`,
      name,
      description,
      sessions: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    this.profiles.set(profile.id, profile);
    this.saveProfile(profile);

    return profile;
  }

  /**
   * Save current browser session
   */
  async saveSession(
    context: BrowserContext,
    page: Page,
    profileId: string,
    sessionName: string
  ): Promise<SessionData | null> {
    const profile = this.profiles.get(profileId);
    if (!profile) {
      console.error(`Profile not found: ${profileId}`);
      return null;
    }

    try {
      // Get cookies
      const cookies = await context.cookies();

      // Get localStorage and sessionStorage
      const storageData = await page.evaluate(() => {
        const win = globalThis as any;
        const local: Record<string, string> = {};
        const session: Record<string, string> = {};

        for (let i = 0; i < win.localStorage.length; i++) {
          const key = win.localStorage.key(i);
          if (key) {
            local[key] = win.localStorage.getItem(key) || '';
          }
        }

        for (let i = 0; i < win.sessionStorage.length; i++) {
          const key = win.sessionStorage.key(i);
          if (key) {
            session[key] = win.sessionStorage.getItem(key) || '';
          }
        }

        return { local, session };
      });

      // Get current URL domain
      const url = new URL(page.url());
      const domain = url.hostname;

      // Get viewport
      const viewport = page.viewportSize();

      const session: SessionData = {
        id: `SESSION-${Date.now().toString(36).toUpperCase()}`,
        name: sessionName,
        domain,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        cookies,
        localStorage: storageData.local,
        sessionStorage: storageData.session,
        metadata: {
          lastUrl: page.url(),
          viewport: viewport || undefined
        }
      };

      // Update or add session to profile
      const existingIndex = profile.sessions.findIndex(
        s => s.name === sessionName && s.domain === domain
      );

      if (existingIndex >= 0) {
        profile.sessions[existingIndex] = session;
      } else {
        profile.sessions.push(session);
      }

      profile.updated_at = new Date().toISOString();
      this.saveProfile(profile);

      console.log(`Session saved: ${sessionName} for ${domain}`);
      return session;

    } catch (error) {
      console.error('Failed to save session:', error);
      return null;
    }
  }

  /**
   * Restore a saved session
   */
  async restoreSession(
    context: BrowserContext,
    page: Page,
    profileId: string,
    sessionName: string,
    domain?: string
  ): Promise<boolean> {
    const profile = this.profiles.get(profileId);
    if (!profile) {
      console.error(`Profile not found: ${profileId}`);
      return false;
    }

    // Find the session
    const session = profile.sessions.find(s =>
      s.name === sessionName && (!domain || s.domain === domain)
    );

    if (!session) {
      console.error(`Session not found: ${sessionName}`);
      return false;
    }

    try {
      // Restore cookies
      if (session.cookies.length > 0) {
        await context.addCookies(session.cookies);
      }

      // Navigate to last URL to establish context
      if (session.metadata?.lastUrl) {
        await page.goto(session.metadata.lastUrl, { waitUntil: 'domcontentloaded' });
      }

      // Restore localStorage
      if (Object.keys(session.localStorage).length > 0) {
        await page.evaluate((data: Record<string, string>) => {
          const win = globalThis as any;
          for (const [key, value] of Object.entries(data)) {
            win.localStorage.setItem(key, value);
          }
        }, session.localStorage);
      }

      // Restore sessionStorage
      if (Object.keys(session.sessionStorage).length > 0) {
        await page.evaluate((data: Record<string, string>) => {
          const win = globalThis as any;
          for (const [key, value] of Object.entries(data)) {
            win.sessionStorage.setItem(key, value);
          }
        }, session.sessionStorage);
      }

      // Refresh to apply storage changes
      await page.reload({ waitUntil: 'networkidle' });

      console.log(`Session restored: ${sessionName} for ${session.domain}`);
      return true;

    } catch (error) {
      console.error('Failed to restore session:', error);
      return false;
    }
  }

  /**
   * List all profiles
   */
  listProfiles(): SessionProfile[] {
    return Array.from(this.profiles.values());
  }

  /**
   * Get profile by ID
   */
  getProfile(profileId: string): SessionProfile | undefined {
    return this.profiles.get(profileId);
  }

  /**
   * Get sessions for a profile
   */
  getSessions(profileId: string): SessionData[] {
    return this.profiles.get(profileId)?.sessions || [];
  }

  /**
   * Delete a session
   */
  deleteSession(profileId: string, sessionId: string): boolean {
    const profile = this.profiles.get(profileId);
    if (!profile) return false;

    const index = profile.sessions.findIndex(s => s.id === sessionId);
    if (index < 0) return false;

    profile.sessions.splice(index, 1);
    profile.updated_at = new Date().toISOString();
    this.saveProfile(profile);

    return true;
  }

  /**
   * Delete a profile
   */
  deleteProfile(profileId: string): boolean {
    if (!this.profiles.has(profileId)) return false;

    this.profiles.delete(profileId);

    // Delete file
    const filepath = join(this.sessionsDir, `${profileId}.json`);
    if (existsSync(filepath)) {
      const fs = require('fs');
      fs.unlinkSync(filepath);
    }

    return true;
  }

  /**
   * Export session for external use
   */
  exportSession(profileId: string, sessionName: string): string | null {
    const profile = this.profiles.get(profileId);
    if (!profile) return null;

    const session = profile.sessions.find(s => s.name === sessionName);
    if (!session) return null;

    return JSON.stringify(session, null, 2);
  }

  /**
   * Import session from JSON
   */
  importSession(profileId: string, sessionJson: string): SessionData | null {
    const profile = this.profiles.get(profileId);
    if (!profile) return null;

    try {
      const session = JSON.parse(sessionJson) as SessionData;

      // Generate new ID
      session.id = `SESSION-${Date.now().toString(36).toUpperCase()}`;
      session.updated_at = new Date().toISOString();

      profile.sessions.push(session);
      profile.updated_at = new Date().toISOString();
      this.saveProfile(profile);

      return session;
    } catch (error) {
      console.error('Failed to import session:', error);
      return null;
    }
  }

  /**
   * Save profile to disk
   */
  private saveProfile(profile: SessionProfile): void {
    const filepath = join(this.sessionsDir, `${profile.id}.json`);
    writeFileSync(filepath, JSON.stringify(profile, null, 2));
  }

  /**
   * Get or create default profile
   */
  getDefaultProfile(): SessionProfile {
    const existing = Array.from(this.profiles.values()).find(p => p.name === 'default');
    if (existing) return existing;

    return this.createProfile('default', 'Default session profile');
  }

  /**
   * Quick save current session to default profile
   */
  async quickSave(
    context: BrowserContext,
    page: Page,
    sessionName: string
  ): Promise<SessionData | null> {
    const defaultProfile = this.getDefaultProfile();
    return this.saveSession(context, page, defaultProfile.id, sessionName);
  }

  /**
   * Quick restore from default profile
   */
  async quickRestore(
    context: BrowserContext,
    page: Page,
    sessionName: string
  ): Promise<boolean> {
    const defaultProfile = this.getDefaultProfile();
    return this.restoreSession(context, page, defaultProfile.id, sessionName);
  }
}

// Singleton instance
let sessionManagerInstance: SessionManager | null = null;

export function getSessionManager(): SessionManager {
  if (!sessionManagerInstance) {
    sessionManagerInstance = new SessionManager();
  }
  return sessionManagerInstance;
}
