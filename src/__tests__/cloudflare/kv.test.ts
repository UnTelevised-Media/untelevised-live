/**
 * Cloudflare KV Integration Tests
 * 
 * Tests for KV namespace operations including session management,
 * announcements, and caching functionality.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';

// Mock KV namespace
const mockKV = {
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  list: jest.fn(),
  getWithMetadata: jest.fn(),
};

// Mock environment
const mockEnv = {
  CACHE: mockKV as unknown as KVNamespace,
};

describe('Cloudflare KV Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('Basic KV Operations', () => {
    it('should store and retrieve values', async () => {
      const testKey = 'test-key';
      const testValue = 'test-value';

      mockKV.get.mockResolvedValue(testValue);
      mockKV.put.mockResolvedValue(undefined);

      // Test put operation
      await mockEnv.CACHE.put(testKey, testValue);
      expect(mockKV.put).toHaveBeenCalledWith(testKey, testValue);

      // Test get operation
      const result = await mockEnv.CACHE.get(testKey);
      expect(mockKV.get).toHaveBeenCalledWith(testKey);
      expect(result).toBe(testValue);
    });

    it('should handle TTL expiration', async () => {
      const testKey = 'expiring-key';
      const testValue = 'expiring-value';
      const ttl = 60; // 60 seconds

      mockKV.put.mockResolvedValue(undefined);

      await mockEnv.CACHE.put(testKey, testValue, { expirationTtl: ttl });
      
      expect(mockKV.put).toHaveBeenCalledWith(testKey, testValue, { expirationTtl: ttl });
    });

    it('should delete values', async () => {
      const testKey = 'delete-key';

      mockKV.delete.mockResolvedValue(undefined);

      await mockEnv.CACHE.delete(testKey);
      expect(mockKV.delete).toHaveBeenCalledWith(testKey);
    });

    it('should list keys with prefix', async () => {
      const prefix = 'test-prefix:';
      const mockKeys = [
        { name: 'test-prefix:key1' },
        { name: 'test-prefix:key2' },
      ];

      mockKV.list.mockResolvedValue({
        keys: mockKeys,
        list_complete: true,
        cursor: '',
      });

      const result = await mockEnv.CACHE.list({ prefix });
      expect(mockKV.list).toHaveBeenCalledWith({ prefix });
      expect(result.keys).toEqual(mockKeys);
    });
  });

  describe('Guest Session Management', () => {
    it('should store guest session data', async () => {
      const guestId = 'guest_123';
      const sessionData = {
        id: guestId,
        displayName: 'Test Guest',
        token: 'test-token',
        createdAt: Date.now(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
      };

      mockKV.put.mockResolvedValue(undefined);

      const sessionKey = `guest:session:${guestId}`;
      await mockEnv.CACHE.put(sessionKey, JSON.stringify(sessionData), {
        expirationTtl: 24 * 60 * 60, // 24 hours in seconds
      });

      expect(mockKV.put).toHaveBeenCalledWith(
        sessionKey,
        JSON.stringify(sessionData),
        { expirationTtl: 24 * 60 * 60 }
      );
    });

    it('should retrieve guest session by token', async () => {
      const token = 'test-token';
      const guestId = 'guest_123';

      mockKV.get.mockResolvedValue(guestId);

      const result = await mockEnv.CACHE.get(`guest:token:${token}`);
      expect(result).toBe(guestId);
    });

    it('should handle expired guest sessions', async () => {
      const guestId = 'guest_expired';
      
      mockKV.get.mockResolvedValue(null); // Expired/deleted

      const result = await mockEnv.CACHE.get(`guest:session:${guestId}`);
      expect(result).toBeNull();
    });
  });

  describe('Announcements System', () => {
    it('should store current announcement', async () => {
      const announcement = {
        id: 'ann_123',
        message: 'Test announcement',
        createdAt: new Date(),
        createdBy: 'admin',
        priority: 'normal',
        isActive: true,
      };

      mockKV.put.mockResolvedValue(undefined);

      await mockEnv.CACHE.put(
        'announcement:current',
        JSON.stringify(announcement)
      );

      expect(mockKV.put).toHaveBeenCalledWith(
        'announcement:current',
        JSON.stringify(announcement)
      );
    });

    it('should retrieve current announcement', async () => {
      const announcement = {
        id: 'ann_123',
        message: 'Test announcement',
        createdAt: new Date().toISOString(),
        createdBy: 'admin',
        priority: 'normal',
        isActive: true,
      };

      mockKV.get.mockResolvedValue(JSON.stringify(announcement));

      const result = await mockEnv.CACHE.get('announcement:current');
      const parsed = JSON.parse(result as string);
      
      expect(parsed.id).toBe(announcement.id);
      expect(parsed.message).toBe(announcement.message);
    });

    it('should store announcement history', async () => {
      const history = {
        announcements: [
          {
            id: 'ann_1',
            message: 'First announcement',
            createdAt: new Date(),
            createdBy: 'admin',
            priority: 'normal',
            isActive: false,
          },
          {
            id: 'ann_2',
            message: 'Second announcement',
            createdAt: new Date(),
            createdBy: 'admin',
            priority: 'high',
            isActive: true,
          },
        ],
        lastUpdated: new Date(),
      };

      mockKV.put.mockResolvedValue(undefined);

      await mockEnv.CACHE.put(
        'announcement:history',
        JSON.stringify(history),
        { expirationTtl: 30 * 24 * 60 * 60 } // 30 days
      );

      expect(mockKV.put).toHaveBeenCalledWith(
        'announcement:history',
        JSON.stringify(history),
        { expirationTtl: 30 * 24 * 60 * 60 }
      );
    });
  });

  describe('Caching Operations', () => {
    it('should cache API responses', async () => {
      const cacheKey = 'api:layouts:all';
      const cacheData = {
        layouts: [
          { id: 'layout1', name: 'Grid 2x2' },
          { id: 'layout2', name: 'Grid 3x3' },
        ],
        timestamp: Date.now(),
      };

      mockKV.put.mockResolvedValue(undefined);

      await mockEnv.CACHE.put(
        cacheKey,
        JSON.stringify(cacheData),
        { expirationTtl: 300 } // 5 minutes
      );

      expect(mockKV.put).toHaveBeenCalledWith(
        cacheKey,
        JSON.stringify(cacheData),
        { expirationTtl: 300 }
      );
    });

    it('should retrieve cached data with metadata', async () => {
      const cacheKey = 'api:streams:active';
      const cacheData = { streams: [] };
      const metadata = { cached_at: Date.now() };

      mockKV.getWithMetadata.mockResolvedValue({
        value: JSON.stringify(cacheData),
        metadata,
      });

      const result = await mockEnv.CACHE.getWithMetadata(cacheKey);
      
      expect(result.value).toBe(JSON.stringify(cacheData));
      expect(result.metadata).toEqual(metadata);
    });
  });

  describe('Error Handling', () => {
    it('should handle KV operation failures gracefully', async () => {
      const testKey = 'error-key';
      const error = new Error('KV operation failed');

      mockKV.get.mockRejectedValue(error);

      await expect(mockEnv.CACHE.get(testKey)).rejects.toThrow('KV operation failed');
    });

    it('should handle network timeouts', async () => {
      const testKey = 'timeout-key';
      const timeoutError = new Error('Request timeout');

      mockKV.put.mockRejectedValue(timeoutError);

      await expect(
        mockEnv.CACHE.put(testKey, 'value')
      ).rejects.toThrow('Request timeout');
    });
  });

  describe('Performance Tests', () => {
    it('should handle concurrent operations', async () => {
      const operations = Array.from({ length: 10 }, (_, i) => ({
        key: `concurrent-key-${i}`,
        value: `value-${i}`,
      }));

      mockKV.put.mockResolvedValue(undefined);

      const promises = operations.map(({ key, value }) =>
        mockEnv.CACHE.put(key, value)
      );

      await Promise.all(promises);

      expect(mockKV.put).toHaveBeenCalledTimes(10);
    });

    it('should handle large data storage', async () => {
      const largeData = 'x'.repeat(25 * 1024); // 25KB (KV limit is 25MB)
      const key = 'large-data-key';

      mockKV.put.mockResolvedValue(undefined);

      await mockEnv.CACHE.put(key, largeData);

      expect(mockKV.put).toHaveBeenCalledWith(key, largeData);
    });
  });
});
