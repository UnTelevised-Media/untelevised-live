"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { isSuccessResponse } from "@/lib/validation/utils";
import { Permission, Stream, StreamType } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  XCircle,
  Clock,
  Users,
  Video,
  Grid3X3,
  Plus,
  Trash2,
  Eye,
} from "lucide-react";
import UserManagement from "@/components/admin/UserManagement";

// Extended types for admin functionality
type StreamSubmission = {
  id: string;
  title: string;
  description?: string;
  url: string;
  originalUrl: string; // Add missing property
  status: "pending" | "approved" | "rejected";
  submittedAt: Date;
  submittedBy: string;
  platform?: string;
  type?: StreamType;
};

// Extended Stream type for admin
type AdminStream = Stream & {
  description?: string;
  isActive: boolean;
  isOnStreamWall: boolean;
  platform?: string;
};
import { useRouter } from "next/navigation";

const AdminDashboard = () => {
  const { state } = useUser();
  const user = state.currentUser;
  const isLoading = state.isLoading;
  const router = useRouter();
  const [pendingSubmissions, setPendingSubmissions] = useState<
    StreamSubmission[]
  >([]);
  const [approvedStreams, setApprovedStreams] = useState<AdminStream[]>([]);
  const [streamWallStreams, setStreamWallStreams] = useState<AdminStream[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Debug logging to understand authentication state
    console.log("Admin page - Authentication debug:", {
      isLoading,
      hasToken:
        typeof window !== "undefined"
          ? !!localStorage.getItem("authToken")
          : false,
      user: user
        ? {
            id: user.id,
            username: user.username,
            role: user.role,
            permissions: user.permissions,
            permissionsType: typeof user.permissions,
            isArray: Array.isArray(user.permissions),
          }
        : null,
    });

    // Don't redirect while still loading user data
    if (isLoading) {
      console.log("Admin page - Still loading user data");
      return;
    }

    // Check if we have a token before redirecting to login
    const hasToken =
      typeof window !== "undefined" && localStorage.getItem("authToken");

    // Redirect if not authenticated and no token
    if (!user && !hasToken) {
      console.log("Admin page - No user and no token, redirecting to login");
      router.push("/login");
      return;
    }

    // If we have a token but no user, wait for authentication to complete
    if (!user && hasToken) {
      console.log(
        "Admin page - Have token but no user, waiting for auth to complete"
      );
      return;
    }

    // Check if user has admin permissions directly
    const userIsAdmin = user?.role === "admin";
    const hasAdminAccess =
      user?.permissions?.includes("admin.access" as Permission) ?? false;

    console.log("Admin page - Permission check:", {
      userIsAdmin,
      hasAdminAccess,
      userRole: user?.role,
      userPermissions: user?.permissions,
    });

    if (!userIsAdmin && !hasAdminAccess) {
      console.log("Admin page - Access denied, redirecting to home");
      router.push("/");
      return;
    }

    console.log("Admin page - Access granted, loading data");
    loadData();
  }, [user, isLoading, router]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load pending submissions
      const pendingResponse = await fetch("/api/admin/streams?type=pending");
      if (pendingResponse.ok) {
        const pendingData: unknown = await pendingResponse.json();
        if (
          isSuccessResponse(pendingData) &&
          (pendingData as { submissions?: unknown }).submissions
        ) {
          setPendingSubmissions(
            (pendingData as unknown as { submissions: StreamSubmission[] })
              .submissions ?? []
          );
        }
      }

      // Load approved streams
      const approvedResponse = await fetch("/api/admin/streams?type=approved");
      if (approvedResponse.ok) {
        const approvedData: unknown = await approvedResponse.json();
        if (
          isSuccessResponse(approvedData) &&
          (approvedData as { streams?: unknown }).streams
        ) {
          setApprovedStreams(
            (approvedData as unknown as { streams: AdminStream[] }).streams ??
              []
          );
        }
      }

      // Load stream wall streams
      const wallResponse = await fetch("/api/admin/streams?type=stream-wall");
      if (wallResponse.ok) {
        const wallData: unknown = await wallResponse.json();
        if (
          isSuccessResponse(wallData) &&
          (wallData as { streams?: unknown }).streams
        ) {
          setStreamWallStreams(
            (wallData as unknown as { streams: AdminStream[] }).streams ?? []
          );
        }
      }
    } catch (error) {
      console.error("Error loading admin data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmission = async (
    submissionId: string,
    action: "approve" | "reject",
    rejectionReason?: string
  ) => {
    try {
      const response = await fetch("/api/admin/streams?action=review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          action,
          rejectionReason,
        }),
      });

      if (response.ok) {
        await loadData(); // Refresh data
      } else {
        console.error("Failed to review submission");
      }
    } catch (error) {
      console.error("Error reviewing submission:", error);
    }
  };

  const handleStreamWallAction = async (
    streamId: string,
    action: "add" | "remove",
    position?: number
  ) => {
    try {
      const response = await fetch("/api/admin/streams?action=stream-wall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          streamId,
          action,
          position,
        }),
      });

      if (response.ok) {
        await loadData(); // Refresh data
      } else {
        console.error("Failed to update stream wall");
      }
    } catch (error) {
      console.error("Error updating stream wall:", error);
    }
  };

  // Show loading state while user data is being fetched
  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4" />
            <p className="text-gray-400">Loading admin dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show loading state while user authentication is in progress
  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">
              Loading...
            </h2>
            <p className="text-gray-400">Checking authentication status</p>
          </div>
        </div>
      </div>
    );
  }

  // Check if we have a token before showing access denied
  const hasToken =
    typeof window !== "undefined" && localStorage.getItem("authToken");

  // Show access denied if user doesn't have admin permissions
  if (
    (!user && !hasToken) ||
    (user &&
      user.role !== "admin" &&
      !user.permissions?.includes("admin.access" as Permission))
  ) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-red-500 text-2xl">⚠</span>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              Access Denied
            </h2>
            <p className="text-gray-400 mb-4">
              You don&apos;t have permission to access the admin dashboard.
            </p>
            <p className="text-gray-500 text-sm">
              Required: Admin role or admin.access permission
            </p>
          </div>
        </div>
      </div>
    );
  }

  // If we have a token but no user, wait for authentication to complete
  if (!user && hasToken) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">
              Authenticating...
            </h2>
            <p className="text-gray-400">Verifying your credentials</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Manage streams, users, and platform settings
        </p>
      </div>

      <Tabs defaultValue="submissions" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="submissions">
            <Clock className="w-4 h-4 mr-2" />
            Pending Submissions
          </TabsTrigger>
          <TabsTrigger value="streams">
            <Video className="w-4 h-4 mr-2" />
            Approved Streams
          </TabsTrigger>
          <TabsTrigger value="stream-wall">
            <Grid3X3 className="w-4 h-4 mr-2" />
            Stream Wall
          </TabsTrigger>
          <TabsTrigger value="users">
            <Users className="w-4 h-4 mr-2" />
            Users
          </TabsTrigger>
        </TabsList>

        <TabsContent value="submissions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Stream Submissions</CardTitle>
              <CardDescription>
                Review and approve or reject user-submitted streams
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div>Loading submissions...</div>
              ) : pendingSubmissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No pending submissions
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingSubmissions.map((submission) => (
                    <div key={submission.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold">{submission.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {submission.description}
                          </p>
                          <p className="text-sm text-blue-600 mt-1">
                            {submission.originalUrl}
                          </p>
                        </div>
                        <Badge variant="outline">{submission.status}</Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            handleReviewSubmission(submission.id, "approve")
                          }
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            handleReviewSubmission(
                              submission.id,
                              "reject",
                              "Does not meet guidelines"
                            )
                          }
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                        <Button size="sm" variant="outline">
                          <Eye className="w-4 h-4 mr-1" />
                          Preview
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="streams" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Approved Streams</CardTitle>
              <CardDescription>
                Manage approved streams and add them to the stream wall
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div>Loading streams...</div>
              ) : approvedStreams.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No approved streams
                </div>
              ) : (
                <div className="space-y-4">
                  {approvedStreams.map((stream) => (
                    <div key={stream.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold">{stream.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {stream.description}
                          </p>
                          <p className="text-sm text-blue-600 mt-1">
                            {stream.url}
                          </p>
                          <div className="flex gap-2 mt-2">
                            <Badge variant="outline">{stream.type}</Badge>
                            <Badge variant="outline">{stream.status}</Badge>
                            {stream.platform && (
                              <Badge variant="outline">{stream.platform}</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {stream.isOnStreamWall ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleStreamWallAction(stream.id, "remove")
                              }
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Remove from Wall
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() =>
                                handleStreamWallAction(stream.id, "add")
                              }
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Add to Wall
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stream-wall" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Stream Wall Management</CardTitle>
              <CardDescription>
                Configure the streams displayed on the main stream wall
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div>Loading stream wall...</div>
              ) : streamWallStreams.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No streams on the wall
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {streamWallStreams.map((stream, index) => (
                    <div key={stream.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-sm">
                          {stream.title}
                        </h3>
                        <Badge variant="secondary">#{index + 1}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">
                        {stream.description}
                      </p>
                      <div className="flex gap-1">
                        <Badge variant="outline" className="text-xs">
                          {stream.type}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {stream.status}
                        </Badge>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full mt-3"
                        onClick={() =>
                          handleStreamWallAction(stream.id, "remove")
                        }
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <UserManagement />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminDashboard;
