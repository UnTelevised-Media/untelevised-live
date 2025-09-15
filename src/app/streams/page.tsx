"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Play,
  Pause,
  Eye,
  Clock,
  Search,
  Filter,
  Grid3X3,
  List,
  Plus,
  ExternalLink,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Stream {
  id: string;
  title: string;
  url: string;
  type: "hls" | "dash" | "rtmp" | "webrtc" | "youtube" | "twitch";
  status: "live" | "offline" | "error" | "starting";
  viewerCount?: number;
  quality?: string;
  thumbnail?: string;
  createdAt: string;
  updatedAt: string;
  platform?: string;
  description?: string;
}

const StreamsPage = () => {
  const router = useRouter();
  const [streams, setStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    loadStreams();
  }, []);

  const loadStreams = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/streams");

      if (response.ok) {
        const data = (await response.json()) as {
          success: boolean;
          data?: { data?: Stream[] };
        };
        if (data.success && data.data) {
          setStreams(data.data.data ?? []);
        }
      } else {
        // If API fails, show demo streams
        setStreams([
          {
            id: "demo-1",
            title: "UnTelevised Live Stream",
            url: "https://live.untelevised.live/hls.m3u8",
            type: "hls",
            status: "live",
            viewerCount: 42,
            quality: "1080p",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            platform: "UnTelevised",
            description: "Main live stream for UnTelevised platform",
          },
          {
            id: "demo-2",
            title: "Community Stream",
            url: "https://example.com/stream2.m3u8",
            type: "hls",
            status: "offline",
            viewerCount: 0,
            quality: "720p",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            platform: "Community",
            description: "Community submitted stream",
          },
        ]);
      }
    } catch (err) {
      console.error("Failed to load streams:", err);
      setError("Failed to load streams");
    } finally {
      setLoading(false);
    }
  };

  const filteredStreams = streams.filter((stream) => {
    const matchesSearch =
      stream.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stream.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || stream.status === statusFilter;
    const matchesType = typeFilter === "all" || stream.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusColor = (status: Stream["status"]) => {
    switch (status) {
      case "live":
        return "bg-green-500";
      case "offline":
        return "bg-gray-500";
      case "error":
        return "bg-red-500";
      case "starting":
        return "bg-yellow-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusIcon = (status: Stream["status"]) => {
    switch (status) {
      case "live":
        return <Wifi className="w-4 h-4" />;
      case "offline":
        return <WifiOff className="w-4 h-4" />;
      case "error":
        return <WifiOff className="w-4 h-4" />;
      case "starting":
        return <Clock className="w-4 h-4" />;
      default:
        return <WifiOff className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
              <p>Loading streams...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Live Streams</h1>
          <p className="text-gray-400">
            Discover and watch live streams from the UnTelevised community
          </p>
        </div>

        {/* Controls */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search streams..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-gray-800 border-gray-700 text-white"
                />
              </div>

              {/* Filters */}
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32 bg-gray-800 border-gray-700">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="live">Live</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                    <SelectItem value="starting">Starting</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-32 bg-gray-800 border-gray-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="hls">HLS</SelectItem>
                    <SelectItem value="dash">DASH</SelectItem>
                    <SelectItem value="youtube">YouTube</SelectItem>
                    <SelectItem value="twitch">Twitch</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* View Mode & Add Stream */}
            <div className="flex gap-2">
              <div className="flex bg-gray-800 rounded-lg p-1">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className="px-3"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className="px-3"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>

              <Button
                onClick={() => router.push("/submit")}
                className="bg-primary-600 hover:bg-primary-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Submit Stream
              </Button>
            </div>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <Card className="bg-red-900/20 border-red-500/50 mb-6">
            <CardContent className="p-4">
              <p className="text-red-400">{error}</p>
              <Button
                onClick={loadStreams}
                variant="outline"
                size="sm"
                className="mt-2"
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Streams Grid/List */}
        {filteredStreams.length === 0 ? (
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-8 text-center">
              <div className="text-gray-400 mb-4">
                <Play className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <h3 className="text-xl font-semibold mb-2">No streams found</h3>
                <p>
                  {searchQuery || statusFilter !== "all" || typeFilter !== "all"
                    ? "Try adjusting your search or filters"
                    : "No streams are currently available"}
                </p>
              </div>
              <Button
                onClick={() => router.push("/submit")}
                className="bg-primary-600 hover:bg-primary-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Submit the first stream
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div
            className={cn(
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                : "space-y-4"
            )}
          >
            {filteredStreams.map((stream) => (
              <Card
                key={stream.id}
                className="bg-gray-800 border-gray-700 hover:border-gray-600 transition-colors cursor-pointer"
                onClick={() => {
                  // Navigate to stream or set as primary
                  if (stream.status === "live") {
                    router.push(`/?stream=${stream.id}`);
                  }
                }}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-1">
                        {stream.title}
                      </CardTitle>
                      {stream.description && (
                        <p className="text-sm text-gray-400 line-clamp-2">
                          {stream.description}
                        </p>
                      )}
                    </div>
                    <Badge
                      className={cn(
                        "ml-2 text-white",
                        getStatusColor(stream.status)
                      )}
                    >
                      {getStatusIcon(stream.status)}
                      <span className="ml-1 capitalize">{stream.status}</span>
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-gray-400">
                    <div className="flex items-center space-x-4">
                      {stream.viewerCount !== undefined && (
                        <div className="flex items-center">
                          <Eye className="w-4 h-4 mr-1" />
                          {stream.viewerCount}
                        </div>
                      )}
                      {stream.quality && (
                        <div className="flex items-center">
                          <span>{stream.quality}</span>
                        </div>
                      )}
                      <div className="flex items-center">
                        <span className="uppercase">{stream.type}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {stream.status === "live" && (
                        <Button size="sm" variant="outline">
                          <Play className="w-4 h-4 mr-1" />
                          Watch
                        </Button>
                      )}
                      <Button size="sm" variant="ghost">
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StreamsPage;
