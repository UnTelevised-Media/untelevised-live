import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  endpoint?: string;
}

export interface UploadOptions {
  contentType?: string;
  metadata?: Record<string, string>;
  cacheControl?: string;
  expires?: Date;
}

export interface StorageObject {
  key: string;
  size: number;
  lastModified: Date;
  etag: string;
  contentType?: string;
  metadata?: Record<string, string>;
}

export class R2Storage {
  private client: S3Client;
  private bucketName: string;

  constructor(config: R2Config) {
    this.bucketName = config.bucketName;

    this.client = new S3Client({
      region: "auto",
      endpoint:
        config.endpoint ??
        `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  async upload(
    key: string,
    data: Buffer | Uint8Array | string,
    options: UploadOptions = {}
  ): Promise<string> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: data,
        ContentType: options.contentType ?? "application/octet-stream",
        Metadata: options.metadata,
        CacheControl: options.cacheControl ?? "public, max-age=31536000",
        Expires: options.expires,
      });

      await this.client.send(command);
      return this.getPublicUrl(key);
    } catch (error) {
      console.error("R2 upload failed:", error);
      throw new Error(
        `Failed to upload to R2: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  async uploadStream(
    key: string,
    stream: ReadableStream,
    options: UploadOptions = {}
  ): Promise<string> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: stream,
        ContentType: options.contentType ?? "application/octet-stream",
        Metadata: options.metadata,
        CacheControl: options.cacheControl ?? "public, max-age=31536000",
        Expires: options.expires,
      });

      await this.client.send(command);
      return this.getPublicUrl(key);
    } catch (error) {
      console.error("R2 stream upload failed:", error);
      throw new Error(
        `Failed to upload stream to R2: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  async download(key: string): Promise<Buffer> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const response = await this.client.send(command);

      if (!response.Body) {
        throw new Error("No data received from R2");
      }

      // Convert stream to buffer
      const chunks: Uint8Array[] = [];
      const reader = response.Body.transformToWebStream().getReader();

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        chunks.push(value);
      }

      return Buffer.concat(chunks);
    } catch (error) {
      console.error("R2 download failed:", error);
      throw new Error(
        `Failed to download from R2: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  async getSignedDownloadUrl(
    key: string,
    expiresIn: number = 3600
  ): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      return await getSignedUrl(this.client, command, { expiresIn });
    } catch (error) {
      console.error("Failed to generate signed URL:", error);
      throw new Error(
        `Failed to generate signed URL: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  async getSignedUploadUrl(
    key: string,
    contentType: string,
    expiresIn: number = 3600
  ): Promise<string> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        ContentType: contentType,
      });

      return await getSignedUrl(this.client, command, { expiresIn });
    } catch (error) {
      console.error("Failed to generate signed upload URL:", error);
      throw new Error(
        `Failed to generate signed upload URL: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.client.send(command);
    } catch (error) {
      console.error("R2 delete failed:", error);
      throw new Error(
        `Failed to delete from R2: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.client.send(command);
      return true;
    } catch (error) {
      return false;
    }
  }

  async list(
    prefix?: string,
    maxKeys: number = 1000
  ): Promise<StorageObject[]> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
        MaxKeys: maxKeys,
      });

      const response = await this.client.send(command);

      return (response.Contents ?? []).map((obj) => ({
        key: obj.Key!,
        size: obj.Size!,
        lastModified: obj.LastModified!,
        etag: obj.ETag!,
      }));
    } catch (error) {
      console.error("R2 list failed:", error);
      throw new Error(
        `Failed to list R2 objects: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  async getMetadata(key: string): Promise<StorageObject | null> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const response = await this.client.send(command);

      return {
        key,
        size: response.ContentLength!,
        lastModified: response.LastModified!,
        etag: response.ETag!,
        contentType: response.ContentType,
        metadata: response.Metadata,
      };
    } catch (error) {
      return null;
    }
  }

  getPublicUrl(key: string): string {
    // Construct public URL for R2 bucket
    // Format: https://<bucket>.<account-id>.r2.cloudflarestorage.com/<key>
    // Or use custom domain if configured
    return `https://${this.bucketName}.r2.dev/${key}`;
  }

  // Utility methods for common file operations
  async uploadImage(
    key: string,
    imageData: Buffer,
    contentType: string = "image/jpeg"
  ): Promise<string> {
    return this.upload(key, imageData, {
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
      metadata: {
        type: "image",
        uploadedAt: new Date().toISOString(),
      },
    });
  }

  async uploadVideo(
    key: string,
    videoData: Buffer | ReadableStream,
    contentType: string = "video/mp4"
  ): Promise<string> {
    const options: UploadOptions = {
      contentType,
      cacheControl: "public, max-age=86400",
      metadata: {
        type: "video",
        uploadedAt: new Date().toISOString(),
      },
    };

    if (videoData instanceof Buffer) {
      return this.upload(key, videoData, options);
    } else {
      // TypeScript now knows videoData is ReadableStream
      return this.uploadStream(key, videoData as ReadableStream, options);
    }
  }

  async uploadThumbnail(
    key: string,
    thumbnailData: Buffer,
    contentType: string = "image/jpeg"
  ): Promise<string> {
    return this.upload(key, thumbnailData, {
      contentType,
      cacheControl: "public, max-age=86400",
      metadata: {
        type: "thumbnail",
        uploadedAt: new Date().toISOString(),
      },
    });
  }

  // Batch operations
  async deleteMultiple(keys: string[]): Promise<void> {
    const deletePromises = keys.map((key) => this.delete(key));
    await Promise.all(deletePromises);
  }

  async copyObject(sourceKey: string, destinationKey: string): Promise<void> {
    try {
      // Download and re-upload (R2 doesn't support server-side copy yet)
      const data = await this.download(sourceKey);
      const metadata = await this.getMetadata(sourceKey);

      await this.upload(destinationKey, data, {
        contentType: metadata?.contentType,
        metadata: metadata?.metadata,
      });
    } catch (error) {
      console.error("R2 copy failed:", error);
      throw new Error(
        `Failed to copy object in R2: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }
}

// Create singleton instance
let r2Instance: R2Storage | null = null;

export function getR2Storage(): R2Storage {
  if (!r2Instance) {
    const config: R2Config = {
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID!,
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      bucketName: process.env.R2_BUCKET_NAME!,
      endpoint: process.env.R2_ENDPOINT,
    };

    r2Instance = new R2Storage(config);
  }

  return r2Instance;
}
