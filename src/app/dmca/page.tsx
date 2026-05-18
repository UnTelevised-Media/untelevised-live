import { Metadata } from "next";
import { FileText, AlertTriangle, Mail, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "DMCA Policy - UnTelevised Live",
  description:
    "Digital Millennium Copyright Act policy and takedown procedures for UnTelevised Live",
};

const DMCAPage = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black uppercase tracking-widest mb-4">DMCA Policy</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Digital Millennium Copyright Act compliance and takedown procedures
          </p>
        </div>

        {/* Overview */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <div className="flex items-center mb-4">
            <FileText className="w-6 h-6 mr-3 text-blue-500" />
            <h2 className="text-2xl font-black">Copyright Policy</h2>
          </div>
          <p className="text-slate-200 leading-relaxed">
            UnTelevised Live respects the intellectual property rights of others
            and expects our users to do the same. We respond to notices of
            alleged copyright infringement that comply with the Digital
            Millennium Copyright Act (DMCA).
          </p>
        </div>

        {/* DMCA Process */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center mb-4">
              <AlertTriangle className="w-5 h-5 mr-2 text-red-500" />
              <h3 className="text-xl font-black">Filing a DMCA Notice</h3>
            </div>
            <div className="space-y-4 text-slate-200">
              <p className="text-sm">
                If you believe your copyrighted work has been infringed, you may
                submit a DMCA takedown notice containing the following
                information:
              </p>
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">
                  Required Information
                </h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Your physical or electronic signature</li>
                  <li>• Description of the copyrighted work</li>
                  <li>• Location of the infringing material</li>
                  <li>• Your contact information</li>
                  <li>• Statement of good faith belief</li>
                  <li>• Statement of accuracy under penalty of perjury</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center mb-4">
              <Clock className="w-5 h-5 mr-2 text-green-500" />
              <h3 className="text-xl font-black">Our Response Process</h3>
            </div>
            <div className="space-y-4 text-slate-200">
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">Timeline</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Review notice within 24-48 hours</li>
                  <li>• Remove or disable access if valid</li>
                  <li>• Notify the user who posted content</li>
                  <li>• Process counter-notices if received</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-green-400 mb-2">
                  Actions Taken
                </h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Content removal or access blocking</li>
                  <li>• User notification of takedown</li>
                  <li>• Account warnings or restrictions</li>
                  <li>• Repeat offender account termination</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Counter-Notice */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <h2 className="text-2xl font-black mb-4">Counter-Notice Procedure</h2>
          <p className="text-slate-200 mb-4">
            If you believe your content was removed in error, you may file a
            counter-notice. Your counter-notice must include:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3 text-blue-400">
                Required Elements
              </h3>
              <ul className="text-slate-200 text-sm space-y-2">
                <li>• Your physical or electronic signature</li>
                <li>• Identification of removed content and its location</li>
                <li>• Statement under penalty of perjury</li>
                <li>• Consent to jurisdiction of federal court</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-3 text-green-400">Process</h3>
              <ul className="text-slate-200 text-sm space-y-2">
                <li>• We forward counter-notice to complainant</li>
                <li>• 10-14 business day waiting period</li>
                <li>• Content restored if no court action filed</li>
                <li>• Notification sent to all parties</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <div className="flex items-center mb-4">
            <Mail className="w-6 h-6 mr-3 text-purple-500" />
            <h2 className="text-2xl font-black">DMCA Contact Information</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3 text-blue-400">Designated Agent</h3>
              <div className="text-slate-200 text-sm space-y-2">
                <p>
                  <strong>Name:</strong> DMCA Agent
                </p>
                <p>
                  <strong>Email:</strong> dmca@untelevised.live
                </p>
                <p>
                  <strong>Address:</strong> [To be provided]
                </p>
                <p>
                  <strong>Phone:</strong> [To be provided]
                </p>
              </div>
            </div>
            <div>
              <h3 className="font-bold mb-3 text-green-400">
                Submission Methods
              </h3>
              <div className="text-slate-200 text-sm space-y-2">
                <p>
                  <strong>Email:</strong> dmca@untelevised.live
                </p>
                <p>
                  <strong>Subject Line:</strong> &quot;DMCA Takedown
                  Notice&quot; or &quot;DMCA Counter-Notice&quot;
                </p>
                <p>
                  <strong>Format:</strong> Written notice with all required
                  elements
                </p>
                <p>
                  <strong>Response Time:</strong> 24-48 hours
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Important Notes */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 mb-8">
          <h2 className="text-2xl font-black mb-4">Important Information</h2>
          <div className="space-y-4 text-slate-200">
            <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4">
              <h3 className="font-bold text-yellow-400 mb-2">
                Legal Consequences
              </h3>
              <p className="text-sm">
                Filing a false DMCA notice or counter-notice may result in legal
                liability for damages, including costs and attorney fees. Only
                file if you have a good faith belief in your claim.
              </p>
            </div>
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
              <h3 className="font-bold text-blue-400 mb-2">Repeat Offenders</h3>
              <p className="text-sm">
                We maintain a policy of terminating accounts of users who are
                repeat copyright infringers in appropriate circumstances.
              </p>
            </div>
            <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
              <h3 className="font-bold text-green-400 mb-2">Fair Use</h3>
              <p className="text-sm">
                Before filing a DMCA notice, consider whether the use might be
                protected by fair use or other copyright exceptions. We
                encourage resolution of disputes outside the DMCA process when
                possible.
              </p>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-slate-900 rounded-lg border border-untele/30 p-8 text-center">
          <h2 className="text-2xl font-black mb-4">Questions About DMCA?</h2>
          <p className="text-slate-300 mb-6">
            If you have questions about our DMCA policy or need assistance with
            copyright issues, please contact us.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="mailto:dmca@untelevised.live"
              className="bg-untele hover:bg-red-700 text-white px-6 py-3 transition-colors font-black uppercase tracking-widest text-xs"
            >
              Email DMCA Agent
            </a>
            <a
              href="/contact"
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              General Contact
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DMCAPage;
