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
  Eye,
  Clock,
  Search,
  Filter,
  Grid3X3,
  List,
  Plus,
  ExternalLink,
  WifiOff,
  Radio,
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

  const getStatusBadgeClass = (status: Stream["status"]) => {
    switch (status) {
      case "live":
        return "bg-untele text-white";
      case "offline":
        return "bg-slate-800 text-slate-300";
      case "error":
        return "bg-red-500/80 text-white";
      case "starting":
        return "bg-yellow-500/80 text-white";
      default:
        return "bg-slate-800 text-slate-300";
    }
  };

  const getStatusIcon = (status: Stream["status"]) => {
    switch (status) {
      case "live":
        return <Radio className="w-4 h-4 animate-pulse" />;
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
      <div className="min-h-screen bg-black text-white">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-12 h-12 border-2 border-slate-800 border-t-untele rounded-full animate-spin mx-auto mb-4" />
              <p className="text-slate-400">Loading streams...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-slate-900 border border-light-600/40 border-l-4 border-l-untele rounded-lg p-6 mb-6">
          <h1 className="text-3xl font-black uppercase tracking-widest mb-1">Live Streams</h1>
          <p className="text-slate-400">
            Discover and watch live streams from the UnTelevised community
          </p>
        </div>

        {/* Stats Summary */}
        <div className="bg-slate-900 border border-light-600/40 rounded-lg px-5 py-3 mb-6 flex items-center gap-6 text-sm text-slate-400">
          <span>
            <span className="text-untele font-semibold">
              {streams.filter((s) => s.status === "live").length}
            </span>{" "}
            Live
          </span>
          <span className="text-slate-600/40">|</span>
          <span>
            <span className="text-white font-semibold">{streams.length}</span>{" "}
            Total Streams
          </span>
          {filteredStreams.length !== streams.length && (
            <>
              <span className="text-slate-600/40">|</span>
              <span>
                <span className="text-white font-semibold">{filteredStreams.length}</span>{" "}
                Showing
              </span>
            </>
          )}
        </div>

        {/* Controls */}
        <div className="bg-slate-900 border border-light-600/40 rounded-lg p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  placeholder="Search streams..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-slate-950 border-light-600/50 text-white placeholder-slate-500 focus:border-untele"
                />
              </div>

              {/* Filters */}
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32 bg-slate-950 border-light-600/50 text-slate-300">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-950 border-light-600/50">
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="live">Live</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                    <SelectItem value="starting">Starting</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-32 bg-slate-950 border-light-600/50 text-slate-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-950 border-light-600/50">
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
              <div className="flex bg-slate-950 border border-light-600/50 rounded-lg p-1">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className={cn("px-3", viewMode === "grid" && "bg-untele text-white")}
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className={cn("px-3", viewMode === "list" && "bg-untele text-white")}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>

              <Button
                onClick={() => router.push("/submit")}
                className="bg-untele hover:bg-red-700 text-white border border-untele"
              >
                <Plus className="w-4 h-4 mr-2" />
                Submit Stream
              </Button>
            </div>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <Card className="bg-untele/10 border-untele mb-6">
            <CardContent className="p-4">
              <p className="text-untele">{error}</p>
              <Button
                onClick={loadStreams}
                variant="outline"
                size="sm"
                className="mt-2 border-untele text-untele hover:bg-untele/10"
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Streams Grid/List */}
        {filteredStreams.length === 0 ? (
          <Card className="bg-slate-950 border-light-600/40">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-slate-900 border border-light-600/40 rounded-full flex items-center justify-center mx-auto mb-4">
                <Play className="w-8 h-8 text-slate-500 opacity-50" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-white">No streams found</h3>
              <p className="text-slate-400 mb-6">
                {searchQuery || statusFilter !== "all" || typeFilter !== "all"
                  ? "Try adjusting your search or filters"
                  : "No streams are currently available"}
              </p>
              <Button
                onClick={() => router.push("/submit")}
                className="bg-untele hover:bg-red-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Submit the first stream
              </Button>
            </CardContent>
          </Card>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStreams.map((stream) => (
              <Card
                key={stream.id}
                className="bg-slate-950 border-light-600/40 hover:border-untele transition-all cursor-pointer group overflow-hidden"
                onClick={() => {
                  if (stream.status === "live") {
                    router.push(`/?stream=${stream.id}`);
                  }
                }}
              >
                {/* Thumbnail */}
                <div className="relative aspect-video bg-slate-900 border-b border-light-600/40">
                  {stream.thumbnail ? (
                    <img
                      src={stream.thumbnail}
                      alt={stream.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="w-12 h-12 text-slate-600" />
                    </div>
                  )}
                  <Badge className={cn("absolute top-2 right-2 flex items-center gap-1", getStatusBadgeClass(stream.status))}>
                    {getStatusIcon(stream.status)}
                    <span className="capitalize">{stream.status}</span>
                  </Badge>
                  {stream.viewerCount !== undefined && stream.status === "live" && (
                    <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/70 text-white text-xs px-2 py-1 rounded">
                      <Eye className="w-3 h-3" />
                      {stream.viewerCount}
                    </div>
                  )}
                </div>

                <CardHeader className="pb-2 pt-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base leading-tight text-white group-hover:text-untele transition-colors line-clamp-2">
                      {stream.title}
                    </CardTitle>
                  </div>
                  {stream.description && (
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                      {stream.description}
                    </p>
                  )}
                </CardHeader>

                <CardContent className="pt-0 pb-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-3">
                      {stream.platform && (
                        <span className="text-slate-400 font-medium">{stream.platform}</span>
                      )}
                      {stream.quality && <span>{stream.quality}</span>}
                      <span className="uppercase font-semibold">{stream.type}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {stream.status === "live" && (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs border-untele/40 text-untele hover:bg-untele/10">
                          <Play className="w-3 h-3 mr-1" />
                          Watch
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-slate-400 hover:text-white">
                        <ExternalLink className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredStreams.map((stream) => (
              <Card
                key={stream.id}
                className="bg-slate-950 border-light-600/40 hover:border-untele transition-all cursor-pointer group"
                onClick={() => {
                  if (stream.status === "live") {
                    router.push(`/?stream=${stream.id}`);
                  }
                }}
              >
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {/* Thumbnail */}
                    <div className="relative flex-shrink-0 w-40 aspect-video bg-slate-900 border border-light-600/40 rounded overflow-hidden">
                      {stream.thumbnail ? (
                        <img
                          src={stream.thumbnail}
                          alt={stream.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Play className="w-8 h-8 text-slate-600" />
                        </div>
                      )}
                      <Badge className={cn("absolute top-1 right-1 text-xs flex items-center gap-1", getStatusBadgeClass(stream.status))}>
                        {getStatusIcon(stream.status)}
                      </Badge>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="text-base font-semibold text-white group-hover:text-untele transition-colors line-clamp-1">
                          {stream.title}
                        </h3>
                        <Badge className={cn("flex-shrink-0 flex items-center gap-1", getStatusBadgeClass(stream.status))}>
                          {getStatusIcon(stream.status)}
                          <span className="capitalize">{stream.status}</span>
                        </Badge>
                      </div>
                      {stream.description && (
                        <p className="text-sm text-slate-400 line-clamp-2 mb-2">
                          {stream.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-4">
                          {stream.platform && (
                            <span className="text-slate-400 font-medium">{stream.platform}</span>
                          )}
                          {stream.viewerCount !== undefined && (
                            <div className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {stream.viewerCount}
                            </div>
                          )}
                          {stream.quality && <span>{stream.quality}</span>}
                          <span className="uppercase font-semibold">{stream.type}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {stream.status === "live" && (
                            <Button size="sm" variant="outline" className="h-7 px-2 text-xs border-untele/40 text-untele hover:bg-untele/10">
                              <Play className="w-3 h-3 mr-1" />
                              Watch
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-slate-400 hover:text-white">
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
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
