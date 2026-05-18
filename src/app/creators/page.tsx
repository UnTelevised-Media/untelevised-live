import { Metadata } from "next";
import { Users, Video, Calendar, TrendingUp } from "lucide-react";

export const metadata: Metadata = {
  title: "Creators - UnTelevised Live",
  description: "Meet the creators and streamers on UnTelevised Live platform",
};

const CreatorsPage = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black uppercase tracking-widest mb-4">Our Creators</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Discover the talented creators and streamers who make UnTelevised
            Live an amazing platform
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <Users className="w-8 h-8 mx-auto mb-2 text-blue-500" />
            <div className="text-2xl font-black">50+</div>
            <div className="text-slate-300">Active Creators</div>
          </div>
          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <Video className="w-8 h-8 mx-auto mb-2 text-green-500" />
            <div className="text-2xl font-black">1000+</div>
            <div className="text-slate-300">Hours Streamed</div>
          </div>
          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <Calendar className="w-8 h-8 mx-auto mb-2 text-purple-500" />
            <div className="text-2xl font-black">24/7</div>
            <div className="text-slate-300">Live Content</div>
          </div>
          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <TrendingUp className="w-8 h-8 mx-auto mb-2 text-red-500" />
            <div className="text-2xl font-black">Growing</div>
            <div className="text-slate-300">Community</div>
          </div>
        </div>

        {/* Creator Spotlight */}
        <div className="bg-slate-900 rounded-lg border border-untele/30 p-8 text-center">
          <h2 className="text-2xl font-black mb-4">Creator Spotlight</h2>
          <p className="text-slate-300 mb-6">
            We&apos;re building an amazing community of creators. Check back
            soon to see featured streamers and content creators.
          </p>
          <div className="space-y-4">
            <p className="text-sm text-slate-400">
              Are you a creator interested in joining UnTelevised Live?
            </p>
            <a
              href="/submit"
              className="inline-block bg-untele hover:bg-red-700 text-white px-6 py-3 transition-colors font-black uppercase tracking-widest text-xs"
            >
              Submit Your Stream
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatorsPage;
