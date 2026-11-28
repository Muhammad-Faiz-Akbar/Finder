import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const skillInputSchema = z.union([
  z.string().min(1).max(60),
  z.object({
    name: z.string().min(1).max(60),
    level: z.string().max(40).optional(),
  }),
]);

const upsertProfileSchema = z.object({
  fullName: z.string().min(2, 'Nama lengkap minimal 2 karakter').max(100),
  major: z.string().min(2, 'Jurusan minimal 2 karakter').max(100),
  university: z.string().min(2, 'Nama kampus minimal 2 karakter').max(120),
  graduationYear: z.number().int().min(2020).max(2035).optional().nullable(),
  bio: z.string().max(600).optional().nullable(),
  openToTeam: z.boolean().optional(),
  avatarUrl: z.string().max(500).optional().nullable(),
  avatarKey: z.string().max(300).optional().nullable(),
  skills: z.array(skillInputSchema).max(20).optional(),
});

const createPortfolioSchema = z.object({
  title: z.string().min(2, 'Judul karya/proyek wajib diisi').max(150),
  achievement: z.string().min(2, 'Pencapaian wajib diisi').max(120),
  competitionName: z.string().min(2, 'Nama lomba wajib diisi').max(150),
  year: z.number().int().min(2015).max(2035),
  description: z.string().max(600).optional().nullable(),
  certificateUrl: z.string().max(500).optional().nullable(),
  certificateKey: z.string().max(300).optional().nullable(),
});

const profileInclude = {
  user: {
    select: {
      id: true,
      email: true,
    },
  },
  skills: {
    include: {
      skill: true,
    },
  },
  portfolios: {
    orderBy: [{ year: 'desc' as const }, { createdAt: 'desc' as const }],
  },
};

function formatProfile(profile: NonNullable<Awaited<ReturnType<typeof findProfileByUserId>>>) {
  return {
    id: profile.id,
    userId: profile.userId,
    email: profile.user.email,
    fullName: profile.fullName,
    avatarUrl: profile.avatarUrl,
    avatarKey: profile.avatarKey,
    major: profile.major,
    university: profile.university,
    graduationYear: profile.graduationYear,
    bio: profile.bio,
    openToTeam: profile.openToTeam,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    skills: profile.skills.map((us) => ({
      id: us.skill.id,
      name: us.skill.name,
      category: us.skill.category,
      level: us.level,
    })),
    portfolios: profile.portfolios,
  };
}

async function findProfileByUserId(userId: string) {
  return prisma.profile.findUnique({
    where: { userId },
    include: profileInclude,
  });
}

// GET /api/profiles — Cari & daftar mahasiswa berdasarkan skill, jurusan, kampus, status Open to Team
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const skillParam = typeof req.query.skill === 'string' ? req.query.skill.trim() : '';
    const major = typeof req.query.major === 'string' ? req.query.major.trim() : '';
    const university = typeof req.query.university === 'string' ? req.query.university.trim() : '';
    const openToTeamParam = req.query.openToTeam;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    const where: Record<string, unknown> = {};
    const andConditions: Record<string, unknown>[] = [];

    if (q) {
      andConditions.push({
        OR: [
          { fullName: { contains: q, mode: 'insensitive' } },
          { major: { contains: q, mode: 'insensitive' } },
          { university: { contains: q, mode: 'insensitive' } },
          { bio: { contains: q, mode: 'insensitive' } },
          {
            skills: {
              some: {
                skill: { name: { contains: q, mode: 'insensitive' } },
              },
            },
          },
        ],
      });
    }

    if (major) {
      andConditions.push({
        major: { contains: major, mode: 'insensitive' },
      });
    }

    if (university) {
      andConditions.push({
        university: { contains: university, mode: 'insensitive' },
      });
    }

    if (openToTeamParam === 'true') {
      andConditions.push({ openToTeam: true });
    } else if (openToTeamParam === 'false') {
      andConditions.push({ openToTeam: false });
    }

    if (skillParam) {
      const requestedSkills = skillParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      for (const sk of requestedSkills) {
        andConditions.push({
          skills: {
            some: {
              skill: {
                name: { contains: sk, mode: 'insensitive' },
              },
            },
          },
        });
      }
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const [total, profiles] = await Promise.all([
      prisma.profile.count({ where }),
      prisma.profile.findMany({
        where,
        include: profileInclude,
        orderBy: [{ openToTeam: 'desc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    res.json({
      data: profiles.map((p) => formatProfile(p)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/profiles/me — Profil user yang sedang masuk
router.get('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await findProfileByUserId(req.user!.id);
    if (!profile) {
      res.json({
        data: null,
        user: req.user,
      });
      return;
    }
    res.json({ data: formatProfile(profile) });
  } catch (err) {
    next(err);
  }
});

// PUT /api/profiles/me — Buat atau perbarui profil & skill
router.put('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = upsertProfileSchema.parse(req.body);
    const userId = req.user!.id;

    const updatedProfile = await prisma.$transaction(async (tx) => {
      const profile = await tx.profile.upsert({
        where: { userId },
        update: {
          fullName: parsed.fullName,
          major: parsed.major,
          university: parsed.university,
          graduationYear: parsed.graduationYear ?? null,
          bio: parsed.bio ?? null,
          openToTeam: parsed.openToTeam ?? true,
          ...(parsed.avatarUrl !== undefined ? { avatarUrl: parsed.avatarUrl } : {}),
          ...(parsed.avatarKey !== undefined ? { avatarKey: parsed.avatarKey } : {}),
        },
        create: {
          userId,
          fullName: parsed.fullName,
          major: parsed.major,
          university: parsed.university,
          graduationYear: parsed.graduationYear ?? null,
          bio: parsed.bio ?? null,
          openToTeam: parsed.openToTeam ?? true,
          avatarUrl: parsed.avatarUrl ?? null,
          avatarKey: parsed.avatarKey ?? null,
        },
      });

      if (parsed.skills) {
        await tx.userSkill.deleteMany({ where: { profileId: profile.id } });

        const seenNames = new Set<string>();
        for (const item of parsed.skills) {
          const rawName = typeof item === 'string' ? item : item.name;
          const level = typeof item === 'string' ? undefined : item.level;
          const cleanName = rawName.trim();
          const key = cleanName.toLowerCase();
          if (!cleanName || seenNames.has(key)) continue;
          seenNames.add(key);

          let skill = await tx.skill.findFirst({
            where: { name: { equals: cleanName, mode: 'insensitive' } },
          });

          if (!skill) {
            skill = await tx.skill.create({ data: { name: cleanName } });
          }

          await tx.userSkill.create({
            data: {
              profileId: profile.id,
              skillId: skill.id,
              level: level || null,
            },
          });
        }
      }

      return tx.profile.findUniqueOrThrow({
        where: { id: profile.id },
        include: profileInclude,
      });
    });

    res.json({ data: formatProfile(updatedProfile) });
  } catch (err) {
    next(err);
  }
});

// POST /api/profiles/me/portfolios — Tambah riwayat lomba & sertifikat prestasi
router.post(
  '/me/portfolios',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createPortfolioSchema.parse(req.body);
      const profile = await prisma.profile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        res.status(400).json({
          error: 'Lengkapi profil mahasiswa terlebih dahulu sebelum menambah prestasi.',
        });
        return;
      }

      const portfolio = await prisma.portfolio.create({
        data: {
          profileId: profile.id,
          title: parsed.title,
          achievement: parsed.achievement,
          competitionName: parsed.competitionName,
          year: parsed.year,
          description: parsed.description ?? null,
          certificateUrl: parsed.certificateUrl ?? null,
          certificateKey: parsed.certificateKey ?? null,
        },
      });

      res.status(201).json({ data: portfolio });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/profiles/me/portfolios/:portfolioId — Hapus item prestasi milik sendiri
router.delete(
  '/me/portfolios/:portfolioId',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.profile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        res.status(404).json({ error: 'Profil tidak ditemukan.' });
        return;
      }

      const deleted = await prisma.portfolio.deleteMany({
        where: {
          id: String(req.params.portfolioId),
          profileId: profile.id,
        },
      });

      if (deleted.count === 0) {
        res.status(404).json({ error: 'Portofolio tidak ditemukan.' });
        return;
      }

      res.json({ message: 'Portofolio berhasil dihapus.' });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/profiles/:id — Detail profil mahasiswa (berdasarkan profileId atau userId)
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const profile = await prisma.profile.findFirst({
      where: {
        OR: [{ id }, { userId: id }],
      },
      include: profileInclude,
    });

    if (!profile) {
      res.status(404).json({ error: 'Profil mahasiswa tidak ditemukan.' });
      return;
    }

    res.json({ data: formatProfile(profile) });
  } catch (err) {
    next(err);
  }
});

export default router;
