import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { ENV } from '../config/env.ts';

export interface AuthenticatedUser {
  id: number;
  uid: string | null;
  email: string;
  fullName: string;
  phone: string | null;
  role: 'renter' | 'owner' | 'admin';
  isActive: boolean;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

interface JwtPayload {
  userId: number;
  email: string;
  role: string;
}

async function resolveBearerUser(authHeader?: string): Promise<AuthenticatedUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  // 1. Try custom JWT verification first if it looks like a 3-part token signed with our secret
  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as JwtPayload;
    if (decoded && typeof decoded.userId === 'number') {
      const [found] = await db
        .select({
          id: users.id,
          uid: users.uid,
          email: users.email,
          fullName: users.fullName,
          phone: users.phone,
          role: users.role,
          isActive: users.isActive,
        })
        .from(users)
        .where(eq(users.id, decoded.userId))
        .limit(1);

      if (found) {
        return {
          ...found,
          role: found.role as 'renter' | 'owner' | 'admin',
        };
      }
    }
  } catch {
    // Fall through to Firebase ID token verification
  }

  // 2. Try Firebase ID token verification
  const decodedFirebase = await adminAuth.verifyIdToken(token);
  const email = (decodedFirebase.email ?? '').toLowerCase();
  const fullName = decodedFirebase.name || email.split('@')[0] || 'ParkChattogram User';
  const uid = decodedFirebase.uid;

  const existingByUid = await db
    .select({
      id: users.id,
      uid: users.uid,
      email: users.email,
      fullName: users.fullName,
      phone: users.phone,
      role: users.role,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.uid, uid))
    .limit(1);

  if (existingByUid[0]) {
    return {
      ...existingByUid[0],
      role: existingByUid[0].role as 'renter' | 'owner' | 'admin',
    };
  }

  if (email) {
    const existingByEmail = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        role: users.role,
        isActive: users.isActive,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingByEmail[0]) {
      const [updated] = await db
        .update(users)
        .set({ uid })
        .where(eq(users.id, existingByEmail[0].id))
        .returning({
          id: users.id,
          uid: users.uid,
          email: users.email,
          fullName: users.fullName,
          phone: users.phone,
          role: users.role,
          isActive: users.isActive,
        });
      return {
        ...updated,
        role: updated.role as 'renter' | 'owner' | 'admin',
      };
    }
  }

  // Atomic upsert for new Firebase user
  const defaultRole = email === ENV.ADMIN_EMAIL_BOOTSTRAP ? 'admin' : 'renter';
  const [created] = await db
    .insert(users)
    .values({
      uid,
      email: email || `${uid}@firebase.local`,
      fullName,
      role: defaultRole,
      avatarUrl: decodedFirebase.picture ?? null,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email: email || `${uid}@firebase.local` },
    })
    .returning({
      id: users.id,
      uid: users.uid,
      email: users.email,
      fullName: users.fullName,
      phone: users.phone,
      role: users.role,
      isActive: users.isActive,
    });

  return {
    ...created,
    role: created.role as 'renter' | 'owner' | 'admin',
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await resolveBearerUser(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (req.headers.authorization) {
      const user = await resolveBearerUser(req.headers.authorization);
      if (user && user.isActive) {
        req.authUser = user;
      }
    }
  } catch {
    // Ignore invalid optional auth header
  }
  next();
};

export const requireRole = (...allowedRoles: Array<'renter' | 'owner' | 'admin'>) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
};
