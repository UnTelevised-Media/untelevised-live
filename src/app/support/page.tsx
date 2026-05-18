import { Metadata } from "next";
import {
  HelpCircle,
  Book,
  MessageCircle,
  Search,
  Video,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Support - UnTelevised Live",
  description: "Get help and support for using UnTelevised Live platform",
};

const SupportPage = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black uppercase tracking-widest mb-4">Support Center</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Find answers to common questions and get help with using UnTelevised
            Live
          </p>
        </div>

        {/* Search */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-6 mb-8">
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-300" />
            <input
              type="text"
              placeholder="Search for help articles..."
              className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60 text-lg"
            />
          </div>
        </div>

        {/* Quick Help */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <Video className="w-12 h-12 mx-auto mb-4 text-blue-500" />
            <h3 className="text-lg font-black mb-2">Streaming Issues</h3>
            <p className="text-slate-300 text-sm mb-4">
              Problems with video playback, quality, or buffering
            </p>
            <button className="text-blue-400 hover:text-blue-300 text-sm font-medium">
              Get Help ?
            </button>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <Users className="w-12 h-12 mx-auto mb-4 text-green-500" />
            <h3 className="text-lg font-black mb-2">Chat & Community</h3>
            <p className="text-slate-300 text-sm mb-4">
              Chat features, moderation, and community guidelines
            </p>
            <button className="text-green-400 hover:text-green-300 text-sm font-medium">
              Learn More ?
            </button>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <MessageCircle className="w-12 h-12 mx-auto mb-4 text-purple-500" />
            <h3 className="text-lg font-black mb-2">Account Help</h3>
            <p className="text-slate-300 text-sm mb-4">
              Login issues, profile settings, and account management
            </p>
            <button className="text-purple-400 hover:text-purple-300 text-sm font-medium">
              View Guide ?
            </button>
          </div>
        </div>

        {/* FAQ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-8">
            <h2 className="text-2xl font-black mb-6 flex items-center">
              <HelpCircle className="w-6 h-6 mr-3" />
              Frequently Asked Questions
            </h2>
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-blue-400 mb-2">
                  How do I watch streams?
                </h3>
                <p className="text-slate-200 text-sm">
                  Simply visit our homepage and start watching! No account
                  required for viewing. Streams are available 24/7 with multiple
                  content sources.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-green-400 mb-2">
                  Can I submit my own content?
                </h3>
                <p className="text-slate-200 text-sm">
                  Yes! Visit our{" "}
                  <a href="/submit" className="text-blue-400 hover:underline">
                    Submit page
                  </a>{" "}
                  to add your streams to our platform. We support various
                  streaming platforms.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-purple-400 mb-2">
                  Is chat moderated?
                </h3>
                <p className="text-slate-200 text-sm">
                  Yes, we have active moderation to ensure a safe and welcoming
                  environment. Please follow our{" "}
                  <a href="/rules" className="text-blue-400 hover:underline">
                    community rules
                  </a>
                  .
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-red-400 mb-2">
                  What if I encounter issues?
                </h3>
                <p className="text-slate-200 text-sm">
                  Contact our support team through the{" "}
                  <a href="/contact" className="text-blue-400 hover:underline">
                    contact page
                  </a>
                  or email support@untelevised.live for technical assistance.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 p-8">
            <h2 className="text-2xl font-black mb-6 flex items-center">
              <Book className="w-6 h-6 mr-3" />
              Help Categories
            </h2>
            <div className="space-y-4">
              <div className="border-l-4 border-blue-500 pl-4">
                <h3 className="font-semibold mb-1">Getting Started</h3>
                <p className="text-slate-300 text-sm">
                  Basic guides for new users and platform overview
                </p>
              </div>
              <div className="border-l-4 border-green-500 pl-4">
                <h3 className="font-semibold mb-1">Streaming & Video</h3>
                <p className="text-slate-300 text-sm">
                  Video playback, quality settings, and streaming issues
                </p>
              </div>
              <div className="border-l-4 border-purple-500 pl-4">
                <h3 className="font-semibold mb-1">Chat & Community</h3>
                <p className="text-slate-300 text-sm">
                  Chat features, emotes, moderation, and community guidelines
                </p>
              </div>
              <div className="border-l-4 border-red-500 pl-4">
                <h3 className="font-semibold mb-1">Account & Settings</h3>
                <p className="text-slate-300 text-sm">
                  Profile management, preferences, and account settings
                </p>
              </div>
              <div className="border-l-4 border-yellow-500 pl-4">
                <h3 className="font-semibold mb-1">Technical Issues</h3>
                <p className="text-slate-300 text-sm">
                  Troubleshooting, browser compatibility, and performance
                </p>
              </div>
              <div className="border-l-4 border-pink-500 pl-4">
                <h3 className="font-semibold mb-1">Content Creators</h3>
                <p className="text-slate-300 text-sm">
                  Submitting content, stream requirements, and creator tools
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Support */}
        <div className="bg-slate-900 rounded-lg border border-untele/30 p-8 text-center">
          <h2 className="text-2xl font-black mb-4">Still Need Help?</h2>
          <p className="text-slate-300 mb-6">
            Can&apos;t find what you&apos;re looking for? Our support team is
            here to help you with any questions or issues.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/contact"
              className="bg-untele hover:bg-red-700 text-white px-6 py-3 transition-colors font-black uppercase tracking-widest text-xs"
            >
              Contact Support
            </a>
            <a
              href="mailto:support@untelevised.live"
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Email Us
            </a>
          </div>
          <p className="text-slate-400 text-sm mt-4">
            We typically respond within 24 hours
          </p>
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
