/**
 * Health Monitoring Integration Tests
 * 
 * End-to-end tests for the health monitoring system including
 * all Cloudflare services health checks and API endpoints.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { createHealthMonitor } from '@/lib/monitoring/health-checks';
import { createAnalytics } from '@/lib/analytics/cloudflare-analytics';

// Mock implementations
const mockKV = {
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  list: jest.fn(),
  getWithMetadata: jest.fn(),
};

const mockAnalyticsDataset = {
  writeDataPoint: jest.fn(),
};

const mockDurableObjectNamespace = {
  idFromName: jest.fn(),
  get: jest.fn(),
};

const mockChatRoom = {
  fetch: jest.fn(),
};

// Mock R2 Storage
jest.mock('@/lib/r2-storage', () => ({
  getR2Storage: jest.fn(() => ({
    upload: jest.fn().mockResolvedValue('https://test-url.com'),
    exists: jest.fn().mockResolvedValue(true),
    download: jest.fn().mockResolvedValue(Buffer.from('test-content')),
    delete: jest.fn().mockResolvedValue(undefined),
  })),
}));

describe('Health Monitoring Integration', () => {
  let analytics: any;
  let healthMonitor: any;
  let mockEnv: any;

  beforeEach(() => {
    jest.clearAllMocks();
    
    analytics = createAnalytics({ ANALYTICS: mockAnalyticsDataset });
    healthMonitor = createHealthMonitor(analytics);
    
    mockEnv = {
      CACHE: mockKV as unknown as KVNamespace,
      CHAT_ROOM: mockDurableObjectNamespace as unknown as DurableObjectNamespace,
      ANALYTICS: mockAnalyticsDataset,
    };

    // Setup default mock responses
    mockKV.put.mockResolvedValue(undefined);
    mockKV.get.mockResolvedValue('health-check-value');
    mockKV.delete.mockResolvedValue(undefined);
    
    mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);
    
    mockDurableObjectNamespace.idFromName.mockReturnValue('test-id');
    mockDurableObjectNamespace.get.mockReturnValue(mockChatRoom);
    mockChatRoom.fetch.mockResolvedValue(new Response('OK', { status: 200 }));
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('Individual Service Health Checks', () => {
    it('should successfully check KV health', async () => {
      const result = await healthMonitor.checkKVHealth(mockEnv.CACHE);

      expect(result.service).toBe('cloudflare-kv');
      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBeGreaterThan(0);
      expect(result.timestamp).toBeGreaterThan(0);
      expect(result.details?.operations).toEqual(['put', 'get', 'delete']);

      // Verify KV operations were called
      expect(mockKV.put).toHaveBeenCalled();
      expect(mockKV.get).toHaveBeenCalled();
      expect(mockKV.delete).toHaveBeenCalled();
    });

    it('should successfully check R2 health', async () => {
      const result = await healthMonitor.checkR2Health();

      expect(result.service).toBe('cloudflare-r2');
      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBeGreaterThan(0);
      expect(result.details?.operations).toEqual(['upload', 'exists', 'download', 'delete']);
    });

    it('should successfully check Analytics health', async () => {
      const result = await healthMonitor.checkAnalyticsHealth();

      expect(result.service).toBe('cloudflare-analytics');
      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBeGreaterThan(0);
      expect(result.details?.eventSent).toBe(true);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });

    it('should successfully check Durable Objects health', async () => {
      const result = await healthMonitor.checkDurableObjectsHealth(mockEnv.CHAT_ROOM);

      expect(result.service).toBe('cloudflare-durable-objects');
      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBeGreaterThan(0);

      expect(mockDurableObjectNamespace.idFromName).toHaveBeenCalled();
      expect(mockChatRoom.fetch).toHaveBeenCalled();
    });
  });

  describe('Service Health Check Failures', () => {
    it('should handle KV failures gracefully', async () => {
      const error = new Error('KV service unavailable');
      mockKV.put.mockRejectedValue(error);

      const result = await healthMonitor.checkKVHealth(mockEnv.CACHE);

      expect(result.service).toBe('cloudflare-kv');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('KV service unavailable');
    });

    it('should handle R2 failures gracefully', async () => {
      const { getR2Storage } = require('@/lib/r2-storage');
      getR2Storage.mockReturnValue({
        upload: jest.fn().mockRejectedValue(new Error('R2 upload failed')),
      });

      const result = await healthMonitor.checkR2Health();

      expect(result.service).toBe('cloudflare-r2');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('R2 upload failed');
    });

    it('should handle Analytics failures gracefully', async () => {
      const error = new Error('Analytics service down');
      mockAnalyticsDataset.writeDataPoint.mockRejectedValue(error);

      const result = await healthMonitor.checkAnalyticsHealth();

      expect(result.service).toBe('cloudflare-analytics');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Analytics service down');
    });

    it('should handle Durable Objects failures gracefully', async () => {
      mockChatRoom.fetch.mockRejectedValue(new Error('Durable Object error'));

      const result = await healthMonitor.checkDurableObjectsHealth(mockEnv.CHAT_ROOM);

      expect(result.service).toBe('cloudflare-durable-objects');
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Durable Object error');
    });
  });

  describe('Full Health Check', () => {
    it('should run comprehensive health check on all services', async () => {
      const summary = await healthMonitor.runFullHealthCheck(mockEnv);

      expect(summary.overall).toBe('healthy');
      expect(summary.services).toHaveLength(4); // KV, R2, Analytics, Durable Objects
      expect(summary.timestamp).toBeGreaterThan(0);
      expect(summary.uptime).toBeGreaterThan(0);

      // Verify all services were checked
      const serviceNames = summary.services.map(s => s.service);
      expect(serviceNames).toContain('cloudflare-kv');
      expect(serviceNames).toContain('cloudflare-r2');
      expect(serviceNames).toContain('cloudflare-analytics');
      expect(serviceNames).toContain('cloudflare-durable-objects');
    });

    it('should report degraded status when some services are slow', async () => {
      // Make KV slow but functional
      mockKV.put.mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 1500))
      );

      const summary = await healthMonitor.runFullHealthCheck(mockEnv);

      expect(summary.overall).toBe('degraded');
      
      const kvService = summary.services.find(s => s.service === 'cloudflare-kv');
      expect(kvService?.status).toBe('degraded');
    });

    it('should report unhealthy status when services fail', async () => {
      // Make multiple services fail
      mockKV.put.mockRejectedValue(new Error('KV failed'));
      mockChatRoom.fetch.mockRejectedValue(new Error('DO failed'));

      const summary = await healthMonitor.runFullHealthCheck(mockEnv);

      expect(summary.overall).toBe('unhealthy');
      
      const failedServices = summary.services.filter(s => s.status === 'unhealthy');
      expect(failedServices.length).toBeGreaterThan(0);
    });
  });

  describe('Health History and Uptime', () => {
    it('should track health check history', async () => {
      // Run several health checks
      await healthMonitor.checkKVHealth(mockEnv.CACHE);
      await healthMonitor.checkR2Health();
      await healthMonitor.checkAnalyticsHealth();

      const history = healthMonitor.getHealthHistory();
      expect(history).toHaveLength(3);
      
      // Verify history entries have required fields
      history.forEach(entry => {
        expect(entry.service).toBeDefined();
        expect(entry.status).toBeDefined();
        expect(entry.responseTime).toBeDefined();
        expect(entry.timestamp).toBeDefined();
      });
    });

    it('should calculate service uptime correctly', async () => {
      // Run multiple checks for a service
      await healthMonitor.checkKVHealth(mockEnv.CACHE);
      await healthMonitor.checkKVHealth(mockEnv.CACHE);
      await healthMonitor.checkKVHealth(mockEnv.CACHE);

      const uptime = healthMonitor.getServiceUptime('cloudflare-kv', 24);
      expect(uptime).toBe(100); // All checks were healthy
    });

    it('should handle mixed health results in uptime calculation', async () => {
      // First check succeeds
      await healthMonitor.checkKVHealth(mockEnv.CACHE);

      // Second check fails
      mockKV.put.mockRejectedValueOnce(new Error('Temporary failure'));
      await healthMonitor.checkKVHealth(mockEnv.CACHE);

      // Third check succeeds
      mockKV.put.mockResolvedValueOnce(undefined);
      await healthMonitor.checkKVHealth(mockEnv.CACHE);

      const uptime = healthMonitor.getServiceUptime('cloudflare-kv', 24);
      expect(uptime).toBeCloseTo(66.67, 1); // 2 out of 3 checks were healthy
    });
  });

  describe('Analytics Integration', () => {
    it('should track health check events in analytics', async () => {
      await healthMonitor.runFullHealthCheck(mockEnv);

      // Verify analytics events were tracked
      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });

    it('should track individual service health events', async () => {
      await healthMonitor.checkKVHealth(mockEnv.CACHE);

      // Should track the health check event plus the health check itself
      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });
  });

  describe('Performance and Reliability', () => {
    it('should handle concurrent health checks', async () => {
      const promises = [
        healthMonitor.checkKVHealth(mockEnv.CACHE),
        healthMonitor.checkR2Health(),
        healthMonitor.checkAnalyticsHealth(),
        healthMonitor.checkDurableObjectsHealth(mockEnv.CHAT_ROOM),
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(4);
      results.forEach(result => {
        expect(result.status).toBeDefined();
        expect(result.responseTime).toBeGreaterThan(0);
      });
    });

    it('should maintain history size limit', async () => {
      // Run more checks than the history limit
      for (let i = 0; i < 150; i++) {
        await healthMonitor.checkKVHealth(mockEnv.CACHE);
      }

      const history = healthMonitor.getHealthHistory();
      expect(history.length).toBeLessThanOrEqual(100); // Max history size
    });

    it('should handle health check timeouts gracefully', async () => {
      // Mock a very slow operation
      mockKV.put.mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 10000))
      );

      const startTime = Date.now();
      const result = await healthMonitor.checkKVHealth(mockEnv.CACHE);
      const endTime = Date.now();

      // Should complete in reasonable time even with slow operation
      expect(endTime - startTime).toBeLessThan(15000);
      expect(result.status).toBeDefined();
    });
  });
});
