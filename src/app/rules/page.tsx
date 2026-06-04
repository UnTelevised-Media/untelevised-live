import { Metadata } from "next";
import { Shield, Users, MessageCircle, AlertTriangle } from "lucide-react";

export const metadata: Metadata = {
  title: "Community Rules - UnTelevised Live",
  description: "Community guidelines and rules for UnTelevised Live platform",
};

const RulesPage = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black uppercase tracking-widest mb-4">Community Rules</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Guidelines to ensure a safe, welcoming, and enjoyable experience for
            everyone on UnTelevised Live
          </p>
        </div>

        {/* Overview */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <div className="flex items-center mb-4">
            <Shield className="w-6 h-6 mr-3 text-blue-500" />
            <h2 className="text-2xl font-black">Our Commitment</h2>
          </div>
          <p className="text-slate-200 leading-relaxed">
            UnTelevised Live is committed to providing a safe and inclusive
            environment for all users. These rules help maintain a positive
            community where everyone can enjoy live content and interact
            respectfully with others.
          </p>
        </div>

        {/* Rules Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Chat Rules */}
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center mb-4">
              <MessageCircle className="w-5 h-5 mr-2 text-green-500" />
              <h3 className="text-xl font-black">Chat Guidelines</h3>
            </div>
            <ul className="space-y-3 text-slate-200">
              <li className="flex items-start">
                <span className="text-green-500 mr-2"></span>
                Be respectful and kind to all community members
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2"></span>
                No harassment, hate speech, or discriminatory language
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2"></span>
                Keep conversations relevant to the stream content
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2"></span>
                No spam, excessive caps, or repetitive messages
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2"></span>
                Respect moderators and follow their instructions
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2"></span>
                No sharing of personal information or doxxing
              </li>
            </ul>
          </div>

          {/* Content Rules */}
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center mb-4">
              <Users className="w-5 h-5 mr-2 text-purple-500" />
              <h3 className="text-xl font-black">Content Standards</h3>
            </div>
            <ul className="space-y-3 text-slate-200">
              <li className="flex items-start">
                <span className="text-purple-500 mr-2"></span>
                Content must comply with platform terms of service
              </li>
              <li className="flex items-start">
                <span className="text-purple-500 mr-2"></span>
                No illegal, harmful, or dangerous content
              </li>
              <li className="flex items-start">
                <span className="text-purple-500 mr-2"></span>
                Respect copyright and intellectual property rights
              </li>
              <li className="flex items-start">
                <span className="text-purple-500 mr-2"></span>
                Age-appropriate content for general audiences
              </li>
              <li className="flex items-start">
                <span className="text-purple-500 mr-2"></span>
                No misleading or false information
              </li>
              <li className="flex items-start">
                <span className="text-purple-500 mr-2"></span>
                Quality content that adds value to the community
              </li>
            </ul>
          </div>
        </div>

        {/* Enforcement */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <div className="flex items-center mb-4">
            <AlertTriangle className="w-6 h-6 mr-3 text-yellow-500" />
            <h2 className="text-2xl font-black">Rule Enforcement</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-yellow-500 font-bold text-lg mb-2">
                Warning
              </div>
              <p className="text-slate-300 text-sm">
                First offense typically results in a warning and explanation
              </p>
            </div>
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-orange-500 font-bold text-lg mb-2">
                Timeout
              </div>
              <p className="text-slate-300 text-sm">
                Temporary restriction from chat or platform features
              </p>
            </div>
            <div className="text-center border border-slate-700 rounded-lg p-4">
              <div className="text-red-500 font-bold text-lg mb-2">Ban</div>
              <p className="text-slate-300 text-sm">
                Permanent removal for severe or repeated violations
              </p>
            </div>
          </div>
        </div>

        {/* Reporting */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <h2 className="text-2xl font-black mb-4">Reporting Violations</h2>
          <p className="text-slate-200 mb-6">
            If you encounter behavior that violates our community rules, please
            report it to our moderation team. We take all reports seriously and
            will investigate promptly.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-2 text-blue-400">How to Report</h3>
              <ul className="text-slate-300 text-sm space-y-1">
                <li> Use the report button in chat</li>
                <li> Contact moderators directly</li>
                <li> Send a message through our contact form</li>
                <li> Email our support team</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-2 text-green-400">What to Include</h3>
              <ul className="text-slate-300 text-sm space-y-1">
                <li> Username of the violator</li>
                <li> Description of the violation</li>
                <li> Screenshots or evidence if available</li>
                <li> Time and date of the incident</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-slate-900 rounded-lg border border-untele/30 p-8 text-center">
          <h2 className="text-2xl font-black mb-4">Questions About Rules?</h2>
          <p className="text-slate-300 mb-6">
            If you have questions about our community rules or need
            clarification, don&apos;t hesitate to reach out.
          </p>
          <a
            href="/contact"
            className="inline-block bg-untele hover:bg-red-700 text-white px-6 py-3 transition-colors font-black uppercase tracking-widest text-xs"
          >
            Contact Support
          </a>
        </div>
      </div>
    </div>
  );
};

export default RulesPage;
