import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { generatePresignedUploadUrl } from '../lib/s3.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const presignSchema = z.object({
  folder: z.enum(['avatars', 'certificates']),
  fileName: z.string().min(1).max(120),
  contentType: z.string().min(3).max(100),
  fileSize: z.number().int().positive().optional(),
});

// POST /api/uploads/presign — Minta Presigned URL Amazon S3 untuk upload foto profil atau sertifikat
router.post('/presign', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = presignSchema.parse(req.body);

    const result = await generatePresignedUploadUrl({
      userId: req.user!.id,
      folder: parsed.folder,
      fileName: parsed.fileName,
      contentType: parsed.contentType,
      fileSize: parsed.fileSize,
    });

    res.json({ data: result });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Tipe file')) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof Error && err.message.startsWith('Ukuran file')) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
});

export default router;
