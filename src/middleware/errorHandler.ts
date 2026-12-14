import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: err.issues[0]?.message || 'Invalid request payload',
      issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';

  // Map PostgreSQL stored procedure & constraint exceptions cleanly
  if (message.includes('already booked') || message.includes('conflict detected')) {
    res.status(409).json({ error: 'Selected time slot conflicts with an existing reservation.' });
    return;
  }
  if (message.includes('cannot book their own')) {
    res.status(400).json({ error: 'Owners cannot book their own parking space.' });
    return;
  }
  if (message.includes('End time must be after start time')) {
    res.status(400).json({ error: 'End time must be after start time.' });
    return;
  }
  if (message.includes('cannot be in the past')) {
    res.status(400).json({ error: 'Start time cannot be in the past.' });
    return;
  }
  if (message.includes('currently unavailable')) {
    res.status(400).json({ error: 'This parking space is currently unavailable.' });
    return;
  }
  if (message.includes('cannot be cancelled')) {
    res.status(400).json({ error: message });
    return;
  }
  if (message.includes('Unauthorized')) {
    res.status(403).json({ error: message });
    return;
  }
  if (message.includes('not found')) {
    res.status(404).json({ error: message });
    return;
  }

  console.error('Unhandled API error:', err);
  res.status(500).json({ error: 'An internal server error occurred. Please try again.' });
}
