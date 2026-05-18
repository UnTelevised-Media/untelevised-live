import { Metadata } from "next";
import { Cookie, Settings, Shield, BarChart } from "lucide-react";

export const metadata: Metadata = {
  title: "Cookie Policy - UnTelevised Live",
  description: "Cookie policy and tracking information for UnTelevised Live platform",
};

const CookiesPage = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black uppercase tracking-widest mb-4">Cookie Policy</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Information about how we use cookies and similar technologies on UnTelevised Live
          </p>
          <p className="text-slate-400 text-sm mt-4">
            Last updated: {new Date().toLocaleDateString()}
          </p>
        </div>

        {/* What are Cookies */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <div className="flex items-center mb-4">
            <Cookie className="w-6 h-6 mr-3 text-blue-500" />
            <h2 className="text-2xl font-black">What Are Cookies?</h2>
          </div>
          <p className="text-slate-200 leading-relaxed">
            Cookies are small text files that are stored on your device when you visit our website. 
            They help us provide you with a better experience by remembering your preferences, 
            analyzing how you use our site, and enabling certain functionality.
          </p>
        </div>

        {/* Types of Cookies */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center mb-4">
              <Shield className="w-5 h-5 mr-2 text-green-500" />
              <h3 className="text-xl font-black">Essential Cookies</h3>
            </div>
            <div className="space-y-4 text-slate-200">
              <p className="text-sm">
                These cookies are necessary for the website to function properly and cannot be disabled.
              </p>
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">Purpose</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Authentication and login sessions</li>
                  <li>• Security and fraud prevention</li>
                  <li>• Basic website functionality</li>
                  <li>• Load balancing and performance</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-green-400 mb-2">Duration</h4>
                <p className="text-sm">Session cookies (deleted when browser closes) or up to 30 days</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center mb-4">
              <Settings className="w-5 h-5 mr-2 text-purple-500" />
              <h3 className="text-xl font-black">Preference Cookies</h3>
            </div>
            <div className="space-y-4 text-slate-200">
              <p className="text-sm">
                These cookies remember your choices and preferences to provide a personalized experience.
              </p>
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">Purpose</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Theme and display preferences</li>
                  <li>• Language and region settings</li>
                  <li>• Video quality preferences</li>
                  <li>• Chat and notification settings</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-purple-400 mb-2">Duration</h4>
                <p className="text-sm">Up to 1 year or until you change your preferences</p>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics and Performance */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <div className="flex items-center mb-4">
            <BarChart className="w-6 h-6 mr-3 text-yellow-500" />
            <h2 className="text-2xl font-black">Analytics & Performance Cookies</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3 text-blue-400">Analytics Cookies</h3>
              <p className="text-slate-200 text-sm mb-3">
                Help us understand how visitors interact with our website by collecting and reporting information anonymously.
              </p>
              <ul className="text-slate-200 text-sm space-y-1 ml-4">
                <li>• Page views and user journeys</li>
                <li>• Popular content and features</li>
                <li>• Error tracking and debugging</li>
                <li>• Performance optimization</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-3 text-green-400">Performance Cookies</h3>
              <p className="text-slate-200 text-sm mb-3">
                Collect information about how you use our website to help us improve performance and user experience.
              </p>
              <ul className="text-slate-200 text-sm space-y-1 ml-4">
                <li>• Loading times and speed metrics</li>
                <li>• Feature usage statistics</li>
                <li>• Browser and device information</li>
                <li>• Network performance data</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Third-Party Cookies */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <h2 className="text-2xl font-black mb-4">Third-Party Services</h2>
          <p className="text-slate-200 mb-6">
            We use third-party services that may set their own cookies. These services help us provide 
            better functionality and analyze usage patterns.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-blue-500 font-bold text-lg mb-2">Cloudflare</div>
              <p className="text-slate-300 text-sm">
                Security, performance, and analytics for our platform infrastructure
              </p>
            </div>
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-green-500 font-bold text-lg mb-2">Video Providers</div>
              <p className="text-slate-300 text-sm">
                Embedded content from YouTube, Twitch, and other streaming platforms
              </p>
            </div>
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-purple-500 font-bold text-lg mb-2">Analytics</div>
              <p className="text-slate-300 text-sm">
                Usage analytics and performance monitoring tools
              </p>
            </div>
          </div>
        </div>

        {/* Managing Cookies */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <h2 className="text-2xl font-black mb-4">Managing Your Cookie Preferences</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3 text-blue-400">Browser Settings</h3>
              <p className="text-slate-200 text-sm mb-3">
                You can control cookies through your browser settings. Most browsers allow you to:
              </p>
              <ul className="text-slate-200 text-sm space-y-1 ml-4">
                <li>• View and delete existing cookies</li>
                <li>• Block cookies from specific sites</li>
                <li>• Block third-party cookies</li>
                <li>• Clear cookies when closing browser</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-3 text-green-400">Platform Settings</h3>
              <p className="text-slate-200 text-sm mb-3">
                We provide controls for managing your preferences directly on our platform:
              </p>
              <ul className="text-slate-200 text-sm space-y-1 ml-4">
                <li>• Cookie consent management</li>
                <li>• Analytics opt-out options</li>
                <li>• Preference reset tools</li>
                <li>• Privacy dashboard access</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Cookie Categories */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <h2 className="text-2xl font-black mb-4">Cookie Categories Summary</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-3 px-4">Category</th>
                  <th className="text-left py-3 px-4">Purpose</th>
                  <th className="text-left py-3 px-4">Duration</th>
                  <th className="text-left py-3 px-4">Can Disable?</th>
                </tr>
              </thead>
              <tbody className="text-slate-200">
                <tr className="border-b border-slate-700">
                  <td className="py-3 px-4 font-medium text-green-400">Essential</td>
                  <td className="py-3 px-4">Core functionality</td>
                  <td className="py-3 px-4">Session - 30 days</td>
                  <td className="py-3 px-4 text-red-400">No</td>
                </tr>
                <tr className="border-b border-slate-700">
                  <td className="py-3 px-4 font-medium text-blue-400">Preferences</td>
                  <td className="py-3 px-4">User settings</td>
                  <td className="py-3 px-4">Up to 1 year</td>
                  <td className="py-3 px-4 text-green-400">Yes</td>
                </tr>
                <tr className="border-b border-slate-700">
                  <td className="py-3 px-4 font-medium text-purple-400">Analytics</td>
                  <td className="py-3 px-4">Usage analysis</td>
                  <td className="py-3 px-4">Up to 2 years</td>
                  <td className="py-3 px-4 text-green-400">Yes</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-yellow-400">Performance</td>
                  <td className="py-3 px-4">Site optimization</td>
                  <td className="py-3 px-4">Up to 1 year</td>
                  <td className="py-3 px-4 text-green-400">Yes</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-slate-900 rounded-lg border border-untele/30 p-8 text-center">
          <h2 className="text-2xl font-black mb-4">Questions About Cookies?</h2>
          <p className="text-slate-300 mb-6">
            If you have questions about our use of cookies or need help managing your preferences, please contact us.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/contact"
              className="bg-untele hover:bg-red-700 text-white px-6 py-3 transition-colors font-black uppercase tracking-widest text-xs"
            >
              Contact Us
            </a>
            <a
              href="/privacy"
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookiesPage;
