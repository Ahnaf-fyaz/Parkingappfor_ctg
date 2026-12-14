import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { ENV } from '../config/env.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { firebaseSyncSchema, loginSchema, registerSchema } from '../validators/schemas.ts';

function signSessionToken(user: { id: number; email: string; role: string }) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    ENV.JWT_SECRET,
    { expiresIn: '7d' },
  );
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = registerSchema.parse(req.body);
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (existing) {
      throw new HttpError(409, 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const [created] = await db
      .insert(users)
      .values({
        fullName: data.fullName,
        email: data.email,
        phone: data.phone ?? null,
        passwordHash,
        role: data.role,
        isActive: true,
      })
      .returning({
        id: users.id,
        uid: users.uid,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      });

    const token = signSessionToken(created);
    res.status(201).json({ token, user: created });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = loginSchema.parse(req.body);
    const [user] = await db
      .select({
        id: users.id,
        uid: users.uid,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        passwordHash: users.passwordHash,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (!user || !user.passwordHash) {
      throw new HttpError(401, 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      throw new HttpError(401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      throw new HttpError(403, 'This account has been deactivated. Contact support.');
    }

    const token = signSessionToken(user);
    const { passwordHash: _omitted, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
}

export async function syncFirebaseUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authUser = req.authUser!;
    const data = firebaseSyncSchema.parse(req.body ?? {});

    const updates: Partial<{ fullName: string; phone: string; role: string }> = {};
    if (data.fullName) updates.fullName = data.fullName;
    if (data.phone) updates.phone = data.phone;
    // Allow switching between renter/owner only if user is not admin
    if (data.role && authUser.role !== 'admin') {
      updates.role = data.role;
    }

    if (Object.keys(updates).length > 0) {
      const [updated] = await db
        .update(users)
        .set(updates)
        .where(eq(users.id, authUser.id))
        .returning({
          id: users.id,
          uid: users.uid,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
          role: users.role,
          isActive: users.isActive,
        });
      res.json({ user: updated });
      return;
    }

    res.json({ user: authUser });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ user: req.authUser });
  } catch (err) {
    next(err);
  }
}
