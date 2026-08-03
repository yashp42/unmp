import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { db, saveDb } from '../db.js';
import { saveDocument } from '../firestoreService.js';
import { createSecureToken, revokeToken, requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema
} from '../schemas/index.ts';
import type { User } from '../../src/types.js';

const router = Router();

// Pending OTP store
const pendingOtps = new Map<string, { code: string; handle: string; type: 'register' | 'login'; expiresAt: number }>();

async function sendVerificationEmail(toEmail: string, otpCode: string, type: 'register' | 'login') {
  console.log(`🔑 [OTP CODE] Target: ${toEmail} | Code: ${otpCode} | Type: ${type}`);

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.warn('[BREVO WARN] BREVO_API_KEY is not set in environment variables.');
    return;
  }

  const cleanApiKey = apiKey.trim().replace(/^['"‘“’`]+|['"’’”`]+$/g, '').replace(/[^\x00-\x7F]/g, '');
  const senderEmail = (process.env.BREVO_SENDER_EMAIL || 'auth@unmapped.music').trim().replace(/[^\x00-\x7F]/g, '');
  const senderName = 'Unmapped';
  const subject = type === 'register' ? 'Verify your Unmapped Account' : 'Your Unmapped Verification Code';
  const htmlContent = `<div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
    <h2 style="color: #0f172a; margin-top: 0;">Unmapped Verification Code</h2>
    <p style="color: #475569;">Your one-time passkey code is:</p>
    <div style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #3b82f6; margin: 20px 0; background: #f8fafc; padding: 12px; text-align: center; border-radius: 6px;">${otpCode}</div>
    <p style="color: #94a3b8; font-size: 12px;">This code will expire in 10 minutes. If you did not request this, please ignore this email.</p>
  </div>`;

  try {
    console.log(`📧 [BREVO ATTEMPT] Sending to ${toEmail} from ${senderEmail}...`);
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': cleanApiKey,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: toEmail.trim() }],
        subject,
        htmlContent
      })
    });

    const resData = await response.json().catch(() => null);
    if (!response.ok) {
      console.error('[BREVO EMAIL ERROR]', response.status, JSON.stringify(resData));
    } else {
      console.log('[BREVO EMAIL SUCCESS]', JSON.stringify(resData));
    }
  } catch (err) {
    console.error('[BREVO EMAIL EXCEPTION]', err);
  }
}

// Set auth cookie helper
function setAuthCookie(res: Response, token: string) {
  res.cookie('session_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
}

function sanitizeUser(user: User) {
  if (!user) return user;
  const { password, ...safe } = user;
  return safe;
}

// POST /api/auth/register
router.post('/register', validateBody(registerSchema), (req: Request, res: Response) => {
  const { email, username, handle, password } = req.body;

  const existingEmail = db.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (existingEmail) {
    return res.status(400).json({ error: 'Email is already registered' });
  }

  const handleFormatted = handle.startsWith('@') ? handle : `@${handle}`;
  const existingHandle = db.users.find((u) => u.handle?.toLowerCase() === handleFormatted.toLowerCase());
  if (existingHandle) {
    return res.status(400).json({ error: 'Handle is already taken' });
  }

  const newUser: User = {
    id: `u-${Date.now()}`,
    email: email.toLowerCase(),
    username,
    handle: handleFormatted,
    password, // note: in production password should be bcrypt/argon2 hashed
    role: 'listener',
    created_at: new Date().toISOString(),
    avatar_url: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150`,
    saved_album_ids: [],
    saved_track_ids: [],
    saved_lore_ids: [],
    saved_theory_ids: [],
    collections: []
  };

  db.users.push(newUser);
  saveDb();
  saveDocument('users', newUser.id, newUser);

  const { token } = createSecureToken(newUser.id);
  setAuthCookie(res, token);

  res.status(201).json({
    access_token: token,
    user: sanitizeUser(newUser)
  });
});

// POST /api/auth/login
router.post('/login', validateBody(loginSchema), (req: Request, res: Response) => {
  const { emailOrUsername, email, password } = req.body;

  const targetStr = (emailOrUsername || email || '').toLowerCase();
  const user = db.users.find(
    (u) =>
      u.email?.toLowerCase() === targetStr ||
      u.username?.toLowerCase() === targetStr ||
      u.handle?.toLowerCase() === targetStr ||
      u.handle?.toLowerCase() === `@${targetStr}`
  );

  const expectedPassword = user ? (user.password || 'admin') : 'admin';
  if (!user || (password && password !== expectedPassword)) {
    return res.status(401).json({ error: 'Invalid email/username or password' });
  }

  const { token } = createSecureToken(user.id);
  setAuthCookie(res, token);

  res.json({
    access_token: token,
    user: sanitizeUser(user)
  });
});

// POST /api/auth/logout
router.post('/logout', (req: Request, res: Response) => {
  if (req.sessionToken) {
    revokeToken(req.sessionToken);
  }
  res.clearCookie('session_token');
  res.json({ status: 'ok', message: 'Logged out successfully' });
});

// GET /api/auth/me
router.get('/me', (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json(sanitizeUser(req.user));
});


// OTP Request handler
const handleOtpRequest = async (req: Request, res: Response) => {
  const { email, handle, type } = req.body;
  const inputTarget = (email || '').toLowerCase().trim();

  if (!inputTarget) {
    return res.status(400).json({ error: 'Email or handle is required' });
  }

  const reqType = type || 'login';
  let targetEmail = inputTarget;

  if (reqType === 'login') {
    const existingUser = db.users.find(
      (u) =>
        u.email?.toLowerCase() === inputTarget ||
        u.username?.toLowerCase() === inputTarget ||
        u.handle?.toLowerCase() === inputTarget ||
        u.handle?.toLowerCase() === `@${inputTarget}`
    );

    if (!existingUser) {
      return res.status(404).json({
        error: `This email (${email}) is not registered on Unmapped yet. Please join us to create an account.`,
        notRegistered: true
      });
    }

    if (existingUser.email) {
      targetEmail = existingUser.email.toLowerCase();
    }
  } else if (reqType === 'register') {
    const existingEmail = db.users.find((u) => u.email?.toLowerCase() === inputTarget);
    if (existingEmail) {
      return res.status(400).json({
        error: `The email "${email}" is already registered. Please log in instead.`,
        alreadyRegistered: true
      });
    }
    if (handle) {
      const handleFormatted = handle.startsWith('@') ? handle : `@${handle}`;
      const existingHandle = db.users.find((u) => u.handle?.toLowerCase() === handleFormatted.toLowerCase());
      if (existingHandle) {
        return res.status(400).json({
          error: `The handle "${handleFormatted}" is already taken. Please choose a different handle.`
        });
      }
    }
  }

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 mins

  pendingOtps.set(targetEmail, {
    code,
    handle: handle || '@listener',
    type: reqType,
    expiresAt
  });

  await sendVerificationEmail(targetEmail, code, reqType);

  res.json({
    status: 'sent',
    email: targetEmail,
    message: 'Verification code sent to email'
  });
};

router.post('/otp/request', validateBody(otpRequestSchema), handleOtpRequest);
router.post('/send-otp', handleOtpRequest);

// OTP Verify handler
const handleOtpVerify = (req: Request, res: Response) => {
  const { email, code, otp } = req.body;
  const inputCode = code || otp;
  const targetEmail = email.toLowerCase();

  const record = pendingOtps.get(targetEmail);
  if (!record) {
    return res.status(400).json({ error: 'No verification code requested for this email' });
  }

  if (Date.now() > record.expiresAt) {
    pendingOtps.delete(targetEmail);
    return res.status(400).json({ error: 'Verification code expired' });
  }

  if (record.code !== inputCode) {
    return res.status(400).json({ error: 'Invalid verification code' });
  }

  pendingOtps.delete(targetEmail);

  let targetUser = db.users.find((u) => u.email?.toLowerCase() === targetEmail);

  if (!targetUser) {
    targetUser = {
      id: `u-${Date.now()}`,
      email: targetEmail,
      username: targetEmail.split('@')[0],
      handle: record.handle,
      role: 'listener',
      created_at: new Date().toISOString(),
      avatar_url: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150`,
      saved_album_ids: [],
      saved_track_ids: [],
      saved_lore_ids: [],
      saved_theory_ids: [],
      collections: []
    };
    db.users.push(targetUser);
    saveDb();
    saveDocument('users', targetUser.id, targetUser);
  }

  const { token } = createSecureToken(targetUser.id);
  setAuthCookie(res, token);

  res.json({
    access_token: token,
    user: targetUser,
    message: 'Authentication successful'
  });
};

router.post('/otp/verify', validateBody(otpVerifySchema), handleOtpVerify);
router.post('/verify-otp', handleOtpVerify);

// POST /api/auth/admin-login
router.post('/admin-login', (req: Request, res: Response) => {
  const { passcode, handle } = req.body;
  const MASTER_KEY = process.env.ADMIN_PASSCODE || 'archivist-2025';

  if (passcode !== MASTER_KEY) {
    return res.status(403).json({ error: 'Invalid admin passcode' });
  }

  let yashAdmin = db.users.find((u) => u.handle === '@yash' || u.role === 'admin');
  if (!yashAdmin) {
    yashAdmin = {
      id: 'u-yash-01',
      email: 'yash@unmapped.music',
      username: 'Yash (Lead Archivist)',
      handle: handle || '@yash',
      role: 'admin',
      created_at: new Date().toISOString(),
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
    };
    db.users.push(yashAdmin);
    saveDb();
    saveDocument('users', yashAdmin.id, yashAdmin);
  }

  const { token } = createSecureToken(yashAdmin.id);
  setAuthCookie(res, token);

  res.json({ access_token: token, user: yashAdmin });
});

// GET /api/auth/tokens
router.get('/tokens', requireAuth, (req: Request, res: Response) => {
  res.json({ personal_access_tokens: req.user!.personal_access_tokens || [] });
});

// POST /api/auth/tokens
router.post('/tokens', requireAuth, (req: Request, res: Response) => {
  const { name } = req.body;
  const tokenString = `unm_${crypto.randomBytes(24).toString('hex')}`;
  const newToken = {
    id: `pat-${Date.now()}`,
    name: name || 'API Token',
    token: tokenString,
    created_at: new Date().toISOString()
  };

  req.user!.personal_access_tokens = [...(req.user!.personal_access_tokens || []), newToken];

  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  createSecureToken(req.user!.id); // assign active token map entry

  res.json({ token: newToken, full_token: tokenString });
});

// DELETE /api/auth/tokens/:id
router.delete('/tokens/:id', requireAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const existingTokens = req.user!.personal_access_tokens || [];
  req.user!.personal_access_tokens = existingTokens.filter((t) => t.id !== id);

  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  res.json({ status: 'revoked' });
});

export default router;
