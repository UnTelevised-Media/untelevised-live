import { Metadata } from "next";
import { FileText, Users, Shield, AlertTriangle } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service - UnTelevised Live",
  description:
    "Terms of service and user agreement for UnTelevised Live platform",
};

const TermsPage = () => {
  return (
    <div className="min-h-screen bg-dark-900 text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Terms of Service</h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Please read these terms carefully before using UnTelevised Live
            platform
          </p>
          <p className="text-gray-500 text-sm mt-4">
            Last updated: {new Date().toLocaleDateString()}
          </p>
        </div>

        {/* Agreement */}
        <div className="bg-dark-800 rounded-lg p-8 mb-8">
          <div className="flex items-center mb-4">
            <FileText className="w-6 h-6 mr-3 text-blue-500" />
            <h2 className="text-2xl font-bold">Agreement to Terms</h2>
          </div>
          <p className="text-gray-300 leading-relaxed">
            By accessing and using UnTelevised Live, you accept and agree to be
            bound by the terms and provision of this agreement. If you do not
            agree to abide by the above, please do not use this service.
          </p>
        </div>

        {/* Service Description */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-dark-800 rounded-lg p-6">
            <div className="flex items-center mb-4">
              <Users className="w-5 h-5 mr-2 text-green-500" />
              <h3 className="text-xl font-bold">Service Description</h3>
            </div>
            <div className="space-y-4 text-gray-300">
              <p className="text-sm">
                UnTelevised Live is a live streaming platform that aggregates
                content from various sources and provides real-time chat and
                community features.
              </p>
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">
                  Platform Features
                </h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Live video streaming aggregation</li>
                  <li>• Real-time chat and community interaction</li>
                  <li>• User accounts and profiles</li>
                  <li>• Content moderation and safety tools</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-dark-800 rounded-lg p-6">
            <div className="flex items-center mb-4">
              <Shield className="w-5 h-5 mr-2 text-purple-500" />
              <h3 className="text-xl font-bold">User Responsibilities</h3>
            </div>
            <div className="space-y-4 text-gray-300">
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">
                  Account Security
                </h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Maintain confidentiality of account credentials</li>
                  <li>• Notify us of unauthorized access</li>
                  <li>• Use accurate and current information</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-green-400 mb-2">
                  Acceptable Use
                </h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Follow community guidelines and rules</li>
                  <li>• Respect other users and content creators</li>
                  <li>• Use the platform for lawful purposes only</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Prohibited Activities */}
        <div className="bg-dark-800 rounded-lg p-8 mb-8">
          <div className="flex items-center mb-4">
            <AlertTriangle className="w-6 h-6 mr-3 text-red-500" />
            <h2 className="text-2xl font-bold">Prohibited Activities</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3 text-red-400">
                Content Violations
              </h3>
              <ul className="text-gray-300 text-sm space-y-2">
                <li>• Posting illegal, harmful, or offensive content</li>
                <li>• Copyright infringement or unauthorized use</li>
                <li>• Harassment, hate speech, or discrimination</li>
                <li>• Spam, misleading, or deceptive content</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-3 text-orange-400">
                Technical Violations
              </h3>
              <ul className="text-gray-300 text-sm space-y-2">
                <li>• Attempting to hack or compromise security</li>
                <li>• Using automated tools or bots</li>
                <li>• Interfering with platform functionality</li>
                <li>• Reverse engineering or unauthorized access</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Intellectual Property */}
        <div className="bg-dark-800 rounded-lg p-8 mb-8">
          <h2 className="text-2xl font-bold mb-4">Intellectual Property</h2>
          <div className="space-y-4 text-gray-300">
            <div>
              <h3 className="font-semibold text-blue-400 mb-2">
                Platform Content
              </h3>
              <p className="text-sm">
                The UnTelevised Live platform, including its design, features,
                and functionality, is owned by us and protected by copyright,
                trademark, and other intellectual property laws.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-green-400 mb-2">
                User Content
              </h3>
              <p className="text-sm">
                You retain ownership of content you submit, but grant us a
                license to use, display, and distribute your content as
                necessary to provide our services.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-purple-400 mb-2">
                Third-Party Content
              </h3>
              <p className="text-sm">
                Aggregated streams and content from third-party platforms remain
                the property of their respective owners and are subject to their
                terms of service.
              </p>
            </div>
          </div>
        </div>

        {/* Disclaimers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-dark-800 rounded-lg p-6">
            <h3 className="text-xl font-bold mb-4">Service Availability</h3>
            <div className="space-y-3 text-gray-300 text-sm">
              <p>
                We strive to provide reliable service but cannot guarantee 100%
                uptime. The service may be temporarily unavailable due to
                maintenance, updates, or technical issues.
              </p>
              <p>
                We reserve the right to modify, suspend, or discontinue any part
                of the service at any time with or without notice.
              </p>
            </div>
          </div>

          <div className="bg-dark-800 rounded-lg p-6">
            <h3 className="text-xl font-bold mb-4">Limitation of Liability</h3>
            <div className="space-y-3 text-gray-300 text-sm">
              <p>
                UnTelevised Live is provided &quot;as is&quot; without
                warranties of any kind. We are not liable for any damages
                arising from your use of the platform.
              </p>
              <p>
                Our liability is limited to the maximum extent permitted by law.
                We are not responsible for third-party content or external
                links.
              </p>
            </div>
          </div>
        </div>

        {/* Termination */}
        <div className="bg-dark-800 rounded-lg p-8 mb-8">
          <h2 className="text-2xl font-bold mb-4">Account Termination</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3 text-blue-400">By You</h3>
              <p className="text-gray-300 text-sm">
                You may terminate your account at any time by contacting support
                or using the account deletion feature in your settings.
              </p>
            </div>
            <div>
              <h3 className="font-bold mb-3 text-red-400">By Us</h3>
              <p className="text-gray-300 text-sm">
                We may suspend or terminate accounts that violate these terms,
                engage in prohibited activities, or pose a risk to our
                community.
              </p>
            </div>
          </div>
        </div>

        {/* Changes to Terms */}
        <div className="bg-dark-800 rounded-lg p-8 mb-8">
          <h2 className="text-2xl font-bold mb-4">Changes to Terms</h2>
          <p className="text-gray-300 mb-4">
            We may update these terms from time to time. We will notify users of
            significant changes through the platform or via email. Continued use
            of the service after changes constitutes acceptance.
          </p>
          <p className="text-gray-400 text-sm">
            For questions about these terms, please{" "}
            <a href="/contact" className="text-blue-400 hover:underline">
              contact us
            </a>
            .
          </p>
        </div>

        {/* Contact */}
        <div className="bg-dark-800 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Questions About Terms?</h2>
          <p className="text-gray-400 mb-6">
            If you have questions about these terms of service, please
            don&apos;t hesitate to contact us.
          </p>
          <a
            href="/contact"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
          >
            Contact Us
          </a>
        </div>
      </div>
    </div>
  );
};

export default TermsPage;
