"use client";

import { useState } from "react";
import useUnTelevised from "@/hooks/useUnTelevised";
import { ViewData, GuestUser, ChatMessage, User } from "@/types";
import { createDefaultViewData } from "@/lib/view-data";
import GuestModeDialog from "@/components/auth/GuestModeDialog";
import CommandInput from "@/components/admin/CommandInput";
import { AdminCommandResult } from "@/lib/admin/command-interface";
import EnhancedChat from "@/components/chat/EnhancedChat";
import CollaborativeDashboard from "@/components/collaboration/CollaborativeDashboard";
import { StreamSuggestion } from "@/lib/collaboration/stream-curation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Monitor,
  Grid3X3,
  WifiOff,
  ExternalLink,
  Megaphone,
  Users,
  MessageCircle,
  Eye,
  EyeOff,
} from "lucide-react";

/**
 * Demo component to test the new useUnTelevised hook and ViewData system
 * This showcases the Anchor-inspired patterns working with UnTelevised's architecture
 */
const UnTelevisedDemo = () => {
  const {
    userInfo,
    announcement,
    view,
    timeline,
    isConnected,
    isLoading,
    error,
    actions,
  } = useUnTelevised({
    roomId: "demo",
    autoConnect: true,
  });

  const [announcementInput, setAnnouncementInput] = useState("");
  const [showTimeline, setShowTimeline] = useState(true);
  const [showGuestDialog, setShowGuestDialog] = useState(false);
  const [currentGuest, setCurrentGuest] = useState<GuestUser | null>(null);
  const [activeTab, setActiveTab] = useState("overview");

  // Mock data for enhanced features
  const [mockMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      content: "Welcome to **UnTelevised Live**! Check out the new features.",
      userId: "admin",
      username: "admin",
      timestamp: new Date(Date.now() - 300000),
      type: "message",
      user: {
        id: "admin",
        username: "admin",
        displayName: "Administrator",
        role: "admin",
        permissions: ["admin.access"],
        status: "online",
        preferences: {
          theme: "dark",
          chatNotifications: true,
          streamNotifications: true,
          autoplay: true,
          defaultVolume: 0.8,
          preferredQuality: "auto",
        },
        createdAt: new Date(),
        lastActiveAt: new Date(),
      },
    },
    {
      id: "2",
      content: "The new @everyone mention system works great! 🎉",
      userId: "user1",
      username: "curator1",
      timestamp: new Date(Date.now() - 120000),
      type: "message",
      mentions: ["everyone"],
      reactions: [{ emoji: "🎉", users: ["admin", "user2"], count: 2 }],
      user: {
        id: "user1",
        username: "curator1",
        displayName: "Stream Curator",
        role: "curator",
        permissions: ["stream.suggest"],
        status: "online",
        preferences: {
          theme: "dark",
          chatNotifications: true,
          streamNotifications: true,
          autoplay: true,
          defaultVolume: 0.8,
          preferredQuality: "auto",
        },
        createdAt: new Date(),
        lastActiveAt: new Date(),
      },
    },
  ]);

  const [mockUsers] = useState<User[]>([
    {
      id: "admin",
      username: "admin",
      displayName: "Administrator",
      role: "admin",
      permissions: ["admin.access"],
      status: "online",
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.8,
        preferredQuality: "auto",
      },
      createdAt: new Date(),
      lastActiveAt: new Date(),
    },
    {
      id: "user1",
      username: "curator1",
      displayName: "Stream Curator",
      role: "curator",
      permissions: ["stream.suggest"],
      status: "online",
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.8,
        preferredQuality: "auto",
      },
      createdAt: new Date(),
      lastActiveAt: new Date(),
    },
    {
      id: "user2",
      username: "moderator1",
      displayName: "Chat Moderator",
      role: "moderator",
      permissions: ["chat.moderate"],
      status: "online",
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.8,
        preferredQuality: "auto",
      },
      createdAt: new Date(),
      lastActiveAt: new Date(),
    },
    {
      id: "user3",
      username: "viewer1",
      displayName: "Regular Viewer",
      role: "viewer",
      permissions: ["chat.send"],
      status: "online",
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.8,
        preferredQuality: "auto",
      },
      createdAt: new Date(),
      lastActiveAt: new Date(),
    },
  ]);

  const [mockSuggestions] = useState<StreamSuggestion[]>([
    {
      id: "suggestion1",
      streamUrl: "https://example.com/stream1.m3u8",
      title: "Gaming Tournament Finals",
      description: "Epic gaming tournament with top players",
      category: "gaming",
      suggestedBy: "user1",
      suggestedAt: new Date(Date.now() - 3600000),
      votes: [
        { userId: "admin", vote: "up", timestamp: new Date(), weight: 5 },
        { userId: "user2", vote: "up", timestamp: new Date(), weight: 3 },
      ],
      status: "pending",
      priority: 8,
      tags: ["tournament", "competitive", "live"],
    },
    {
      id: "suggestion2",
      streamUrl: "https://example.com/stream2.m3u8",
      title: "Music Live Session",
      description: "Acoustic music session",
      category: "music",
      suggestedBy: "user2",
      suggestedAt: new Date(Date.now() - 7200000),
      votes: [
        { userId: "user1", vote: "up", timestamp: new Date(), weight: 2 },
      ],
      status: "approved",
      priority: 2,
      tags: ["acoustic", "live", "chill"],
    },
  ]);

  const handleUpdateAnnouncement = async () => {
    if (!announcementInput.trim()) {
      return;
    }

    try {
      await actions.updateAnnouncement(announcementInput);
      setAnnouncementInput("");
    } catch (err) {
      console.error("Failed to update announcement:", err);
    }
  };

  const handleGuestCreated = (guest: GuestUser) => {
    setCurrentGuest(guest);
  };

  const handleGuestUpgraded = (_user: unknown) => {
    setCurrentGuest(null);
    // User info will be updated by the hook
  };

  const handleCommandExecuted = (result: AdminCommandResult) => {
    console.log("Command executed:", result);
    // Handle command results - could update UI, show notifications, etc.
  };

  // Enhanced chat handlers
  const handleSendChatMessage = (content: string, replyTo?: string) => {
    console.log("Send message:", content, replyTo);
    // In real implementation, this would send via WebSocket
  };

  const handleReaction = (messageId: string, emoji: string) => {
    console.log("Add reaction:", messageId, emoji);
    // In real implementation, this would update message reactions
  };

  // Collaboration handlers
  const handleSuggestStream = (
    suggestion: Omit<
      StreamSuggestion,
      "id" | "suggestedAt" | "votes" | "status" | "priority"
    >
  ) => {
    console.log("Suggest stream:", suggestion);
    // In real implementation, this would create a new suggestion
  };

  const handleVote = (suggestionId: string, vote: "up" | "down") => {
    console.log("Vote on suggestion:", suggestionId, vote);
    // In real implementation, this would record the vote
  };

  const handleReviewSuggestion = (
    suggestionId: string,
    status: "approved" | "rejected",
    notes?: string
  ) => {
    console.log("Review suggestion:", suggestionId, status, notes);
    // In real implementation, this would update suggestion status
  };

  const handleAssignRole = (userId: string, roleId: string) => {
    console.log("Assign role:", userId, roleId);
    // In real implementation, this would update user role
  };

  const handleViewChange = async (kind: ViewData["kind"]) => {
    try {
      const newView = createDefaultViewData(kind);
      await actions.updateView(newView);
    } catch (err) {
      console.error("Failed to update view:", err);
    }
  };

  const getViewIcon = (kind: ViewData["kind"]) => {
    switch (kind) {
      case "primary":
        return <Monitor className="w-4 h-4" />;
      case "stream-wall":
        return <Grid3X3 className="w-4 h-4" />;
      case "offline":
        return <WifiOff className="w-4 h-4" />;
      case "embed":
        return <ExternalLink className="w-4 h-4" />;
      default:
        return <Monitor className="w-4 h-4" />;
    }
  };

  const getConnectionStatus = () => {
    if (isLoading) {
      return <Badge variant="secondary">Connecting...</Badge>;
    }
    if (isConnected) {
      return <Badge variant="default">Connected</Badge>;
    }
    return <Badge variant="destructive">Disconnected</Badge>;
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">UnTelevised Live Demo</h1>
        <p className="text-muted-foreground">
          Complete Matrix-inspired platform with Cloudflare architecture
        </p>
        <div className="flex justify-center items-center gap-2 mt-2">
          {getConnectionStatus()}
          {error && <Badge variant="destructive">Error: {error}</Badge>}
        </div>
      </div>

      {/* Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="chat">Enhanced Chat</TabsTrigger>
          <TabsTrigger value="collaboration">Collaboration</TabsTrigger>
          <TabsTrigger value="admin">Admin Tools</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Info & Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  User Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {userInfo ? (
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium">Display Name:</span>
                      <span>{userInfo.displayName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">User ID:</span>
                      <span className="font-mono text-sm">
                        {userInfo.userId}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Role:</span>
                      <Badge
                        variant={userInfo.isGuest ? "secondary" : "default"}
                      >
                        {userInfo.isGuest ? "Guest" : userInfo.role}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Permissions:</span>
                      <span className="text-sm">
                        {userInfo.permissions.length}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-muted-foreground">Not logged in</p>
                    <Button
                      onClick={() => setShowGuestDialog(true)}
                      className="w-full"
                    >
                      Join UnTelevised Live
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Current View */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {view && getViewIcon(view.kind)}
                  Current View
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {view ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Mode:</span>
                      <Badge variant="outline">{view.kind}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Title:</span>
                      <span className="text-sm">
                        {view.title ?? "Untitled"}
                      </span>
                    </div>
                    {(view.kind === "primary" || view.kind === "embed") && (
                      <div className="flex justify-between">
                        <span className="font-medium">URL:</span>
                        <span className="text-sm font-mono truncate max-w-32">
                          {view.url ?? "No URL"}
                        </span>
                      </div>
                    )}
                    {view.kind === "stream-wall" && (
                      <div className="flex justify-between">
                        <span className="font-medium">Streams:</span>
                        <span className="text-sm">{view.streams.length}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No view data</p>
                )}

                <Separator />

                <div className="space-y-2">
                  <p className="text-sm font-medium">Switch View Mode:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant={view?.kind === "primary" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleViewChange("primary")}
                      className="flex items-center gap-2"
                    >
                      <Monitor className="w-4 h-4" />
                      Primary
                    </Button>
                    <Button
                      variant={
                        view?.kind === "stream-wall" ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => handleViewChange("stream-wall")}
                      className="flex items-center gap-2"
                    >
                      <Grid3X3 className="w-4 h-4" />
                      Stream Wall
                    </Button>
                    <Button
                      variant={view?.kind === "offline" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleViewChange("offline")}
                      className="flex items-center gap-2"
                    >
                      <WifiOff className="w-4 h-4" />
                      Offline
                    </Button>
                    <Button
                      variant={view?.kind === "embed" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleViewChange("embed")}
                      className="flex items-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Embed
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Announcements */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Megaphone className="w-5 h-5" />
                  Announcements
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {announcement ? (
                  <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
                    <p className="text-sm">{announcement}</p>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    No current announcement
                  </p>
                )}

                {userInfo?.permissions.includes("admin.access") && (
                  <div className="space-y-2">
                    <Textarea
                      placeholder="New announcement..."
                      value={announcementInput}
                      onChange={(e) => setAnnouncementInput(e.target.value)}
                      rows={2}
                    />
                    <Button
                      onClick={handleUpdateAnnouncement}
                      disabled={!announcementInput.trim()}
                      size="sm"
                      className="w-full"
                    >
                      Update Announcement
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Chat */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    Chat Timeline
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowTimeline(!showTimeline)}
                  >
                    {showTimeline ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </Button>
                </CardTitle>
                <CardDescription>{timeline.length} messages</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {showTimeline && (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {timeline.length > 0 ? (
                      timeline
                        .slice(-10)
                        .map((message: ChatMessage, index: number) => (
                          <div
                            key={index}
                            className="text-sm p-2 bg-gray-50 dark:bg-gray-900 rounded"
                          >
                            <div className="flex justify-between items-start">
                              <span className="font-medium">
                                {message.user?.displayName}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(
                                  message.timestamp
                                ).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="mt-1">{message.content}</p>
                          </div>
                        ))
                    ) : (
                      <p className="text-muted-foreground text-sm">
                        No messages yet
                      </p>
                    )}
                  </div>
                )}

                {userInfo && (
                  <CommandInput
                    user={userInfo}
                    onCommandExecuted={handleCommandExecuted}
                    placeholder="Type a message or / for commands..."
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="chat" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Enhanced Chat System</CardTitle>
              <CardDescription>
                Matrix-style chat with rich formatting, mentions, reactions, and
                moderation
              </CardDescription>
            </CardHeader>
            <CardContent>
              {userInfo ? (
                <EnhancedChat
                  messages={mockMessages}
                  currentUser={userInfo}
                  availableUsers={mockUsers}
                  onSendMessage={handleSendChatMessage}
                  onReaction={handleReaction}
                  maxHeight="500px"
                />
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Please join as a guest or login to access chat</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="collaboration" className="space-y-6">
          {userInfo ? (
            <CollaborativeDashboard
              currentUser={userInfo}
              suggestions={mockSuggestions}
              users={mockUsers}
              onSuggestStream={handleSuggestStream}
              onVote={handleVote}
              onReviewSuggestion={handleReviewSuggestion}
              onAssignRole={handleAssignRole}
            />
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">
                  Please join as a guest or login to access collaboration
                  features
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="admin" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Admin Command Interface</CardTitle>
              <CardDescription>
                Matrix-style slash commands for platform administration
              </CardDescription>
            </CardHeader>
            <CardContent>
              {userInfo ? (
                <CommandInput
                  user={userInfo}
                  onCommandExecuted={handleCommandExecuted}
                  placeholder="Type a message or / for admin commands..."
                />
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Please join as a guest or login to access admin tools</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Guest Mode Dialog */}
      <GuestModeDialog
        isOpen={showGuestDialog}
        onOpenChange={setShowGuestDialog}
        onGuestCreated={handleGuestCreated}
        onGuestUpgraded={handleGuestUpgraded}
        currentGuest={currentGuest}
      />
    </div>
  );
};

export default UnTelevisedDemo;
