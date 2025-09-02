import { Stream, StreamType, StreamStatus } from "@/types";

// Extended types for service layer
export interface StreamSubmission {
  id: string;
  title: string;
  description?: string;
  url: string;
  originalUrl: string;
  status: "pending" | "approved" | "rejected";
  submittedAt: Date;
  submittedBy: string;
  platform?: string;
  type?: StreamType;
}

export interface AdminStream extends Stream {
  description?: string;
  isActive: boolean;
  isOnStreamWall: boolean;
  platform?: string;
}

// Mock data for development
const mockSubmissions: StreamSubmission[] = [
  {
    id: "sub_1",
    title: "Breaking News Live",
    description: "Live coverage of breaking news events",
    url: "https://example.com/stream1",
    originalUrl: "https://example.com/stream1",
    status: "pending",
    submittedAt: new Date("2024-01-15T10:00:00Z"),
    submittedBy: "user_123",
    platform: "youtube",
    type: "youtube",
  },
  {
    id: "sub_2",
    title: "Gaming Tournament",
    description: "Live esports tournament coverage",
    url: "https://twitch.tv/tournament",
    originalUrl: "https://twitch.tv/tournament",
    status: "pending",
    submittedAt: new Date("2024-01-15T11:30:00Z"),
    submittedBy: "user_456",
    platform: "twitch",
    type: "twitch",
  },
];

const mockApprovedStreams: AdminStream[] = [
  {
    id: "stream_1",
    title: "News Channel 24/7",
    description: "Continuous news coverage",
    url: "https://example.com/news-stream",
    type: "hls",
    status: "live",
    isActive: true,
    isOnStreamWall: false,
    platform: "custom",
    viewerCount: 1250,
    startedAt: new Date("2024-01-15T08:00:00Z"),
  },
  {
    id: "stream_2",
    title: "Tech Conference Live",
    description: "Live technology conference",
    url: "https://youtube.com/watch?v=tech123",
    type: "youtube",
    status: "live",
    isActive: true,
    isOnStreamWall: true,
    platform: "youtube",
    viewerCount: 850,
    startedAt: new Date("2024-01-15T09:00:00Z"),
  },
];

const mockStreamWallStreams: AdminStream[] = [
  {
    id: "stream_2",
    title: "Tech Conference Live",
    description: "Live technology conference",
    url: "https://youtube.com/watch?v=tech123",
    type: "youtube",
    status: "live",
    isActive: true,
    isOnStreamWall: true,
    platform: "youtube",
    viewerCount: 850,
    startedAt: new Date("2024-01-15T09:00:00Z"),
  },
];

export class StreamService {
  static async getPendingSubmissions(): Promise<StreamSubmission[]> {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    return mockSubmissions.filter((sub) => sub.status === "pending");
  }

  static async getApprovedStreams(): Promise<AdminStream[]> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return mockApprovedStreams;
  }

  static async getStreamWallStreams(): Promise<AdminStream[]> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return mockStreamWallStreams;
  }

  static async approveSubmission(
    submissionId: string
  ): Promise<{ success: boolean; stream?: AdminStream }> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const submission = mockSubmissions.find((sub) => sub.id === submissionId);
    if (!submission) {
      return { success: false };
    }

    // Update submission status
    submission.status = "approved";

    // Create new approved stream
    const newStream: AdminStream = {
      id: `stream_${Date.now()}`,
      title: submission.title,
      description: submission.description,
      url: submission.url,
      type: submission.type ?? "custom",
      status: "offline",
      isActive: false,
      isOnStreamWall: false,
      platform: submission.platform,
      startedAt: new Date(),
    };

    mockApprovedStreams.push(newStream);
    return { success: true, stream: newStream };
  }

  static async rejectSubmission(
    submissionId: string,
    reason?: string
  ): Promise<{ success: boolean }> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const submission = mockSubmissions.find((sub) => sub.id === submissionId);
    if (!submission) {
      return { success: false };
    }

    submission.status = "rejected";
    return { success: true };
  }

  static async addToStreamWall(
    streamId: string
  ): Promise<{ success: boolean }> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const stream = mockApprovedStreams.find((s) => s.id === streamId);
    if (!stream) {
      return { success: false };
    }

    stream.isOnStreamWall = true;

    // Add to stream wall if not already there
    if (!mockStreamWallStreams.find((s) => s.id === streamId)) {
      mockStreamWallStreams.push(stream);
    }

    return { success: true };
  }

  static async removeFromStreamWall(
    streamId: string
  ): Promise<{ success: boolean }> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const stream = mockApprovedStreams.find((s) => s.id === streamId);
    if (stream) {
      stream.isOnStreamWall = false;
    }

    // Remove from stream wall
    const index = mockStreamWallStreams.findIndex((s) => s.id === streamId);
    if (index > -1) {
      mockStreamWallStreams.splice(index, 1);
    }

    return { success: true };
  }

  static async submitStream(
    submission: Omit<StreamSubmission, "id" | "submittedAt" | "status">
  ): Promise<{ success: boolean; submissionId?: string }> {
    await new Promise((resolve) => setTimeout(resolve, 500));

    const newSubmission: StreamSubmission = {
      ...submission,
      id: `sub_${Date.now()}`,
      status: "pending",
      submittedAt: new Date(),
    };

    mockSubmissions.push(newSubmission);
    return { success: true, submissionId: newSubmission.id };
  }
}
