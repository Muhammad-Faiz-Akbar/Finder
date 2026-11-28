import { Request, Response, NextFunction } from 'express';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

export interface AuthUser {
  id: string;
  email: string;
  cognitoSub: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const idTokenVerifier = env.isCognitoConfigured
  ? CognitoJwtVerifier.create({
      userPoolId: env.cognitoUserPoolId,
      tokenUse: 'id',
      clientId: env.cognitoClientId,
    })
  : null;

async function resolveUserFromRequest(req: Request): Promise<AuthUser | null> {
  const authHeader = req.headers.authorization;
  const devEmailHeader = req.headers['x-dev-user-email'];

  // 1. Mode dev auth lokal (hanya aktif jika ALLOW_DEV_AUTH=true)
  if (env.allowDevAuth) {
    let devEmail: string | null = null;
    if (authHeader && authHeader.startsWith('Bearer dev:')) {
      devEmail = authHeader.slice('Bearer dev:'.length).trim().toLowerCase();
    } else if (typeof devEmailHeader === 'string' && devEmailHeader.trim()) {
      devEmail = devEmailHeader.trim().toLowerCase();
    }

    if (devEmail) {
      const user = await prisma.user.upsert({
        where: { email: devEmail },
        update: {},
        create: {
          email: devEmail,
          cognitoSub: `dev-${devEmail}`,
        },
      });
      return {
        id: user.id,
        email: user.email,
        cognitoSub: user.cognitoSub,
      };
    }
  }

  // 2. Verifikasi JWT Amazon Cognito
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || !idTokenVerifier) {
    return null;
  }

  const payload = await idTokenVerifier.verify(token);
  const sub = String(payload.sub);
  const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : `${sub}@cognito.local`;

  const existingBySub = await prisma.user.findUnique({ where: { cognitoSub: sub } });
  if (existingBySub) {
    return {
      id: existingBySub.id,
      email: existingBySub.email,
      cognitoSub: existingBySub.cognitoSub,
    };
  }

  const user = await prisma.user.upsert({
    where: { email },
    update: { cognitoSub: sub },
    create: {
      email,
      cognitoSub: sub,
    },
  });

  return {
    id: user.id,
    email: user.email,
    cognitoSub: user.cognitoSub,
  };
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      res.status(401).json({
        error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.',
      });
      return;
    }
    req.user = user;
    next();
  } catch (err) {
    console.error('Auth error:', err);
    res.status(401).json({
      error: 'Token autentikasi tidak valid atau kedaluwarsa.',
    });
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await resolveUserFromRequest(req);
    if (user) {
      req.user = user;
    }
  } catch {
    // Abaikan error token pada endpoint publik
  }
  next();
}
