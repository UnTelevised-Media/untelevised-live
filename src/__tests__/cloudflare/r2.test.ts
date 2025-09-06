/**
 * Cloudflare R2 Storage Integration Tests
 * 
 * Tests for R2 storage operations including file uploads, downloads,
 * signed URLs, and metadata management.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { R2Storage } from '@/lib/r2-storage';

// Mock AWS S3 Client
const mockS3Client = {
  send: jest.fn(),
};

// Mock S3 Commands
const mockPutObjectCommand = jest.fn();
const mockGetObjectCommand = jest.fn();
const mockDeleteObjectCommand = jest.fn();
const mockListObjectsV2Command = jest.fn();
const mockHeadObjectCommand = jest.fn();

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn(() => mockS3Client),
  PutObjectCommand: mockPutObjectCommand,
  GetObjectCommand: mockGetObjectCommand,
  DeleteObjectCommand: mockDeleteObjectCommand,
  ListObjectsV2Command: mockListObjectsV2Command,
  HeadObjectCommand: mockHeadObjectCommand,
}));

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(),
}));

describe('Cloudflare R2 Storage Integration', () => {
  let r2Storage: R2Storage;

  beforeEach(() => {
    jest.clearAllMocks();
    
    r2Storage = new R2Storage({
      accountId: 'test-account-id',
      accessKeyId: 'test-access-key',
      secretAccessKey: 'test-secret-key',
      bucketName: 'test-bucket',
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('File Upload Operations', () => {
    it('should upload file successfully', async () => {
      const testKey = 'test-folder/test-file.txt';
      const testData = Buffer.from('test content');
      const expectedUrl = `https://test-account-id.r2.cloudflarestorage.com/test-bucket/${testKey}`;

      mockS3Client.send.mockResolvedValue({});

      const result = await r2Storage.upload(testKey, testData, {
        contentType: 'text/plain',
        metadata: { purpose: 'test' },
      });

      expect(mockPutObjectCommand).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: testKey,
        Body: testData,
        ContentType: 'text/plain',
        Metadata: { purpose: 'test' },
        CacheControl: 'public, max-age=31536000',
        Expires: undefined,
      });

      expect(result).toBe(expectedUrl);
    });

    it('should upload video with proper metadata', async () => {
      const testKey = 'videos/test-video.mp4';
      const testData = Buffer.from('video content');

      mockS3Client.send.mockResolvedValue({});

      await r2Storage.uploadVideo(testKey, testData, 'video/mp4');

      expect(mockPutObjectCommand).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: testKey,
        Body: testData,
        ContentType: 'video/mp4',
        Metadata: {
          type: 'video',
          uploadedAt: expect.any(String),
        },
        CacheControl: 'public, max-age=86400',
        Expires: undefined,
      });
    });

    it('should handle upload failures', async () => {
      const testKey = 'test-folder/test-file.txt';
      const testData = Buffer.from('test content');
      const error = new Error('Upload failed');

      mockS3Client.send.mockRejectedValue(error);

      await expect(r2Storage.upload(testKey, testData)).rejects.toThrow(
        'Failed to upload to R2: Upload failed'
      );
    });
  });

  describe('File Download Operations', () => {
    it('should download file successfully', async () => {
      const testKey = 'test-folder/test-file.txt';
      const testContent = 'test content';

      mockS3Client.send.mockResolvedValue({
        Body: {
          transformToByteArray: () => Promise.resolve(Buffer.from(testContent)),
        },
      });

      const result = await r2Storage.download(testKey);

      expect(mockGetObjectCommand).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: testKey,
      });

      expect(result?.toString()).toBe(testContent);
    });

    it('should handle download failures', async () => {
      const testKey = 'non-existent-file.txt';
      const error = new Error('File not found');

      mockS3Client.send.mockRejectedValue(error);

      await expect(r2Storage.download(testKey)).rejects.toThrow(
        'Failed to download from R2: File not found'
      );
    });
  });

  describe('File Management Operations', () => {
    it('should check if file exists', async () => {
      const testKey = 'existing-file.txt';

      mockS3Client.send.mockResolvedValue({
        ContentLength: 1024,
        LastModified: new Date(),
      });

      const exists = await r2Storage.exists(testKey);

      expect(mockHeadObjectCommand).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: testKey,
      });

      expect(exists).toBe(true);
    });

    it('should return false for non-existent files', async () => {
      const testKey = 'non-existent-file.txt';
      const error = new Error('NotFound');
      error.name = 'NotFound';

      mockS3Client.send.mockRejectedValue(error);

      const exists = await r2Storage.exists(testKey);
      expect(exists).toBe(false);
    });

    it('should delete file successfully', async () => {
      const testKey = 'file-to-delete.txt';

      mockS3Client.send.mockResolvedValue({});

      await r2Storage.delete(testKey);

      expect(mockDeleteObjectCommand).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: testKey,
      });
    });

    it('should list files with prefix', async () => {
      const prefix = 'videos/';
      const mockObjects = [
        {
          Key: 'videos/video1.mp4',
          Size: 1048576,
          LastModified: new Date('2023-12-21'),
          ETag: '"abc123"',
        },
        {
          Key: 'videos/video2.mp4',
          Size: 2097152,
          LastModified: new Date('2023-12-22'),
          ETag: '"def456"',
        },
      ];

      mockS3Client.send.mockResolvedValue({
        Contents: mockObjects,
        IsTruncated: false,
      });

      const result = await r2Storage.list(prefix, 10);

      expect(mockListObjectsV2Command).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Prefix: prefix,
        MaxKeys: 10,
      });

      expect(result).toHaveLength(2);
      expect(result[0].key).toBe('videos/video1.mp4');
      expect(result[0].size).toBe(1048576);
    });
  });

  describe('Signed URL Operations', () => {
    it('should generate signed upload URL', async () => {
      const testKey = 'uploads/new-file.txt';
      const contentType = 'text/plain';
      const expiresIn = 3600;

      const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
      getSignedUrl.mockResolvedValue('https://signed-upload-url.com');

      const signedUrl = await r2Storage.getSignedUploadUrl(testKey, contentType, expiresIn);

      expect(getSignedUrl).toHaveBeenCalledWith(
        mockS3Client,
        expect.any(Object), // PutObjectCommand
        { expiresIn }
      );

      expect(signedUrl).toBe('https://signed-upload-url.com');
    });

    it('should generate signed download URL', async () => {
      const testKey = 'downloads/file.txt';
      const expiresIn = 1800;

      const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
      getSignedUrl.mockResolvedValue('https://signed-download-url.com');

      const signedUrl = await r2Storage.getSignedDownloadUrl(testKey, expiresIn);

      expect(getSignedUrl).toHaveBeenCalledWith(
        mockS3Client,
        expect.any(Object), // GetObjectCommand
        { expiresIn }
      );

      expect(signedUrl).toBe('https://signed-download-url.com');
    });
  });

  describe('Metadata Operations', () => {
    it('should get file metadata', async () => {
      const testKey = 'test-file.txt';
      const mockMetadata = {
        ContentLength: 1024,
        ContentType: 'text/plain',
        LastModified: new Date('2023-12-21'),
        ETag: '"abc123"',
        Metadata: { purpose: 'test' },
      };

      mockS3Client.send.mockResolvedValue(mockMetadata);

      const metadata = await r2Storage.getMetadata(testKey);

      expect(mockHeadObjectCommand).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: testKey,
      });

      expect(metadata).toEqual({
        key: testKey,
        size: 1024,
        contentType: 'text/plain',
        lastModified: mockMetadata.LastModified,
        etag: '"abc123"',
        metadata: { purpose: 'test' },
      });
    });

    it('should handle metadata retrieval errors', async () => {
      const testKey = 'non-existent-file.txt';
      const error = new Error('File not found');

      mockS3Client.send.mockRejectedValue(error);

      await expect(r2Storage.getMetadata(testKey)).rejects.toThrow(
        'Failed to get metadata from R2: File not found'
      );
    });
  });

  describe('Public URL Generation', () => {
    it('should generate correct public URL', () => {
      const testKey = 'public/image.jpg';
      const expectedUrl = `https://test-account-id.r2.cloudflarestorage.com/test-bucket/${testKey}`;

      const publicUrl = r2Storage.getPublicUrl(testKey);
      expect(publicUrl).toBe(expectedUrl);
    });

    it('should handle keys with special characters', () => {
      const testKey = 'folder/file with spaces & symbols.txt';
      const expectedUrl = `https://test-account-id.r2.cloudflarestorage.com/test-bucket/${encodeURIComponent(testKey)}`;

      const publicUrl = r2Storage.getPublicUrl(testKey);
      expect(publicUrl).toBe(expectedUrl);
    });
  });

  describe('Batch Operations', () => {
    it('should handle multiple file uploads', async () => {
      const files = [
        { key: 'file1.txt', data: Buffer.from('content1') },
        { key: 'file2.txt', data: Buffer.from('content2') },
        { key: 'file3.txt', data: Buffer.from('content3') },
      ];

      mockS3Client.send.mockResolvedValue({});

      const uploadPromises = files.map(({ key, data }) =>
        r2Storage.upload(key, data)
      );

      await Promise.all(uploadPromises);

      expect(mockS3Client.send).toHaveBeenCalledTimes(3);
    });

    it('should handle batch deletions', async () => {
      const keys = ['file1.txt', 'file2.txt', 'file3.txt'];

      mockS3Client.send.mockResolvedValue({});

      const deletePromises = keys.map(key => r2Storage.delete(key));
      await Promise.all(deletePromises);

      expect(mockS3Client.send).toHaveBeenCalledTimes(3);
    });
  });
});
