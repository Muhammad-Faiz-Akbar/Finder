import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// GET /api/skills — Daftar skill tersedia (untuk filter & autocomplete)
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const skills = await prisma.skill.findMany({
      where: q
        ? {
            name: { contains: q, mode: 'insensitive' },
          }
        : undefined,
      orderBy: { name: 'asc' },
      take: 50,
    });

    res.json({ data: skills });
  } catch (err) {
    next(err);
  }
});

export default router;
