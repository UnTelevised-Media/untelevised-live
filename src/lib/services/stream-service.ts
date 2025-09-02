import { db, streams, streamSubmissions, type Stream, type NewStream, type StreamSubmission, type NewStreamSubmission } from '@/lib/db'
import { eq, and, desc, asc } from 'drizzle-orm'

export class StreamService {
  /**
   * Submit a new stream for approval
   */
  static async submitStream(
    userId: string,
    streamData: {
      title: string
      description?: string
      url: string
      type?: 'hls' | 'dash' | 'rtmp' | 'youtube' | 'twitch'
    }
  ): Promise<StreamSubmission> {
    try {
      // Detect stream type if not provided
      const streamType = streamData.type || this.detectStreamType(streamData.url)
      
      // Extract platform information
      const platformInfo = this.extractPlatformInfo(streamData.url)

      // Create stream submission
      const newSubmission: NewStreamSubmission = {
        userId,
        originalUrl: streamData.url,
        title: streamData.title,
        description: streamData.description,
        status: 'pending',
      }

      const submission = await db
        .insert(streamSubmissions)
        .values(newSubmission)
        .returning()

      return submission[0]
    } catch (error) {
      console.error('Error submitting stream:', error)
      throw new Error('Failed to submit stream')
    }
  }

  /**
   * Approve a stream submission
   */
  static async approveStreamSubmission(
    submissionId: string,
    approvedById: string
  ): Promise<Stream> {
    try {
      // Get the submission
      const submission = await db
        .select()
        .from(streamSubmissions)
        .where(eq(streamSubmissions.id, submissionId))
        .limit(1)

      if (submission.length === 0) {
        throw new Error('Stream submission not found')
      }

      const sub = submission[0]

      // Create the stream
      const streamType = this.detectStreamType(sub.originalUrl)
      const platformInfo = this.extractPlatformInfo(sub.originalUrl)

      const newStream: NewStream = {
        title: sub.title,
        description: sub.description,
        url: sub.originalUrl,
        type: streamType,
        platform: platformInfo.platform,
        platformId: platformInfo.platformId,
        status: 'approved',
        submittedById: sub.userId,
        approvedById,
        metadata: {},
      }

      const stream = await db
        .insert(streams)
        .values(newStream)
        .returning()

      // Update submission status
      await db
        .update(streamSubmissions)
        .set({
          status: 'approved',
          streamId: stream[0].id,
          reviewedById: approvedById,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(streamSubmissions.id, submissionId))

      return stream[0]
    } catch (error) {
      console.error('Error approving stream submission:', error)
      throw new Error('Failed to approve stream submission')
    }
  }

  /**
   * Reject a stream submission
   */
  static async rejectStreamSubmission(
    submissionId: string,
    reviewedById: string,
    rejectionReason: string
  ): Promise<void> {
    try {
      await db
        .update(streamSubmissions)
        .set({
          status: 'rejected',
          rejectionReason,
          reviewedById,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(streamSubmissions.id, submissionId))
    } catch (error) {
      console.error('Error rejecting stream submission:', error)
      throw new Error('Failed to reject stream submission')
    }
  }

  /**
   * Get pending stream submissions
   */
  static async getPendingSubmissions(): Promise<StreamSubmission[]> {
    try {
      return await db
        .select()
        .from(streamSubmissions)
        .where(eq(streamSubmissions.status, 'pending'))
        .orderBy(desc(streamSubmissions.createdAt))
    } catch (error) {
      console.error('Error getting pending submissions:', error)
      return []
    }
  }

  /**
   * Get user's stream submissions
   */
  static async getUserSubmissions(userId: string): Promise<StreamSubmission[]> {
    try {
      return await db
        .select()
        .from(streamSubmissions)
        .where(eq(streamSubmissions.userId, userId))
        .orderBy(desc(streamSubmissions.createdAt))
    } catch (error) {
      console.error('Error getting user submissions:', error)
      return []
    }
  }

  /**
   * Add stream to stream wall
   */
  static async addToStreamWall(streamId: string, position?: number): Promise<Stream> {
    try {
      const stream = await db
        .update(streams)
        .set({
          isOnStreamWall: true,
          streamWallPosition: position,
          updatedAt: new Date(),
        })
        .where(eq(streams.id, streamId))
        .returning()

      if (stream.length === 0) {
        throw new Error('Stream not found')
      }

      return stream[0]
    } catch (error) {
      console.error('Error adding stream to wall:', error)
      throw new Error('Failed to add stream to wall')
    }
  }

  /**
   * Remove stream from stream wall
   */
  static async removeFromStreamWall(streamId: string): Promise<Stream> {
    try {
      const stream = await db
        .update(streams)
        .set({
          isOnStreamWall: false,
          streamWallPosition: null,
          updatedAt: new Date(),
        })
        .where(eq(streams.id, streamId))
        .returning()

      if (stream.length === 0) {
        throw new Error('Stream not found')
      }

      return stream[0]
    } catch (error) {
      console.error('Error removing stream from wall:', error)
      throw new Error('Failed to remove stream from wall')
    }
  }

  /**
   * Get streams on stream wall
   */
  static async getStreamWallStreams(): Promise<Stream[]> {
    try {
      return await db
        .select()
        .from(streams)
        .where(
          and(
            eq(streams.isOnStreamWall, true),
            eq(streams.isActive, true)
          )
        )
        .orderBy(asc(streams.streamWallPosition))
    } catch (error) {
      console.error('Error getting stream wall streams:', error)
      return []
    }
  }

  /**
   * Get all approved streams
   */
  static async getApprovedStreams(): Promise<Stream[]> {
    try {
      return await db
        .select()
        .from(streams)
        .where(
          and(
            eq(streams.status, 'approved'),
            eq(streams.isActive, true)
          )
        )
        .orderBy(desc(streams.createdAt))
    } catch (error) {
      console.error('Error getting approved streams:', error)
      return []
    }
  }

  /**
   * Update stream status
   */
  static async updateStreamStatus(
    streamId: string,
    status: 'pending' | 'approved' | 'rejected' | 'live' | 'offline' | 'archived'
  ): Promise<Stream> {
    try {
      const stream = await db
        .update(streams)
        .set({
          status,
          updatedAt: new Date(),
        })
        .where(eq(streams.id, streamId))
        .returning()

      if (stream.length === 0) {
        throw new Error('Stream not found')
      }

      return stream[0]
    } catch (error) {
      console.error('Error updating stream status:', error)
      throw new Error('Failed to update stream status')
    }
  }

  /**
   * Detect stream type from URL
   */
  private static detectStreamType(url: string): 'hls' | 'dash' | 'rtmp' | 'youtube' | 'twitch' {
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      return 'youtube'
    }
    if (url.includes('twitch.tv')) {
      return 'twitch'
    }
    if (url.includes('.m3u8')) {
      return 'hls'
    }
    if (url.includes('.mpd')) {
      return 'dash'
    }
    if (url.startsWith('rtmp://')) {
      return 'rtmp'
    }
    return 'hls' // Default fallback
  }

  /**
   * Extract platform information from URL
   */
  private static extractPlatformInfo(url: string): { platform?: string; platformId?: string } {
    // YouTube
    const youtubeMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/)
    if (youtubeMatch) {
      return { platform: 'youtube', platformId: youtubeMatch[1] }
    }

    // Twitch
    const twitchMatch = url.match(/twitch\.tv\/([a-zA-Z0-9_]+)/)
    if (twitchMatch) {
      return { platform: 'twitch', platformId: twitchMatch[1] }
    }

    return {}
  }
}
