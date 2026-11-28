import dotenv from 'dotenv';
import path from 'path';

// Muat .env dari folder backend, lalu fallback ke root jika ada
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });

function isPlaceholder(val?: string): boolean {
  if (!val) return true;
  return val.includes('xxxx') || val.includes('ganti_password');
}

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  databaseUrl: process.env.DATABASE_URL || '',

  awsRegion: process.env.AWS_REGION || 'ap-southeast-1',
  cognitoUserPoolId: process.env.COGNITO_USER_POOL_ID || '',
  cognitoClientId: process.env.COGNITO_CLIENT_ID || '',
  allowDevAuth: process.env.ALLOW_DEV_AUTH !== 'false',

  s3BucketName: process.env.S3_BUCKET_NAME || '',
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  s3PublicBaseUrl: process.env.S3_PUBLIC_BASE_URL || '',

  get isCognitoConfigured(): boolean {
    return !isPlaceholder(this.cognitoUserPoolId) && !isPlaceholder(this.cognitoClientId);
  },

  get isS3Configured(): boolean {
    return (
      !isPlaceholder(this.s3BucketName) &&
      !isPlaceholder(this.awsAccessKeyId) &&
      !isPlaceholder(this.awsSecretAccessKey)
    );
  },
};
