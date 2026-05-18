import { Metadata } from "next";
import { Calendar, Clock, Users, Video } from "lucide-react";

export const metadata: Metadata = {
  title: "Schedule - UnTelevised Live",
  description:
    "View the streaming schedule and upcoming events on UnTelevised Live",
};

const SchedulePage = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black uppercase tracking-widest mb-4">Streaming Schedule</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Stay up to date with upcoming streams and events on UnTelevised Live
          </p>
        </div>

        {/* Current Status */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-untele rounded-full animate-pulse" />
              <span className="text-lg font-semibold">Live Now</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-300">
              <Users className="w-4 h-4" />
              <span>Multiple streams available</span>
            </div>
          </div>
        </div>

        {/* Schedule Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Today's Schedule */}
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <h2 className="text-xl font-black mb-4 flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Today&apos;s Schedule
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-800 border border-slate-700 rounded">
                <div className="flex items-center space-x-3">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <div>
                    <div className="font-medium">Live Streams</div>
                    <div className="text-sm text-slate-300">Ongoing</div>
                  </div>
                </div>
                <div className="text-green-500 text-sm">LIVE</div>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800 border border-slate-700 rounded">
                <div className="flex items-center space-x-3">
                  <Video className="w-4 h-4 text-purple-500" />
                  <div>
                    <div className="font-medium">Community Events</div>
                    <div className="text-sm text-slate-300">Various times</div>
                  </div>
                </div>
                <div className="text-blue-500 text-sm">SCHEDULED</div>
              </div>
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <h2 className="text-xl font-black mb-4">Upcoming Events</h2>
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-slate-400" />
              <p className="text-slate-300 mb-4">
                No scheduled events at this time
              </p>
              <p className="text-sm text-slate-400">
                Check back later for upcoming streams and special events
              </p>
            </div>
          </div>
        </div>

        {/* Schedule Info */}
        <div className="mt-12 bg-slate-900 rounded-lg border border-untele/30 p-8 text-center">
          <h2 className="text-2xl font-black mb-4">24/7 Live Content</h2>
          <p className="text-slate-300 mb-6">
            UnTelevised Live features continuous streaming with multiple content
            sources available at all times. Our platform aggregates streams from
            various creators and platforms to provide non-stop entertainment.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-2xl font-black text-blue-500 mb-2">24/7</div>
              <div className="text-slate-300">Always Live</div>
            </div>
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-2xl font-black text-green-500 mb-2">
                Multi-Platform
              </div>
              <div className="text-slate-300">Various Sources</div>
            </div>
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-2xl font-black text-purple-500 mb-2">
                Interactive
              </div>
              <div className="text-slate-300">Live Chat</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchedulePage;
