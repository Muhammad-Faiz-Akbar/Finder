import { Router, Request, Response, NextFunction } from 'express';
import { ApplicationStatus, ApplicationType, TeamPostStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const createApplicationSchema = z.object({
  teamPostId: z.string().uuid('ID postingan tim tidak valid'),
  type: z.enum(['APPLY', 'INVITE']).default('APPLY'),
  applicantId: z.string().uuid().optional(),
  message: z.string().max(600).optional().nullable(),
});

const updateStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED']),
});

const applicationInclude = {
  teamPost: {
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
  },
  applicant: {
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
          openToTeam: true,
          skills: {
            include: { skill: true },
          },
        },
      },
    },
  },
  sender: {
    select: {
      id: true,
      profile: {
        select: { id: true, fullName: true, major: true, university: true },
      },
    },
  },
};

// GET /api/applications — Daftar lamaran & undangan masuk/keluar
router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const box = typeof req.query.box === 'string' ? req.query.box : 'all';
    const typeFilter = typeof req.query.type === 'string' ? req.query.type : '';

    const whereConditions: Record<string, unknown>[] = [];

    if (box === 'incoming') {
      whereConditions.push({
        OR: [
          { type: ApplicationType.APPLY, teamPost: { authorId: userId } },
          { type: ApplicationType.INVITE, applicantId: userId },
        ],
      });
    } else if (box === 'outgoing') {
      whereConditions.push({
        OR: [
          { type: ApplicationType.APPLY, applicantId: userId },
          { type: ApplicationType.INVITE, senderId: userId },
        ],
      });
    } else {
      whereConditions.push({
        OR: [
          { applicantId: userId },
          { senderId: userId },
          { teamPost: { authorId: userId } },
        ],
      });
    }

    if (typeFilter === 'APPLY' || typeFilter === 'INVITE') {
      whereConditions.push({ type: typeFilter as ApplicationType });
    }

    const applications = await prisma.teamApplication.findMany({
      where: { AND: whereConditions },
      include: applicationInclude,
      orderBy: { createdAt: 'desc' },
    });

    res.json({ data: applications });
  } catch (err) {
    next(err);
  }
});

// POST /api/applications — Kirim lamaran (APPLY) atau undang mahasiswa (INVITE)
router.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createApplicationSchema.parse(req.body);
    const currentUserId = req.user!.id;

    const teamPost = await prisma.teamPost.findUnique({
      where: { id: parsed.teamPostId },
    });

    if (!teamPost) {
      res.status(404).json({ error: 'Postingan tim tidak ditemukan.' });
      return;
    }

    if (teamPost.status !== TeamPostStatus.OPEN) {
      res.status(400).json({ error: 'Lowongan tim ini sudah ditutup atau terpenuhi.' });
      return;
    }

    let applicantId = currentUserId;

    if (parsed.type === 'APPLY') {
      if (teamPost.authorId === currentUserId) {
        res.status(400).json({ error: 'Kamu tidak bisa melamar ke tim buatanmu sendiri.' });
        return;
      }
      applicantId = currentUserId;
    } else {
      // INVITE
      if (teamPost.authorId !== currentUserId) {
        res.status(403).json({
          error: 'Hanya pembuat lowongan tim yang dapat mengundang kandidat.',
        });
        return;
      }
      if (!parsed.applicantId) {
        res.status(400).json({ error: 'ID kandidat (applicantId) wajib diisi untuk undangan.' });
        return;
      }
      if (parsed.applicantId === currentUserId) {
        res.status(400).json({ error: 'Kamu tidak bisa mengundang dirimu sendiri.' });
        return;
      }
      const targetUser = await prisma.user.findUnique({ where: { id: parsed.applicantId } });
      if (!targetUser) {
        res.status(404).json({ error: 'Kandidat mahasiswa tidak ditemukan.' });
        return;
      }
      applicantId = parsed.applicantId;
    }

    const existing = await prisma.teamApplication.findUnique({
      where: {
        teamPostId_applicantId: {
          teamPostId: parsed.teamPostId,
          applicantId,
        },
      },
    });

    if (existing) {
      res.status(409).json({
        error:
          existing.type === ApplicationType.APPLY
            ? 'Lamaran untuk tim ini sudah pernah dikirim.'
            : 'Kandidat ini sudah pernah diundang ke tim tersebut.',
      });
      return;
    }

    const created = await prisma.teamApplication.create({
      data: {
        teamPostId: parsed.teamPostId,
        applicantId,
        senderId: currentUserId,
        type: parsed.type as ApplicationType,
        message: parsed.message ?? null,
        status: ApplicationStatus.PENDING,
      },
      include: applicationInclude,
    });

    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/applications/:id — Terima atau tolak lamaran/undangan
router.patch('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateStatusSchema.parse(req.body);
    const id = String(req.params.id);
    const currentUserId = req.user!.id;

    const application = await prisma.teamApplication.findUnique({
      where: { id },
      include: { teamPost: true },
    });

    if (!application) {
      res.status(404).json({ error: 'Lamaran atau undangan tidak ditemukan.' });
      return;
    }

    const canDecide =
      (application.type === ApplicationType.APPLY && application.teamPost.authorId === currentUserId) ||
      (application.type === ApplicationType.INVITE && application.applicantId === currentUserId);

    if (!canDecide) {
      res.status(403).json({
        error: 'Kamu tidak memiliki izin untuk merespons lamaran/undangan ini.',
      });
      return;
    }

    const updated = await prisma.teamApplication.update({
      where: { id },
      data: { status: parsed.status as ApplicationStatus },
      include: applicationInclude,
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
