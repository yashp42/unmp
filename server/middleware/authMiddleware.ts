import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import { saveSessionToken, deleteSessionToken } from '../firestoreService.js';
import type { User } from '../../src/types.js';

// Active sessions store with expiration support
export interface SessionData {
  userId: string;
  expiresAt: number;
}

export const sessionsMap = new Map<string, SessionData>();

// Helper to hash tokens before comparison/storage if desired, or random secure tokens
export function createSecureToken(userId: string): { token: string; expiresAt: number } {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days expiration
  sessionsMap.set(token, { userId, expiresAt });

  if (!(db as any).sessions) (db as any).sessions = {};
  (db as any).sessions[token] = { userId, expiresAt };

  saveSessionToken(token, userId);
  return { token, expiresAt };
}

export function revokeToken(token: string) {
  sessionsMap.delete(token);
  if ((db as any).sessions) {
    delete (db as any).sessions[token];
  }
  deleteSessionToken(token);
}

export function authSessionMiddleware(req: Request, res: Response, next: NextFunction) {
  let token: string | undefined;

  // 1. Check HTTP-only cookie
  if (req.cookies && req.cookies.session_token) {
    token = req.cookies.session_token;
  }

  // 2. Fallback to Authorization Bearer header
  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.substring(7);
  }

  if (token) {
    let session = sessionsMap.get(token);

    // Fallback sync from memory db if restart happened
    if (!session && (db as any).sessions && (db as any).sessions[token]) {
      const raw = (db as any).sessions[token];
      if (typeof raw === 'string') {
        session = { userId: raw, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 };
      } else {
        session = raw;
      }
      if (session) sessionsMap.set(token, session);
    }

    if (session) {
      if (session.expiresAt && Date.now() > session.expiresAt) {
        revokeToken(token);
        res.clearCookie('session_token');
        req.user = undefined;
      } else {
        const user = db.users.find((u) => u.id === session!.userId);
        if (user) {
          req.user = user;
          req.sessionToken = token;
        }
      }
    }
  }

  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized. Please sign in to access this resource.' });
  }
  next();
}

export function requireRole(allowedRoles: Array<'listener' | 'curator' | 'archivists' | 'admin'>) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }
    const userRole = req.user.role || 'listener';
    if (userRole === 'admin' || allowedRoles.includes(userRole as any)) {
      return next();
    }
    return res.status(403).json({ error: 'Forbidden. You lack permission for this action.' });
  };
}

export const requireAdmin = requireRole(['admin']);
