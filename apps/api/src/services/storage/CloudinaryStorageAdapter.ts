import { Readable } from 'node:stream';
import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import {
  IObjectStorageAdapter,
  StorageDownloadResult,
  StorageUploadOptions,
  StorageUploadResult
} from './types.js';

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export class CloudinaryStorageAdapter implements IObjectStorageAdapter {
  constructor(config: CloudinaryConfig) {
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      secure: true
    });
  }

  private async toBuffer(data: Buffer | Readable): Promise<Buffer> {
    if (Buffer.isBuffer(data)) return data;
    const chunks: Buffer[] = [];
    for await (const chunk of data) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }

  private getResourceType(contentType?: string, storageKey?: string): 'image' | 'raw' {
    if (contentType && contentType.startsWith('image/')) {
      return 'image';
    }
    if (storageKey && /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(storageKey)) {
      return 'image';
    }
    return 'raw';
  }

  async uploadObject(
    storageKey: string,
    data: Buffer | Readable,
    options: StorageUploadOptions
  ): Promise<StorageUploadResult> {
    const buffer = await this.toBuffer(data);
    const checksumSha256 =
      options.checksumSha256 || crypto.createHash('sha256').update(buffer).digest('hex');
    const resourceType = this.getResourceType(options.contentType, storageKey);

    await new Promise<void>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          public_id: storageKey,
          resource_type: resourceType,
          overwrite: true,
          invalidate: true
        },
        (error: unknown) => {
          if (error) return reject(error);
          resolve();
        }
      );
      Readable.from(buffer).pipe(uploadStream);
    });

    return {
      storageKey,
      checksumSha256,
      sizeBytes: buffer.length,
      contentType: options.contentType || 'application/octet-stream'
    };
  }

  async downloadObject(storageKey: string): Promise<StorageDownloadResult> {
    const url = await this.generatePresignedDownloadUrl(storageKey, 300);
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Cloudinary download failed for ${storageKey}: ${res.status}`);
    }
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return {
      stream: Readable.from(buffer),
      contentType: res.headers.get('content-type') || 'application/octet-stream',
      contentLength: buffer.length
    };
  }

  async deleteObject(storageKey: string): Promise<void> {
    const resourceType = this.getResourceType(undefined, storageKey);
    await cloudinary.uploader.destroy(storageKey, { resource_type: resourceType });
  }

  async objectExists(storageKey: string): Promise<boolean> {
    const resourceType = this.getResourceType(undefined, storageKey);
    try {
      await cloudinary.api.resource(storageKey, { resource_type: resourceType });
      return true;
    } catch {
      return false;
    }
  }

  async generatePresignedDownloadUrl(storageKey: string, expiresInSeconds: number): Promise<string> {
    const resourceType = this.getResourceType(undefined, storageKey);
    const expiresAt = Math.floor(Date.now() / 1000) + Math.max(1, expiresInSeconds || 300);
    // Use Cloudinary's signed private download API endpoint so:
    // 1. Raw PDFs bypass public/CDN delivery ACL restrictions (which otherwise return 401).
    // 2. Image public_ids that include file extensions (e.g. .jpeg) resolve accurately instead of 404.
    return cloudinary.utils.private_download_url(storageKey, '', {
      resource_type: resourceType,
      type: 'upload',
      expires_at: expiresAt
    });
  }

  async healthCheck(): Promise<boolean> {
    try {
      await cloudinary.api.ping();
      return true;
    } catch {
      return false;
    }
  }
}
