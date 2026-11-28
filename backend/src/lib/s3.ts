import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';
import { env } from '../config/env.js';

const s3Client = env.isS3Configured
  ? new S3Client({
      region: env.awsRegion,
      credentials: {
        accessKeyId: env.awsAccessKeyId,
        secretAccessKey: env.awsSecretAccessKey,
      },
    })
  : null;

export type UploadFolder = 'avatars' | 'certificates';

const ALLOWED_MIME_TYPES: Record<UploadFolder, string[]> = {
  avatars: ['image/jpeg', 'image/png', 'image/webp'],
  certificates: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
};

const MAX_FILE_SIZE_BYTES: Record<UploadFolder, number> = {
  avatars: 3 * 1024 * 1024, // 3 MB
  certificates: 10 * 1024 * 1024, // 10 MB
};

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
}

export interface PresignResult {
  uploadUrl: string | null;
  fileKey: string;
  publicUrl: string;
  mode: 's3' | 'mock';
  expiresInSeconds: number;
}

export async function generatePresignedUploadUrl(params: {
  userId: string;
  folder: UploadFolder;
  fileName: string;
  contentType: string;
  fileSize?: number;
}): Promise<PresignResult> {
  const { userId, folder, fileName, contentType, fileSize } = params;

  const allowedTypes = ALLOWED_MIME_TYPES[folder];
  if (!allowedTypes.includes(contentType)) {
    throw new Error(
      `Tipe file tidak didukung untuk ${folder}. Gunakan: ${allowedTypes.join(', ')}`
    );
  }

  const maxSize = MAX_FILE_SIZE_BYTES[folder];
  if (fileSize && fileSize > maxSize) {
    throw new Error(
      `Ukuran file terlalu besar. Maksimal ${Math.round(maxSize / (1024 * 1024))} MB.`
    );
  }

  const cleanName = sanitizeFileName(fileName);
  const uniqueSuffix = crypto.randomBytes(6).toString('hex');
  const fileKey = `${folder}/${userId}/${Date.now()}-${uniqueSuffix}-${cleanName}`;

  if (!s3Client || !env.isS3Configured) {
    // Mode lokal ketika S3 belum dikonfigurasi
    return {
      uploadUrl: null,
      fileKey,
      publicUrl: `/api/uploads/mock/${encodeURIComponent(fileKey)}`,
      mode: 'mock',
      expiresInSeconds: 300,
    };
  }

  const command = new PutObjectCommand({
    Bucket: env.s3BucketName,
    Key: fileKey,
    ContentType: contentType,
  });

  const expiresInSeconds = 300;
  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });

  const baseUrl =
    env.s3PublicBaseUrl || `https://${env.s3BucketName}.s3.${env.awsRegion}.amazonaws.com`;
  const publicUrl = `${baseUrl.replace(/\/$/, '')}/${fileKey}`;

  return {
    uploadUrl,
    fileKey,
    publicUrl,
    mode: 's3',
    expiresInSeconds,
  };
}
