import { User, ViewData } from "@/types";
import { RoleManager } from "./role-management";

/**
 * Collaborative Stream Curation System
 *
 * Enables multiple users to suggest, vote on, and collaboratively
 * curate streams for the platform.
 */

export interface StreamSuggestion {
  id: string;
  streamUrl: string;
  title: string;
  description?: string;
  category: string;
  suggestedBy: string;
  suggestedAt: Date;
  votes: StreamVote[];
  status: "pending" | "approved" | "rejected" | "active";
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNotes?: string;
  priority: number;
  tags: string[];
  thumbnailUrl?: string;
  estimatedViewers?: number;
}

export interface StreamVote {
  userId: string;
  vote: "up" | "down";
  timestamp: Date;
  weight: number; // Based on user role
}

export interface CurationQueue {
  id: string;
  name: string;
  description: string;
  suggestions: StreamSuggestion[];
  curators: string[]; // User IDs with curation permissions
  settings: CurationSettings;
  createdAt: Date;
  updatedAt: Date;
}

export interface CurationSettings {
  requireApproval: boolean;
  minVotesToApprove: number;
  minVoteScore: number;
  autoApproveThreshold: number;
  maxSuggestionsPerUser: number;
  votingPeriodHours: number;
  allowDuplicates: boolean;
  restrictedCategories: string[];
}

export interface CurationMetrics {
  totalSuggestions: number;
  approvedSuggestions: number;
  rejectedSuggestions: number;
  pendingSuggestions: number;
  averageVoteScore: number;
  topCurators: { userId: string; suggestionsCount: number }[];
  popularCategories: { category: string; count: number }[];
}

export class StreamCurationManager {
  private static readonly DEFAULT_SETTINGS: CurationSettings = {
    requireApproval: true,
    minVotesToApprove: 3,
    minVoteScore: 2,
    autoApproveThreshold: 10,
    maxSuggestionsPerUser: 5,
    votingPeriodHours: 24,
    allowDuplicates: false,
    restrictedCategories: [],
  };

  /**
   * Create a new stream suggestion
   */
  static createSuggestion(
    streamUrl: string,
    title: string,
    category: string,
    suggestedBy: string,
    options: {
      description?: string;
      tags?: string[];
      thumbnailUrl?: string;
      estimatedViewers?: number;
    } = {}
  ): StreamSuggestion {
    return {
      id: `suggestion_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      streamUrl,
      title,
      description: options.description,
      category,
      suggestedBy,
      suggestedAt: new Date(),
      votes: [],
      status: "pending",
      priority: 0,
      tags: options.tags ?? [],
      thumbnailUrl: options.thumbnailUrl,
      estimatedViewers: options.estimatedViewers,
    };
  }

  /**
   * Add vote to a suggestion
   */
  static addVote(
    suggestion: StreamSuggestion,
    userId: string,
    vote: "up" | "down",
    userRole: string
  ): StreamSuggestion {
    // Remove existing vote from this user
    const filteredVotes = suggestion.votes.filter((v) => v.userId !== userId);

    // Calculate vote weight based on role
    const role = RoleManager.getRole(userRole);
    let weight = 1;

    if (role) {
      if (role.priority >= 900) {
        weight = 5;
      } // Admin
      else if (role.priority >= 800) {
        weight = 3;
      } // Moderator
      else if (role.priority >= 700) {
        weight = 2;
      } // Curator
      else if (role.priority >= 600) {
        weight = 1.5;
      } // Trusted
    }

    // Add new vote
    const newVote: StreamVote = {
      userId,
      vote,
      timestamp: new Date(),
      weight,
    };

    const updatedSuggestion = {
      ...suggestion,
      votes: [...filteredVotes, newVote],
    };

    // Recalculate priority based on votes
    updatedSuggestion.priority = this.calculatePriority(updatedSuggestion);

    return updatedSuggestion;
  }

  /**
   * Calculate suggestion priority based on votes
   */
  private static calculatePriority(suggestion: StreamSuggestion): number {
    const upVotes = suggestion.votes.filter((v) => v.vote === "up");
    const downVotes = suggestion.votes.filter((v) => v.vote === "down");

    const upScore = upVotes.reduce((sum, vote) => sum + vote.weight, 0);
    const downScore = downVotes.reduce((sum, vote) => sum + vote.weight, 0);

    const netScore = upScore - downScore;
    const totalVotes = suggestion.votes.length;

    // Wilson score interval for better ranking
    if (totalVotes === 0) {
      return 0;
    }

    const positive = upVotes.length;
    const total = totalVotes;
    const z = 1.96; // 95% confidence

    const phat = positive / total;
    const score =
      (phat +
        (z * z) / (2 * total) -
        z * Math.sqrt((phat * (1 - phat) + (z * z) / (4 * total)) / total)) /
      (1 + (z * z) / total);

    return Math.round(score * 100 + netScore);
  }

  /**
   * Review a suggestion (approve/reject)
   */
  static reviewSuggestion(
    suggestion: StreamSuggestion,
    reviewerId: string,
    status: "approved" | "rejected",
    notes?: string
  ): StreamSuggestion {
    return {
      ...suggestion,
      status,
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      reviewNotes: notes,
    };
  }

  /**
   * Check if suggestion should be auto-approved
   */
  static shouldAutoApprove(
    suggestion: StreamSuggestion,
    settings: CurationSettings
  ): boolean {
    if (!settings.requireApproval) {
      return true;
    }

    const voteCount = suggestion.votes.length;
    const score = this.getVoteScore(suggestion);

    return (
      voteCount >= settings.minVotesToApprove &&
      score >= settings.autoApproveThreshold
    );
  }

  /**
   * Get vote score for a suggestion
   */
  static getVoteScore(suggestion: StreamSuggestion): number {
    const upVotes = suggestion.votes.filter((v) => v.vote === "up");
    const downVotes = suggestion.votes.filter((v) => v.vote === "down");

    const upScore = upVotes.reduce((sum, vote) => sum + vote.weight, 0);
    const downScore = downVotes.reduce((sum, vote) => sum + vote.weight, 0);

    return upScore - downScore;
  }

  /**
   * Validate stream suggestion
   */
  static validateSuggestion(
    streamUrl: string,
    title: string,
    category: string,
    userId: string,
    existingSuggestions: StreamSuggestion[],
    settings: CurationSettings
  ): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Basic validation
    if (!streamUrl || !title || !category) {
      errors.push("Stream URL, title, and category are required");
    }

    // URL validation
    try {
      new URL(streamUrl);
    } catch {
      errors.push("Invalid stream URL");
    }

    // Check for duplicates
    if (!settings.allowDuplicates) {
      const duplicate = existingSuggestions.find(
        (s) => s.streamUrl === streamUrl && s.status !== "rejected"
      );
      if (duplicate) {
        errors.push("Stream already suggested");
      }
    }

    // Check user suggestion limit
    const userSuggestions = existingSuggestions.filter(
      (s) => s.suggestedBy === userId && s.status === "pending"
    );
    if (userSuggestions.length >= settings.maxSuggestionsPerUser) {
      errors.push(
        `Maximum ${settings.maxSuggestionsPerUser} pending suggestions allowed`
      );
    }

    // Check restricted categories
    if (settings.restrictedCategories.includes(category)) {
      errors.push("Category is restricted");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Create curation queue
   */
  static createCurationQueue(
    name: string,
    description: string,
    curators: string[],
    settings: Partial<CurationSettings> = {}
  ): CurationQueue {
    return {
      id: `queue_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      name,
      description,
      suggestions: [],
      curators,
      settings: { ...this.DEFAULT_SETTINGS, ...settings },
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Get suggestions sorted by priority
   */
  static getSortedSuggestions(
    suggestions: StreamSuggestion[],
    filter: "all" | "pending" | "approved" | "rejected" = "all"
  ): StreamSuggestion[] {
    let filtered = suggestions;

    if (filter !== "all") {
      filtered = suggestions.filter((s) => s.status === filter);
    }

    return filtered.sort((a, b) => {
      // Sort by priority (descending), then by date (newest first)
      if (a.priority !== b.priority) {
        return b.priority - a.priority;
      }
      return b.suggestedAt.getTime() - a.suggestedAt.getTime();
    });
  }

  /**
   * Convert approved suggestion to ViewData
   */
  static suggestionToViewData(suggestion: StreamSuggestion): ViewData {
    return {
      kind: "primary",
      title: suggestion.title,
      url: suggestion.streamUrl,
      fill: true,
      autoplay: true,
      controls: true,
      muted: false,
    };
  }

  /**
   * Get curation metrics
   */
  static getCurationMetrics(suggestions: StreamSuggestion[]): CurationMetrics {
    const totalSuggestions = suggestions.length;
    const approvedSuggestions = suggestions.filter(
      (s) => s.status === "approved"
    ).length;
    const rejectedSuggestions = suggestions.filter(
      (s) => s.status === "rejected"
    ).length;
    const pendingSuggestions = suggestions.filter(
      (s) => s.status === "pending"
    ).length;

    // Calculate average vote score
    const totalScore = suggestions.reduce(
      (sum, s) => sum + this.getVoteScore(s),
      0
    );
    const averageVoteScore =
      totalSuggestions > 0 ? totalScore / totalSuggestions : 0;

    // Top curators
    const curatorCounts = new Map<string, number>();
    suggestions.forEach((s) => {
      curatorCounts.set(
        s.suggestedBy,
        (curatorCounts.get(s.suggestedBy) ?? 0) + 1
      );
    });
    const topCurators = Array.from(curatorCounts.entries())
      .map(([userId, suggestionsCount]) => ({ userId, suggestionsCount }))
      .sort((a, b) => b.suggestionsCount - a.suggestionsCount)
      .slice(0, 10);

    // Popular categories
    const categoryCounts = new Map<string, number>();
    suggestions.forEach((s) => {
      categoryCounts.set(s.category, (categoryCounts.get(s.category) ?? 0) + 1);
    });
    const popularCategories = Array.from(categoryCounts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalSuggestions,
      approvedSuggestions,
      rejectedSuggestions,
      pendingSuggestions,
      averageVoteScore,
      topCurators,
      popularCategories,
    };
  }

  /**
   * Check if user can vote on suggestion
   */
  static canUserVote(
    user: User,
    suggestion: StreamSuggestion,
    settings: CurationSettings
  ): boolean {
    // Can't vote on own suggestions
    if (suggestion.suggestedBy === user.id) {
      return false;
    }

    // Can't vote on non-pending suggestions
    if (suggestion.status !== "pending") {
      return false;
    }

    // Check if voting period has expired
    const votingDeadline = new Date(suggestion.suggestedAt);
    votingDeadline.setHours(
      votingDeadline.getHours() + settings.votingPeriodHours
    );

    if (new Date() > votingDeadline) {
      return false;
    }

    // Check if user has voting permission
    return RoleManager.hasPermission(user, "stream.vote");
  }

  /**
   * Get user's vote on a suggestion
   */
  static getUserVote(
    suggestion: StreamSuggestion,
    userId: string
  ): StreamVote | null {
    return suggestion.votes.find((vote) => vote.userId === userId) ?? null;
  }
}
