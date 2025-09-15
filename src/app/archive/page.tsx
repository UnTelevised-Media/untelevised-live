import { Metadata } from "next";
import { Archive, Video, Calendar, Search } from "lucide-react";

export const metadata: Metadata = {
  title: "Archive - UnTelevised Live",
  description: "Browse archived streams and past content on UnTelevised Live",
};

const ArchivePage = () => {
  return (
    <div className="min-h-screen bg-dark-900 text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Stream Archive</h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Browse past streams and archived content from UnTelevised Live
          </p>
        </div>

        {/* Search and Filters */}
        <div className="bg-dark-800 rounded-lg p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search archived streams..."
                  className="w-full pl-10 pr-4 py-2 bg-dark-700 border border-dark-600 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select className="px-4 py-2 bg-dark-700 border border-dark-600 rounded-lg focus:outline-none focus:border-blue-500">
                <option>All Categories</option>
                <option>Gaming</option>
                <option>Talk Shows</option>
                <option>Music</option>
                <option>Events</option>
              </select>
              <select className="px-4 py-2 bg-dark-700 border border-dark-600 rounded-lg focus:outline-none focus:border-blue-500">
                <option>All Time</option>
                <option>This Week</option>
                <option>This Month</option>
                <option>This Year</option>
              </select>
            </div>
          </div>
        </div>

        {/* Archive Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Archives */}
          <div className="lg:col-span-2">
            <h2 className="text-xl font-bold mb-6 flex items-center">
              <Video className="w-5 h-5 mr-2" />
              Recent Archives
            </h2>
            <div className="space-y-6">
              {/* Placeholder for archived content */}
              <div className="bg-dark-800 rounded-lg p-6 text-center">
                <Archive className="w-16 h-16 mx-auto mb-4 text-gray-500" />
                <h3 className="text-lg font-semibold mb-2">No Archives Available</h3>
                <p className="text-gray-400 mb-4">
                  Stream archives will appear here once content has been recorded and processed.
                </p>
                <p className="text-sm text-gray-500">
                  Check back later for archived streams and highlights.
                </p>
              </div>
            </div>
          </div>

          {/* Archive Stats */}
          <div className="space-y-6">
            <div className="bg-dark-800 rounded-lg p-6">
              <h3 className="text-lg font-bold mb-4 flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Archive Stats
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-400">Total Archives</span>
                  <span className="font-semibold">0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Hours Archived</span>
                  <span className="font-semibold">0h</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Most Popular</span>
                  <span className="font-semibold">-</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Latest Archive</span>
                  <span className="font-semibold">-</span>
                </div>
              </div>
            </div>

            <div className="bg-dark-800 rounded-lg p-6">
              <h3 className="text-lg font-bold mb-4">Categories</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Gaming</span>
                  <span>0</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Talk Shows</span>
                  <span>0</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Music</span>
                  <span>0</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Events</span>
                  <span>0</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Archive Info */}
        <div className="mt-12 bg-dark-800 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Stream Archiving</h2>
          <p className="text-gray-400 mb-6">
            UnTelevised Live automatically archives select streams for later viewing. 
            Archives are processed and made available shortly after streams end.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="text-center">
              <div className="text-lg font-bold text-blue-500 mb-2">Auto-Archive</div>
              <div className="text-gray-400 text-sm">Selected streams saved automatically</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-500 mb-2">HD Quality</div>
              <div className="text-gray-400 text-sm">High-definition archived content</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-purple-500 mb-2">Searchable</div>
              <div className="text-gray-400 text-sm">Easy to find and browse</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArchivePage;
