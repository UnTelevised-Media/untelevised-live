import { Metadata } from "next";
import { Shield, Eye, Lock, Database } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy - UnTelevised Live",
  description: "Privacy policy and data protection information for UnTelevised Live",
};

const PrivacyPage = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black uppercase tracking-widest mb-4">Privacy Policy</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Your privacy is important to us. This policy explains how we collect, use, and protect your information.
          </p>
          <p className="text-slate-400 text-sm mt-4">
            Last updated: {new Date().toLocaleDateString()}
          </p>
        </div>

        {/* Overview */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <div className="flex items-center mb-4">
            <Shield className="w-6 h-6 mr-3 text-blue-500" />
            <h2 className="text-2xl font-black">Our Commitment to Privacy</h2>
          </div>
          <p className="text-slate-200 leading-relaxed">
            UnTelevised Live is committed to protecting your privacy and ensuring the security of your personal information. 
            We believe in transparency about how we collect, use, and share information about you.
          </p>
        </div>

        {/* Information Collection */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center mb-4">
              <Database className="w-5 h-5 mr-2 text-green-500" />
              <h3 className="text-xl font-black">Information We Collect</h3>
            </div>
            <div className="space-y-4 text-slate-200">
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">Account Information</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Username and display name</li>
                  <li>• Email address (optional)</li>
                  <li>• Profile preferences</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-green-400 mb-2">Usage Data</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Pages visited and features used</li>
                  <li>• Chat messages and interactions</li>
                  <li>• Viewing preferences and history</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-purple-400 mb-2">Technical Data</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• IP address and location data</li>
                  <li>• Browser and device information</li>
                  <li>• Performance and error logs</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center mb-4">
              <Eye className="w-5 h-5 mr-2 text-purple-500" />
              <h3 className="text-xl font-black">How We Use Information</h3>
            </div>
            <div className="space-y-4 text-slate-200">
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">Service Provision</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Provide and maintain our services</li>
                  <li>• Personalize your experience</li>
                  <li>• Enable chat and community features</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-green-400 mb-2">Communication</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Send important service updates</li>
                  <li>• Respond to support requests</li>
                  <li>• Notify about policy changes</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-purple-400 mb-2">Improvement</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Analyze usage patterns</li>
                  <li>• Fix bugs and improve performance</li>
                  <li>• Develop new features</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Data Protection */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <div className="flex items-center mb-4">
            <Lock className="w-6 h-6 mr-3 text-yellow-500" />
            <h2 className="text-2xl font-black">Data Protection & Security</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3 text-blue-400">Security Measures</h3>
              <ul className="text-slate-200 text-sm space-y-2">
                <li>• Encryption of data in transit and at rest</li>
                <li>• Regular security audits and updates</li>
                <li>• Access controls and authentication</li>
                <li>• Secure hosting on Cloudflare infrastructure</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-3 text-green-400">Data Retention</h3>
              <ul className="text-slate-200 text-sm space-y-2">
                <li>• Account data: Until account deletion</li>
                <li>• Chat messages: 30 days maximum</li>
                <li>• Usage logs: 90 days maximum</li>
                <li>• Analytics data: Anonymized after 1 year</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Your Rights */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <h2 className="text-2xl font-black mb-6">Your Privacy Rights</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-blue-400 mb-2">Access & Control</h3>
                <p className="text-slate-200 text-sm">
                  You can access, update, or delete your account information at any time through your profile settings.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-green-400 mb-2">Data Portability</h3>
                <p className="text-slate-200 text-sm">
                  Request a copy of your data in a machine-readable format by contacting our support team.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-purple-400 mb-2">Opt-Out</h3>
                <p className="text-slate-200 text-sm">
                  You can opt out of non-essential data collection and marketing communications at any time.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-red-400 mb-2">Account Deletion</h3>
                <p className="text-slate-200 text-sm">
                  Delete your account and associated data permanently through your account settings or by contacting support.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Cookies & Tracking */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <h2 className="text-2xl font-black mb-4">Cookies & Tracking</h2>
          <p className="text-slate-200 mb-4">
            We use cookies and similar technologies to enhance your experience and analyze usage patterns.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-blue-500 font-bold mb-2">Essential</div>
              <p className="text-slate-300 text-sm">Required for basic functionality</p>
            </div>
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-green-500 font-bold mb-2">Analytics</div>
              <p className="text-slate-300 text-sm">Help us improve our services</p>
            </div>
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-purple-500 font-bold mb-2">Preferences</div>
              <p className="text-slate-300 text-sm">Remember your settings</p>
            </div>
          </div>
          <p className="text-slate-300 text-sm mt-4">
            Learn more about our cookie usage in our <a href="/cookies" className="text-blue-400 hover:underline">Cookie Policy</a>.
          </p>
        </div>

        {/* Contact */}
        <div className="bg-slate-900 rounded-lg border border-untele/30 p-8 text-center">
          <h2 className="text-2xl font-black mb-4">Questions About Privacy?</h2>
          <p className="text-slate-300 mb-6">
            If you have questions about this privacy policy or how we handle your data, please contact us.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/contact"
              className="bg-untele hover:bg-red-700 text-white px-6 py-3 transition-colors font-black uppercase tracking-widest text-xs"
            >
              Contact Us
            </a>
            <a
              href="mailto:privacy@untelevised.live"
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Email Privacy Team
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPage;
