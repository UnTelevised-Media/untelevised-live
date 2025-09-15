import { Metadata } from "next";
import { Users, Video, Globe, Heart } from "lucide-react";

export const metadata: Metadata = {
  title: "About - UnTelevised Live",
  description: "Learn about UnTelevised Live platform and our mission",
};

const AboutPage = () => {
  return (
    <div className="min-h-screen bg-dark-900 text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">About UnTelevised Live</h1>
          <p className="text-gray-400 text-lg max-w-3xl mx-auto">
            A unified live streaming platform that brings together content from
            multiple sources to create an engaging, community-driven viewing
            experience.
          </p>
        </div>

        {/* Mission */}
        <div className="bg-dark-800 rounded-lg p-8 mb-12">
          <h2 className="text-2xl font-bold mb-6 text-center">Our Mission</h2>
          <p className="text-gray-300 text-lg leading-relaxed text-center max-w-4xl mx-auto">
            UnTelevised Live aims to revolutionize how people consume live
            content by aggregating streams from various platforms and creators
            into a single, seamless viewing experience. We believe in the power
            of community and real-time interaction to create meaningful
            connections.
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-dark-800 rounded-lg p-6 text-center">
            <Video className="w-12 h-12 mx-auto mb-4 text-blue-500" />
            <h3 className="text-lg font-bold mb-2">Multi-Platform</h3>
            <p className="text-gray-400 text-sm">
              Aggregate content from YouTube, Twitch, and other platforms
            </p>
          </div>
          <div className="bg-dark-800 rounded-lg p-6 text-center">
            <Users className="w-12 h-12 mx-auto mb-4 text-green-500" />
            <h3 className="text-lg font-bold mb-2">Live Chat</h3>
            <p className="text-gray-400 text-sm">
              Real-time chat with moderation and community features
            </p>
          </div>
          <div className="bg-dark-800 rounded-lg p-6 text-center">
            <Globe className="w-12 h-12 mx-auto mb-4 text-purple-500" />
            <h3 className="text-lg font-bold mb-2">Global Reach</h3>
            <p className="text-gray-400 text-sm">
              Connect viewers and creators from around the world
            </p>
          </div>
          <div className="bg-dark-800 rounded-lg p-6 text-center">
            <Heart className="w-12 h-12 mx-auto mb-4 text-red-500" />
            <h3 className="text-lg font-bold mb-2">Community</h3>
            <p className="text-gray-400 text-sm">
              Build lasting connections through shared experiences
            </p>
          </div>
        </div>

        {/* Technology */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <div className="bg-dark-800 rounded-lg p-8">
            <h2 className="text-2xl font-bold mb-6">Technology Stack</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-blue-400 mb-2">Frontend</h3>
                <p className="text-gray-400 text-sm">
                  Built with Next.js, React, and TypeScript for a modern,
                  responsive experience
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-green-400 mb-2">Backend</h3>
                <p className="text-gray-400 text-sm">
                  Powered by Cloudflare Workers and Pages for global edge
                  computing
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-purple-400 mb-2">
                  Real-time
                </h3>
                <p className="text-gray-400 text-sm">
                  WebSocket connections for live chat and real-time updates
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-red-400 mb-2">Video</h3>
                <p className="text-gray-400 text-sm">
                  HLS and DASH streaming with adaptive quality and low latency
                </p>
              </div>
            </div>
          </div>

          <div className="bg-dark-800 rounded-lg p-8">
            <h2 className="text-2xl font-bold mb-6">Platform Features</h2>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                <div>
                  <h3 className="font-semibold mb-1">Stream Aggregation</h3>
                  <p className="text-gray-400 text-sm">
                    Combine multiple streams into unified viewing experiences
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2" />
                <div>
                  <h3 className="font-semibold mb-1">Admin Dashboard</h3>
                  <p className="text-gray-400 text-sm">
                    Comprehensive tools for managing streams and layouts
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full mt-2" />
                <div>
                  <h3 className="font-semibold mb-1">Moderation Tools</h3>
                  <p className="text-gray-400 text-sm">
                    Advanced chat moderation and user management
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-red-500 rounded-full mt-2" />
                <div>
                  <h3 className="font-semibold mb-1">Analytics</h3>
                  <p className="text-gray-400 text-sm">
                    Real-time viewer statistics and engagement metrics
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-dark-800 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Get In Touch</h2>
          <p className="text-gray-400 mb-6">
            Have questions, suggestions, or want to collaborate? We&apos;d love
            to hear from you.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/contact"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Contact Us
            </a>
            <a
              href="/submit"
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Submit Content
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
