import { Router, Request, Response, NextFunction } from 'express';
import { CompetitionCategory } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const CATEGORY_MAP: Record<string, CompetitionCategory> = {
  UI_UX: CompetitionCategory.UI_UX,
  'UI/UX': CompetitionCategory.UI_UX,
  HACKATHON: CompetitionCategory.HACKATHON,
  Hackathon: CompetitionCategory.HACKATHON,
  BUSINESS_PLAN: CompetitionCategory.BUSINESS_PLAN,
  'Business Plan': CompetitionCategory.BUSINESS_PLAN,
  KARYA_TULIS: CompetitionCategory.KARYA_TULIS,
  'Karya Tulis': CompetitionCategory.KARYA_TULIS,
};

export const CATEGORY_LABELS: Record<CompetitionCategory, string> = {
  UI_UX: 'UI/UX',
  HACKATHON: 'Hackathon',
  BUSINESS_PLAN: 'Business Plan',
  KARYA_TULIS: 'Karya Tulis',
};

const createCompetitionSchema = z.object({
  title: z.string().min(3, 'Judul lomba minimal 3 karakter').max(150),
  category: z.string().refine((v) => v in CATEGORY_MAP, {
    message: 'Kategori harus UI/UX, Hackathon, Business Plan, atau Karya Tulis',
  }),
  organizer: z.string().min(2, 'Nama penyelenggara wajib diisi').max(120),
  description: z.string().min(10, 'Deskripsi minimal 10 karakter').max(1500),
  deadline: z.string().datetime({ message: 'Format tanggal deadline tidak valid (ISO 8601)' }),
  tags: z.array(z.string().min(1).max(40)).max(10).optional(),
  registrationUrl: z.string().url('URL pendaftaran tidak valid').optional().nullable(),
  prizePool: z.string().max(120).optional().nullable(),
});

// GET /api/competitions — Daftar info lomba dengan filter kategori & deadline
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const activeOnly = req.query.activeOnly !== 'false';
    const deadlineBefore =
      typeof req.query.deadlineBefore === 'string' ? req.query.deadlineBefore : '';
    const deadlineWithinDays =
      typeof req.query.deadlineWithinDays === 'string'
        ? Number(req.query.deadlineWithinDays)
        : null;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'deadline_asc';

    const where: Record<string, unknown> = {};
    const andConditions: Record<string, unknown>[] = [];

    if (categoryParam && categoryParam !== 'Semua') {
      const mapped = CATEGORY_MAP[categoryParam];
      if (mapped) {
        andConditions.push({ category: mapped });
      }
    }

    if (activeOnly) {
      andConditions.push({ isActive: true });
      andConditions.push({ deadline: { gte: new Date() } });
    }

    if (deadlineBefore) {
      const dt = new Date(deadlineBefore);
      if (!Number.isNaN(dt.getTime())) {
        andConditions.push({ deadline: { lte: dt } });
      }
    }

    if (deadlineWithinDays && !Number.isNaN(deadlineWithinDays) && deadlineWithinDays > 0) {
      const target = new Date();
      target.setDate(target.getDate() + deadlineWithinDays);
      andConditions.push({ deadline: { lte: target } });
    }

    if (q) {
      andConditions.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { organizer: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { tags: { hasSome: [q] } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    let orderBy: Record<string, 'asc' | 'desc'> = { deadline: 'asc' };
    if (sort === 'deadline_desc') orderBy = { deadline: 'desc' };
    else if (sort === 'newest') orderBy = { createdAt: 'desc' };

    const competitions = await prisma.competition.findMany({
      where,
      orderBy,
      include: {
        _count: {
          select: {
            teamPosts: { where: { status: 'OPEN' } },
          },
        },
      },
    });

    res.json({
      data: competitions.map((c) => ({
        ...c,
        categoryLabel: CATEGORY_LABELS[c.category],
        openTeamsCount: c._count.teamPosts,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/competitions/:id — Detail lomba beserta daftar tim yang membuka rekrutmen
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const competition = await prisma.competition.findUnique({
      where: { id: String(req.params.id) },
      include: {
        teamPosts: {
          where: { status: 'OPEN' },
          orderBy: { createdAt: 'desc' },
          include: {
            author: {
              select: {
                id: true,
                profile: {
                  select: {
                    id: true,
                    fullName: true,
                    university: true,
                    major: true,
                    avatarUrl: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!competition) {
      res.status(404).json({ error: 'Info lomba tidak ditemukan.' });
      return;
    }

    res.json({
      data: {
        ...competition,
        categoryLabel: CATEGORY_LABELS[competition.category],
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/competitions — Tambah info lomba baru
router.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createCompetitionSchema.parse(req.body);
    const category = CATEGORY_MAP[parsed.category];

    const created = await prisma.competition.create({
      data: {
        title: parsed.title,
        category,
        organizer: parsed.organizer,
        description: parsed.description,
        deadline: new Date(parsed.deadline),
        tags: parsed.tags ?? [],
        registrationUrl: parsed.registrationUrl ?? null,
        prizePool: parsed.prizePool ?? null,
        isActive: true,
      },
    });

    res.status(201).json({
      data: {
        ...created,
        categoryLabel: CATEGORY_LABELS[created.category],
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
