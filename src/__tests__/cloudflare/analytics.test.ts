/**
 * Cloudflare Analytics Engine Integration Tests
 * 
 * Tests for Analytics Engine data collection, event tracking,
 * and performance monitoring functionality.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { CloudflareAnalytics } from '@/lib/analytics/cloudflare-analytics';

// Mock Analytics Engine Dataset
const mockAnalyticsDataset = {
  writeDataPoint: jest.fn(),
};

describe('Cloudflare Analytics Engine Integration', () => {
  let analytics: CloudflareAnalytics;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    
    analytics = new CloudflareAnalytics(mockAnalyticsDataset as any);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.resetAllMocks();
  });

  describe('Stream Analytics Tracking', () => {
    it('should track stream start events', async () => {
      const streamData = {
        streamId: 'stream_123',
        event: 'stream_start' as const,
        userId: 'user_456',
        quality: '1080p',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackStream(streamData);

      // Fast-forward to trigger batch flush
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledWith({
        blobs: ['stream.stream_start', 'user_456', '', 'stream_123', ''],
        doubles: [expect.any(Number)],
        indexes: ['stream.stream_start'],
      });
    });

    it('should track stream quality changes', async () => {
      const streamData = {
        streamId: 'stream_123',
        event: 'quality_change' as const,
        userId: 'user_456',
        quality: '720p',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackStream(streamData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledWith({
        blobs: ['stream.quality_change', 'user_456', '', 'stream_123', ''],
        doubles: [expect.any(Number)],
        indexes: ['stream.quality_change'],
      });
    });

    it('should track stream errors with error messages', async () => {
      const streamData = {
        streamId: 'stream_123',
        event: 'stream_error' as const,
        userId: 'user_456',
        errorMessage: 'Network timeout',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackStream(streamData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });
  });

  describe('Chat Analytics Tracking', () => {
    it('should track chat messages', async () => {
      const chatData = {
        roomId: 'general',
        event: 'message_sent' as const,
        userId: 'user_789',
        messageLength: 25,
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackChat(chatData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledWith({
        blobs: ['chat.message_sent', 'user_789', '', '', 'general'],
        doubles: [expect.any(Number)],
        indexes: ['chat.message_sent'],
      });
    });

    it('should track user join/leave events', async () => {
      const joinData = {
        roomId: 'general',
        event: 'user_joined' as const,
        userId: 'user_new',
      };

      const leaveData = {
        roomId: 'general',
        event: 'user_left' as const,
        userId: 'user_old',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackChat(joinData);
      await analytics.trackChat(leaveData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledTimes(1);
    });

    it('should track admin command executions', async () => {
      const commandData = {
        roomId: 'general',
        event: 'command_executed' as const,
        userId: 'admin_user',
        commandType: 'ban',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackChat(commandData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });
  });

  describe('User Analytics Tracking', () => {
    it('should track user login events', async () => {
      const userData = {
        userId: 'user_123',
        event: 'login' as const,
        userType: 'registered' as const,
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackUser(userData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledWith({
        blobs: ['user.login', 'user_123', '', '', ''],
        doubles: [expect.any(Number)],
        indexes: ['user.login'],
      });
    });

    it('should track guest account creation', async () => {
      const userData = {
        userId: 'guest_456',
        event: 'guest_created' as const,
        userType: 'guest' as const,
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackUser(userData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });

    it('should track page views with referrer', async () => {
      const userData = {
        userId: 'user_789',
        event: 'page_view' as const,
        page: '/dashboard',
        referrer: 'https://google.com',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackUser(userData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });
  });

  describe('Performance Analytics Tracking', () => {
    it('should track API request performance', async () => {
      const performanceData = {
        event: 'api_request' as const,
        endpoint: '/api/streams',
        method: 'GET',
        statusCode: 200,
        duration: 150,
        userAgent: 'Mozilla/5.0...',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackPerformance(performanceData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledWith({
        blobs: ['performance.api_request', '', '', '', ''],
        doubles: [expect.any(Number)],
        indexes: ['performance.api_request'],
      });
    });

    it('should track error events', async () => {
      const errorData = {
        event: 'error' as const,
        endpoint: '/api/upload',
        method: 'POST',
        statusCode: 500,
        duration: 5000,
        errorType: 'TimeoutError',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackPerformance(errorData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });

    it('should track WebSocket connections', async () => {
      const wsData = {
        event: 'websocket_connection' as const,
        duration: 0,
        userAgent: 'Mozilla/5.0...',
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackPerformance(wsData);
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalled();
    });
  });

  describe('Custom Event Tracking', () => {
    it('should track custom events with metadata', async () => {
      const customEvent = 'feature.usage';
      const metadata = {
        feature: 'video_quality_selector',
        value: 1,
        enabled: true,
      };

      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackCustom(customEvent, metadata, 'user_123', 'session_456');
      jest.advanceTimersByTime(5000);

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledWith({
        blobs: ['feature.usage', 'user_123', 'session_456', '', ''],
        doubles: [expect.any(Number)],
        indexes: ['feature.usage'],
      });
    });
  });

  describe('Batch Processing', () => {
    it('should batch events and flush when batch size is reached', async () => {
      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      // Send 25 events (batch size)
      for (let i = 0; i < 25; i++) {
        await analytics.trackCustom(`test.event.${i}`, { index: i });
      }

      // Should flush immediately when batch size is reached
      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledTimes(1);
    });

    it('should flush events after timeout', async () => {
      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      // Send a few events
      await analytics.trackCustom('test.event.1');
      await analytics.trackCustom('test.event.2');
      await analytics.trackCustom('test.event.3');

      // Should not flush immediately
      expect(mockAnalyticsDataset.writeDataPoint).not.toHaveBeenCalled();

      // Fast-forward past batch timeout
      jest.advanceTimersByTime(5000);

      // Should flush after timeout
      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledTimes(1);
    });

    it('should handle flush failures gracefully', async () => {
      const error = new Error('Analytics service unavailable');
      mockAnalyticsDataset.writeDataPoint.mockRejectedValue(error);

      // Mock console.error to verify error logging
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await analytics.trackCustom('test.event');
      jest.advanceTimersByTime(5000);

      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to send analytics events:',
        error
      );

      consoleSpy.mockRestore();
    });

    it('should manually flush events', async () => {
      mockAnalyticsDataset.writeDataPoint.mockResolvedValue(undefined);

      await analytics.trackCustom('test.event.1');
      await analytics.trackCustom('test.event.2');

      // Manual flush
      await analytics.flush();

      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledTimes(1);
    });
  });

  describe('Analytics Summary', () => {
    it('should return analytics summary structure', async () => {
      const summary = await analytics.getAnalyticsSummary('24h');

      expect(summary).toEqual({
        streams: { total: 0, active: 0, errors: 0 },
        chat: { messages: 0, activeUsers: 0, rooms: 0 },
        users: { total: 0, guests: 0, registered: 0 },
        performance: { avgResponseTime: 0, errorRate: 0 },
      });
    });

    it('should handle different time ranges', async () => {
      const timeRanges = ['1h', '24h', '7d', '30d'] as const;

      for (const range of timeRanges) {
        const summary = await analytics.getAnalyticsSummary(range);
        expect(summary).toBeDefined();
        expect(summary.streams).toBeDefined();
        expect(summary.chat).toBeDefined();
        expect(summary.users).toBeDefined();
        expect(summary.performance).toBeDefined();
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle analytics service initialization errors', () => {
      expect(() => {
        new CloudflareAnalytics(null as any);
      }).not.toThrow();
    });

    it('should continue operation after individual event failures', async () => {
      mockAnalyticsDataset.writeDataPoint
        .mockRejectedValueOnce(new Error('First failure'))
        .mockResolvedValueOnce(undefined);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      // First event should fail
      await analytics.trackCustom('test.event.1');
      jest.advanceTimersByTime(5000);

      // Second event should succeed
      await analytics.trackCustom('test.event.2');
      jest.advanceTimersByTime(5000);

      expect(consoleSpy).toHaveBeenCalledTimes(1);
      expect(mockAnalyticsDataset.writeDataPoint).toHaveBeenCalledTimes(2);

      consoleSpy.mockRestore();
    });
  });
});
