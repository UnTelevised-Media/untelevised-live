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
  Shield,
  CalendarDays,
} from "lucide-react";
import UserManagement from "@/components/admin/UserManagement";
import { useRouter } from "next/navigation";
import Link from "next/link";

type StreamSubmission = {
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
};

type AdminStream = Stream & {
  description?: string;
  isActive: boolean;
  isOnStreamWall: boolean;
  platform?: string;
};

const AdminDashboard = () => {
  const { state } = useUser();
  const user = state.currentUser;
  const isLoading = state.isLoading;
  const router = useRouter();
  const [pendingSubmissions, setPendingSubmissions] = useState<StreamSubmission[]>([]);
  const [approvedStreams, setApprovedStreams] = useState<AdminStream[]>([]);
  const [streamWallStreams, setStreamWallStreams] = useState<AdminStream[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const hasToken =
      typeof window !== "undefined" && localStorage.getItem("authToken");

    if (!user && !hasToken) {
      router.push("/login");
      return;
    }

    if (!user && hasToken) {
      return;
    }

    const userIsAdmin = user?.role === "admin";
    const hasAdminAccess =
      user?.permissions?.includes("admin.access" as Permission) ?? false;

    if (!userIsAdmin && !hasAdminAccess) {
      router.push("/");
      return;
    }

    loadData();
  }, [user, isLoading, router]);

  const loadData = async () => {
    try {
      setLoading(true);

      const pendingResponse = await fetch("/api/admin/streams?type=pending");
      if (pendingResponse.ok) {
        const pendingData: unknown = await pendingResponse.json();
        if (
          isSuccessResponse(pendingData) &&
          (pendingData as { submissions?: unknown }).submissions
        ) {
          setPendingSubmissions(
            (pendingData as unknown as { submissions: StreamSubmission[] }).submissions ?? []
          );
        }
      }

      const approvedResponse = await fetch("/api/admin/streams?type=approved");
      if (approvedResponse.ok) {
        const approvedData: unknown = await approvedResponse.json();
        if (
          isSuccessResponse(approvedData) &&
          (approvedData as { streams?: unknown }).streams
        ) {
          setApprovedStreams(
            (approvedData as unknown as { streams: AdminStream[] }).streams ?? []
          );
        }
      }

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
        body: JSON.stringify({ submissionId, action, rejectionReason }),
      });

      if (response.ok) {
        await loadData();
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
        body: JSON.stringify({ streamId, action, position }),
      });

      if (response.ok) {
        await loadData();
      } else {
        console.error("Failed to update stream wall");
      }
    } catch (error) {
      console.error("Error updating stream wall:", error);
    }
  };

  const LoadingState = ({ label }: { label: string }) => (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-slate-800 border-t-untele rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-400">{label}</p>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <LoadingState label="Loading admin dashboard..." />
      </div>
    );
  }

  const hasToken =
    typeof window !== "undefined" && localStorage.getItem("authToken");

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
            <div className="w-16 h-16 bg-untele/10 border border-untele/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-untele" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Access Denied</h2>
            <p className="text-slate-400 mb-4">
              You don&apos;t have permission to access the admin dashboard.
            </p>
            <p className="text-slate-500 text-sm">
              Required: Admin role or admin.access permission
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!user && hasToken) {
    return (
      <div className="container mx-auto p-6">
        <LoadingState label="Verifying your credentials..." />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-widest text-white">Admin Dashboard</h1>
          <p className="text-slate-400">
            Manage streams, users, and platform settings
          </p>
        </div>
        <Link
          href="/admin/schedule"
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-300 hover:text-white transition-colors border border-slate-700"
        >
          <CalendarDays className="w-4 h-4" />
          Schedule Manager
        </Link>
      </div>

      <Tabs defaultValue="submissions" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 bg-slate-950 border border-slate-800">
          <TabsTrigger value="submissions" className="data-[state=active]:bg-untele data-[state=active]:text-white flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span className="hidden sm:inline">Pending</span>
          </TabsTrigger>
          <TabsTrigger value="streams" className="data-[state=active]:bg-untele data-[state=active]:text-white flex items-center gap-2">
            <Video className="w-4 h-4" />
            <span className="hidden sm:inline">Approved</span>
          </TabsTrigger>
          <TabsTrigger value="stream-wall" className="data-[state=active]:bg-untele data-[state=active]:text-white flex items-center gap-2">
            <Grid3X3 className="w-4 h-4" />
            <span className="hidden sm:inline">Stream Wall</span>
          </TabsTrigger>
          <TabsTrigger value="users" className="data-[state=active]:bg-untele data-[state=active]:text-white flex items-center gap-2">
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">Users</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="submissions" className="space-y-4">
          <Card className="bg-slate-950 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Pending Stream Submissions</CardTitle>
              <CardDescription className="text-slate-400">
                Review and approve or reject user-submitted streams
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-slate-400 py-4">Loading submissions...</div>
              ) : pendingSubmissions.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  No pending submissions
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingSubmissions.map((submission) => (
                    <div key={submission.id} className="bg-slate-900 border border-slate-700  p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-white">{submission.title}</h3>
                          <p className="text-sm text-slate-400">{submission.description}</p>
                          <p className="text-sm text-untele mt-1 font-mono text-xs">{submission.originalUrl}</p>
                        </div>
                        <Badge className="bg-slate-800 text-slate-300 border border-slate-700 ml-3">
                          {submission.status}
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleReviewSubmission(submission.id, "approve")}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            handleReviewSubmission(submission.id, "reject", "Does not meet guidelines")
                          }
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                        <Button size="sm" variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-900">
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
          <Card className="bg-slate-950 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Approved Streams</CardTitle>
              <CardDescription className="text-slate-400">
                Manage approved streams and add them to the stream wall
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-slate-400 py-4">Loading streams...</div>
              ) : approvedStreams.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  No approved streams
                </div>
              ) : (
                <div className="space-y-4">
                  {approvedStreams.map((stream) => (
                    <div key={stream.id} className="bg-slate-900 border border-slate-700  p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-white">{stream.title}</h3>
                          <p className="text-sm text-slate-400">{stream.description}</p>
                          <p className="text-sm text-untele mt-1 font-mono text-xs">{stream.url}</p>
                          <div className="flex gap-2 mt-2">
                            <Badge className="bg-slate-800 text-slate-300 border border-slate-700">{stream.type}</Badge>
                            <Badge className="bg-slate-800 text-slate-300 border border-slate-700">{stream.status}</Badge>
                            {stream.platform && (
                              <Badge className="bg-slate-800 text-slate-300 border border-slate-700">{stream.platform}</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2 ml-3">
                          {stream.isOnStreamWall ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleStreamWallAction(stream.id, "remove")}
                              className="border-slate-700 text-slate-300 hover:bg-slate-900"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Remove from Wall
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleStreamWallAction(stream.id, "add")}
                              className="bg-untele hover:bg-red-700 text-white"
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
          <Card className="bg-slate-950 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Stream Wall Management</CardTitle>
              <CardDescription className="text-slate-400">
                Configure the streams displayed on the main stream wall
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-slate-400 py-4">Loading stream wall...</div>
              ) : streamWallStreams.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  No streams on the wall
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {streamWallStreams.map((stream, index) => (
                    <div key={stream.id} className="bg-slate-900 border border-slate-700  p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-sm text-white">{stream.title}</h3>
                        <Badge className="bg-untele/20 text-untele border border-untele/30 text-xs">
                          #{index + 1}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400 mb-3">{stream.description}</p>
                      <div className="flex gap-1 mb-3">
                        <Badge className="bg-slate-800 text-slate-300 border border-slate-700">{stream.type}</Badge>
                        <Badge className="bg-slate-800 text-slate-300 border border-slate-700">{stream.status}</Badge>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full border-slate-700 text-slate-300 hover:bg-slate-900 hover:text-white"
                        onClick={() => handleStreamWallAction(stream.id, "remove")}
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
