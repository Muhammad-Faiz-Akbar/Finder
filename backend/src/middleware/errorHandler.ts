import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Data yang dikirim tidak valid.',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        error: 'Data sudah terdaftar sebelumnya.',
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        error: 'Data tidak ditemukan.',
      });
      return;
    }
  }

  if (err instanceof Error) {
    console.error('Unhandled error:', err.message);
    res.status(500).json({
      error: err.message || 'Terjadi kesalahan pada server.',
    });
    return;
  }

  res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
}
