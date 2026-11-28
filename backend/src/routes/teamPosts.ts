import { Router, Request, Response, NextFunction } from 'express';
import { CompetitionCategory, TeamPostStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { CATEGORY_LABELS } from './competitions.js';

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

const createTeamPostSchema = z.object({
  competitionId: z.string().uuid('ID lomba tidak valid'),
  teamName: z.string().min(2, 'Nama tim minimal 2 karakter').max(100),
  neededRole: z.string().min(2, 'Role yang dibutuhkan wajib diisi').max(120),
  description: z.string().min(10, 'Deskripsi minimal 10 karakter').max(1000),
  requiredSkills: z.array(z.string().min(1).max(50)).max(10).optional(),
  slots: z.number().int().min(1).max(10).optional(),
});

const updateTeamPostSchema = z.object({
  teamName: z.string().min(2).max(100).optional(),
  neededRole: z.string().min(2).max(120).optional(),
  description: z.string().min(10).max(1000).optional(),
  requiredSkills: z.array(z.string().min(1).max(50)).max(10).optional(),
  slots: z.number().int().min(1).max(10).optional(),
  status: z.enum(['OPEN', 'FILLED', 'CLOSED']).optional(),
});

// GET /api/team-posts — Daftar lowongan pencarian anggota tim
router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const competitionId =
      typeof req.query.competitionId === 'string' ? req.query.competitionId.trim() : '';
    const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : 'OPEN';
    const authorId = typeof req.query.authorId === 'string' ? req.query.authorId.trim() : '';

    const where: Record<string, unknown> = {};
    const andConditions: Record<string, unknown>[] = [];

    if (competitionId) {
      andConditions.push({ competitionId });
    }

    if (authorId) {
      andConditions.push({ authorId });
    }

    if (statusParam && statusParam !== 'ALL') {
      if (statusParam in TeamPostStatus) {
        andConditions.push({ status: statusParam as TeamPostStatus });
      }
    }

    if (categoryParam && categoryParam !== 'Semua') {
      const mapped = CATEGORY_MAP[categoryParam];
      if (mapped) {
        andConditions.push({ competition: { category: mapped } });
      }
    }

    if (q) {
      andConditions.push({
        OR: [
          { teamName: { contains: q, mode: 'insensitive' } },
          { neededRole: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { competition: { title: { contains: q, mode: 'insensitive' } } },
          { requiredSkills: { hasSome: [q] } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const posts = await prisma.teamPost.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        competition: {
          select: {
            id: true,
            title: true,
            category: true,
            deadline: true,
          },
        },
        author: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                id: true,
                fullName: true,
                major: true,
                university: true,
                avatarUrl: true,
              },
            },
          },
        },
        applications: req.user
          ? {
              where: { applicantId: req.user.id },
              select: { id: true, type: true, status: true },
            }
          : false,
        _count: {
          select: { applications: true },
        },
      },
    });

    res.json({
      data: posts.map((post) => ({
        ...post,
        competition: {
          ...post.competition,
          categoryLabel: CATEGORY_LABELS[post.competition.category],
        },
        myApplication: Array.isArray(post.applications) ? post.applications[0] ?? null : null,
        applicationsCount: post._count.applications,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/team-posts/:id — Detail postingan tim
router.get('/:id', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const post = await prisma.teamPost.findUnique({
      where: { id: String(req.params.id) },
      include: {
        competition: true,
        author: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                id: true,
                fullName: true,
                major: true,
                university: true,
                avatarUrl: true,
              },
            },
          },
        },
        applications: {
          include: {
            applicant: {
              select: {
                id: true,
                profile: {
                  select: {
                    id: true,
                    fullName: true,
                    major: true,
                    university: true,
                    avatarUrl: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!post) {
      res.status(404).json({ error: 'Postingan tim tidak ditemukan.' });
      return;
    }

    const isAuthor = req.user?.id === post.authorId;
    const visibleApplications = isAuthor
      ? post.applications
      : post.applications.filter((a) => a.applicantId === req.user?.id);

    res.json({
      data: {
        ...post,
        competition: {
          ...post.competition,
          categoryLabel: CATEGORY_LABELS[post.competition.category],
        },
        applications: visibleApplications,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/team-posts — Buat postingan pencarian anggota tim
router.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createTeamPostSchema.parse(req.body);

    const competition = await prisma.competition.findUnique({
      where: { id: parsed.competitionId },
    });

    if (!competition) {
      res.status(404).json({ error: 'Lomba yang dipilih tidak ditemukan.' });
      return;
    }

    const created = await prisma.teamPost.create({
      data: {
        authorId: req.user!.id,
        competitionId: parsed.competitionId,
        teamName: parsed.teamName,
        neededRole: parsed.neededRole,
        description: parsed.description,
        requiredSkills: parsed.requiredSkills ?? [],
        slots: parsed.slots ?? 1,
        status: TeamPostStatus.OPEN,
      },
      include: {
        competition: {
          select: { id: true, title: true, category: true, deadline: true },
        },
        author: {
          select: {
            id: true,
            profile: {
              select: { id: true, fullName: true, major: true, university: true, avatarUrl: true },
            },
          },
        },
      },
    });

    res.status(201).json({
      data: {
        ...created,
        competition: {
          ...created.competition,
          categoryLabel: CATEGORY_LABELS[created.competition.category],
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/team-posts/:id — Ubah detail atau status lowongan tim
router.patch('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateTeamPostSchema.parse(req.body);
    const id = String(req.params.id);

    const existing = await prisma.teamPost.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Postingan tim tidak ditemukan.' });
      return;
    }

    if (existing.authorId !== req.user!.id) {
      res.status(403).json({ error: 'Kamu tidak memiliki izin mengubah postingan tim ini.' });
      return;
    }

    const updated = await prisma.teamPost.update({
      where: { id },
      data: {
        ...(parsed.teamName !== undefined ? { teamName: parsed.teamName } : {}),
        ...(parsed.neededRole !== undefined ? { neededRole: parsed.neededRole } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.requiredSkills !== undefined ? { requiredSkills: parsed.requiredSkills } : {}),
        ...(parsed.slots !== undefined ? { slots: parsed.slots } : {}),
        ...(parsed.status !== undefined ? { status: parsed.status as TeamPostStatus } : {}),
      },
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/team-posts/:id — Hapus postingan tim milik sendiri
router.delete('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.teamPost.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Postingan tim tidak ditemukan.' });
      return;
    }

    if (existing.authorId !== req.user!.id) {
      res.status(403).json({ error: 'Kamu tidak memiliki izin menghapus postingan tim ini.' });
      return;
    }

    await prisma.teamPost.delete({ where: { id } });
    res.json({ message: 'Postingan tim berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
});

export default router;
