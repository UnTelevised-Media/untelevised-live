"use client";

import { useState } from "react";
import { User, UnTelevisedUserInfo } from "@/types";
import {
  StreamSuggestion,
  StreamCurationManager,
} from "@/lib/collaboration/stream-curation";
import {
  RoleManager,
  formatRoleBadge,
} from "@/lib/collaboration/role-management";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Users,
  Plus,
  ThumbsUp,
  ThumbsDown,
  Clock,
  CheckCircle,
  XCircle,
  Star,
  TrendingUp,
  Crown,
  Shield,
  Eye,
} from "lucide-react";

interface CollaborativeDashboardProps {
  currentUser: UnTelevisedUserInfo;
  suggestions: StreamSuggestion[];
  users: User[];
  onSuggestStream: (
    suggestion: Omit<
      StreamSuggestion,
      "id" | "suggestedAt" | "votes" | "status" | "priority"
    >
  ) => void;
  onVote: (suggestionId: string, vote: "up" | "down") => void;
  onReviewSuggestion: (
    suggestionId: string,
    status: "approved" | "rejected",
    notes?: string
  ) => void;
  onAssignRole: (userId: string, roleId: string) => void;
}

const CollaborativeDashboard = ({
  currentUser,
  suggestions,
  users,
  onSuggestStream,
  onVote,
  onReviewSuggestion,
  onAssignRole,
}: CollaborativeDashboardProps) => {
  const [newSuggestion, setNewSuggestion] = useState({
    streamUrl: "",
    title: "",
    description: "",
    category: "",
    tags: "",
  });
  const [showSuggestDialog, setShowSuggestDialog] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("pending");

  // Convert UnTelevisedUserInfo to User format for RoleManager
  const userForRoleCheck = {
    id: currentUser.userId,
    role: currentUser.role,
  } as User;

  const canSuggestStreams = RoleManager.hasPermission(
    userForRoleCheck,
    "stream.suggest"
  );
  const canVote = RoleManager.hasPermission(userForRoleCheck, "stream.vote");
  const canReview = RoleManager.hasPermission(
    userForRoleCheck,
    "stream.manage"
  );
  const canAssignRoles = RoleManager.hasPermission(
    userForRoleCheck,
    "user.role.assign"
  );

  const filteredSuggestions = StreamCurationManager.getSortedSuggestions(
    suggestions,
    selectedFilter
  );
  const metrics = StreamCurationManager.getCurationMetrics(suggestions);

  const handleSuggestStream = () => {
    if (
      !newSuggestion.streamUrl ||
      !newSuggestion.title ||
      !newSuggestion.category
    ) {
      return;
    }

    const suggestion = StreamCurationManager.createSuggestion(
      newSuggestion.streamUrl,
      newSuggestion.title,
      newSuggestion.category,
      currentUser.userId,
      {
        description: newSuggestion.description,
        tags: newSuggestion.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      }
    );

    onSuggestStream(suggestion);
    setNewSuggestion({
      streamUrl: "",
      title: "",
      description: "",
      category: "",
      tags: "",
    });
    setShowSuggestDialog(false);
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) {
      return `${minutes}m ago`;
    }
    if (hours < 24) {
      return `${hours}h ago`;
    }
    return `${days}d ago`;
  };

  const getStatusIcon = (status: StreamSuggestion["status"]) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case "approved":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "rejected":
        return <XCircle className="w-4 h-4 text-red-500" />;
      case "active":
        return <Star className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black">Collaborative Dashboard</h2>
          <p className="text-muted-foreground">
            Manage streams and collaborate with the community
          </p>
        </div>

        {canSuggestStreams && (
          <Dialog open={showSuggestDialog} onOpenChange={setShowSuggestDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Suggest Stream
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Suggest a Stream</DialogTitle>
                <DialogDescription>
                  Propose a new stream for the community to vote on
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Stream URL *</label>
                  <Input
                    placeholder="https://example.com/stream.m3u8"
                    value={newSuggestion.streamUrl}
                    onChange={(e) =>
                      setNewSuggestion((prev) => ({
                        ...prev,
                        streamUrl: e.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Title *</label>
                  <Input
                    placeholder="Stream title"
                    value={newSuggestion.title}
                    onChange={(e) =>
                      setNewSuggestion((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Category *</label>
                  <Select
                    value={newSuggestion.category}
                    onValueChange={(value: string) =>
                      setNewSuggestion((prev) => ({ ...prev, category: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gaming">Gaming</SelectItem>
                      <SelectItem value="music">Music</SelectItem>
                      <SelectItem value="talk">Talk Show</SelectItem>
                      <SelectItem value="news">News</SelectItem>
                      <SelectItem value="sports">Sports</SelectItem>
                      <SelectItem value="education">Education</SelectItem>
                      <SelectItem value="entertainment">
                        Entertainment
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Description</label>
                  <Textarea
                    placeholder="Brief description of the stream"
                    value={newSuggestion.description}
                    onChange={(e) =>
                      setNewSuggestion((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Tags</label>
                  <Input
                    placeholder="tag1, tag2, tag3"
                    value={newSuggestion.tags}
                    onChange={(e) =>
                      setNewSuggestion((prev) => ({
                        ...prev,
                        tags: e.target.value,
                      }))
                    }
                  />
                </div>
                <Button onClick={handleSuggestStream} className="w-full">
                  Submit Suggestion
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-black">
                  {metrics.pendingSuggestions}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Approved</p>
                <p className="text-2xl font-black">
                  {metrics.approvedSuggestions}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Avg Score</p>
                <p className="text-2xl font-black">
                  {metrics.averageVoteScore.toFixed(1)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-2xl font-black">{metrics.totalSuggestions}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="suggestions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="suggestions">Stream Suggestions</TabsTrigger>
          <TabsTrigger value="users">User Management</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="suggestions" className="space-y-4">
          {/* Filter */}
          <div className="flex items-center gap-2">
            <Select
              value={selectedFilter}
              onValueChange={(
                value: "all" | "pending" | "approved" | "rejected"
              ) => setSelectedFilter(value)}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Suggestions</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Suggestions List */}
          <div className="h-[600px] overflow-y-auto">
            <div className="space-y-4">
              {filteredSuggestions.map((suggestion) => {
                const userVote = StreamCurationManager.getUserVote(
                  suggestion,
                  currentUser.userId
                );
                const voteScore =
                  StreamCurationManager.getVoteScore(suggestion);
                const canUserVote = StreamCurationManager.canUserVote(
                  userForRoleCheck,
                  suggestion,
                  {
                    votingPeriodHours: 24,
                    maxSuggestionsPerUser: 5,
                    allowDuplicates: false,
                    requireApproval: true,
                    minVotesToApprove: 3,
                    minVoteScore: 2,
                    autoApproveThreshold: 10,
                    restrictedCategories: [],
                  }
                );

                return (
                  <Card key={suggestion.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            {getStatusIcon(suggestion.status)}
                            <h3 className="font-semibold">
                              {suggestion.title}
                            </h3>
                            <Badge variant="outline">
                              {suggestion.category}
                            </Badge>
                            {suggestion.priority > 0 && (
                              <Badge variant="secondary">
                                Score: {voteScore}
                              </Badge>
                            )}
                          </div>

                          {suggestion.description && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {suggestion.description}
                            </p>
                          )}

                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span>
                              by{" "}
                              {users.find(
                                (u) => u.id === suggestion.suggestedBy
                              )?.username ?? "Unknown"}
                            </span>
                            <span>{formatTimeAgo(suggestion.suggestedAt)}</span>
                            <span>{suggestion.votes.length} votes</span>
                          </div>

                          {suggestion.tags.length > 0 && (
                            <div className="flex gap-1 mt-2">
                              {suggestion.tags.map((tag) => (
                                <Badge
                                  key={tag}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {canVote && canUserVote && (
                            <>
                              <Button
                                variant={
                                  userVote?.vote === "up"
                                    ? "default"
                                    : "outline"
                                }
                                size="sm"
                                onClick={() => onVote(suggestion.id, "up")}
                              >
                                <ThumbsUp className="w-4 h-4" />
                              </Button>
                              <Button
                                variant={
                                  userVote?.vote === "down"
                                    ? "default"
                                    : "outline"
                                }
                                size="sm"
                                onClick={() => onVote(suggestion.id, "down")}
                              >
                                <ThumbsDown className="w-4 h-4" />
                              </Button>
                            </>
                          )}

                          {canReview && suggestion.status === "pending" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  onReviewSuggestion(suggestion.id, "approved")
                                }
                              >
                                Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  onReviewSuggestion(suggestion.id, "rejected")
                                }
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {filteredSuggestions.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Eye className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No suggestions found</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          {canAssignRoles && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  User Management
                </CardTitle>
                <CardDescription>
                  Manage user roles and permissions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[500px] overflow-y-auto">
                  <div className="space-y-3">
                    {users.map((user) => {
                      const roleBadge = formatRoleBadge(user.role);

                      return (
                        <div
                          key={user.id}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <div>
                              <p className="font-medium">
                                {user.displayName ?? user.username}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                @{user.username}
                              </p>
                            </div>
                            <Badge variant={roleBadge.variant}>
                              {user.role === "owner" && (
                                <Crown className="w-3 h-3 mr-1" />
                              )}
                              {user.role === "admin" && (
                                <Shield className="w-3 h-3 mr-1" />
                              )}
                              {roleBadge.text}
                            </Badge>
                          </div>

                          {user.id !== currentUser.userId && (
                            <Select
                              value={user.role}
                              onValueChange={(roleId: string) =>
                                onAssignRole(user.id, roleId)
                              }
                            >
                              <SelectTrigger className="w-48">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {RoleManager.getRoleHierarchy().map((role) => (
                                  <SelectItem key={role.id} value={role.id}>
                                    {role.displayName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Curators</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {metrics.topCurators.slice(0, 5).map((curator, index) => {
                    const user = users.find((u) => u.id === curator.userId);
                    return (
                      <div
                        key={curator.userId}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            #{index + 1}
                          </span>
                          <span>{user?.username ?? "Unknown"}</span>
                        </div>
                        <Badge variant="outline">
                          {curator.suggestionsCount} suggestions
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Popular Categories</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {metrics.popularCategories
                    .slice(0, 5)
                    .map((category, index) => (
                      <div
                        key={category.category}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            #{index + 1}
                          </span>
                          <span className="capitalize">
                            {category.category}
                          </span>
                        </div>
                        <Badge variant="outline">
                          {category.count} streams
                        </Badge>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CollaborativeDashboard;
