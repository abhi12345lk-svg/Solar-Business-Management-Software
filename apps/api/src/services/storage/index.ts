import { IObjectStorageAdapter } from './types.js';
import { S3StorageAdapter } from './S3StorageAdapter.js';
import { MemoryStorageAdapter } from './MemoryStorageAdapter.js';
import { CloudinaryStorageAdapter } from './CloudinaryStorageAdapter.js';
import { config } from '../../config/env.js';

export * from './types.js';
export * from './S3StorageAdapter.js';
export * from './MemoryStorageAdapter.js';
export * from './CloudinaryStorageAdapter.js';

let activeStorageAdapter: IObjectStorageAdapter | null = null;

export function getStorageAdapter(): IObjectStorageAdapter {
  if (activeStorageAdapter) {
    return activeStorageAdapter;
  }

  const currentEnv = process.env.NODE_ENV || config.NODE_ENV;
  const currentProvider = process.env.STORAGE_PROVIDER || config.STORAGE_PROVIDER;

  const hasCloudinary = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

  const isServerlessOrStandalone = Boolean(
    process.env.VERCEL ||
    process.env.VERCEL_ENV ||
    process.env.NETLIFY ||
    process.env.NO_AWS === 'true'
  );

  // Strict production fail-safe: Never silently fall back to simulated storage in production unless AWS is intentionally not used/serverless
  if (
    currentEnv === 'production' &&
    currentProvider !== 's3' &&
    currentProvider !== 'cloudinary' &&
    !hasCloudinary &&
    !isServerlessOrStandalone
  ) {
    throw new Error(
      'FATAL CONFIGURATION ERROR: Production environment cannot use simulated storage. STORAGE_PROVIDER must be s3 or cloudinary.'
    );
  }

  if (currentProvider === 'cloudinary' || (currentProvider !== 's3' && hasCloudinary)) {
    activeStorageAdapter = new CloudinaryStorageAdapter({
      cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
      apiKey: process.env.CLOUDINARY_API_KEY!,
      apiSecret: process.env.CLOUDINARY_API_SECRET!
    });
    return activeStorageAdapter;
  }

  if (currentProvider === 's3') {
    activeStorageAdapter = new S3StorageAdapter({
      bucketName: config.AWS_S3_BUCKET!,
      region: config.AWS_REGION!,
      accessKeyId: config.AWS_ACCESS_KEY_ID!,
      secretAccessKey: config.AWS_SECRET_ACCESS_KEY!
    });
    return activeStorageAdapter;
  }

  activeStorageAdapter = new MemoryStorageAdapter(config.SESSION_SECRET);
  return activeStorageAdapter;
}

export function setStorageAdapter(adapter: IObjectStorageAdapter | null): void {
  activeStorageAdapter = adapter;
}

export function resetStorageAdapter(): void {
  activeStorageAdapter = null;
}
