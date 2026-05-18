import { Metadata } from "next";
import { Mail, MessageCircle, Phone, MapPin, Clock, Send } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us - UnTelevised Live",
  description: "Get in touch with the UnTelevised Live team",
};

const ContactPage = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black uppercase tracking-widest mb-4">Contact Us</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Have questions, feedback, or need support? We&apos;re here to help
            and would love to hear from you.
          </p>
        </div>

        {/* Contact Methods */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <Mail className="w-8 h-8 mx-auto mb-3 text-blue-500" />
            <h3 className="font-bold mb-2">Email</h3>
            <p className="text-slate-300 text-sm mb-3">
              Send us an email for general inquiries
            </p>
            <a
              href="mailto:contact@untelevised.live"
              className="text-blue-400 hover:text-blue-300 text-sm"
            >
              contact@untelevised.live
            </a>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <MessageCircle className="w-8 h-8 mx-auto mb-3 text-green-500" />
            <h3 className="font-bold mb-2">Live Chat</h3>
            <p className="text-slate-300 text-sm mb-3">
              Chat with our support team
            </p>
            <span className="text-green-400 text-sm">Available 24/7</span>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <Phone className="w-8 h-8 mx-auto mb-3 text-purple-500" />
            <h3 className="font-bold mb-2">Support</h3>
            <p className="text-slate-300 text-sm mb-3">
              Technical support and assistance
            </p>
            <a
              href="mailto:support@untelevised.live"
              className="text-purple-400 hover:text-purple-300 text-sm"
            >
              support@untelevised.live
            </a>
          </div>

          <div className="bg-slate-900 rounded-lg border border-slate-700 hover:border-untele/30 transition-colors p-6 text-center">
            <Clock className="w-8 h-8 mx-auto mb-3 text-yellow-500" />
            <h3 className="font-bold mb-2">Response Time</h3>
            <p className="text-slate-300 text-sm mb-3">
              We typically respond within
            </p>
            <span className="text-yellow-400 text-sm">24 hours</span>
          </div>
        </div>

        {/* Contact Form */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-slate-900 rounded-lg border border-slate-700 p-8">
            <h2 className="text-2xl font-black mb-6 flex items-center">
              <Send className="w-6 h-6 mr-3" />
              Send us a Message
            </h2>
            <form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Name</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60"
                    placeholder="your@email.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Subject
                </label>
                <select className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60">
                  <option>General Inquiry</option>
                  <option>Technical Support</option>
                  <option>Content Submission</option>
                  <option>Partnership</option>
                  <option>Bug Report</option>
                  <option>Feature Request</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Message
                </label>
                <textarea
                  rows={6}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60"
                  placeholder="Tell us how we can help you..."
                />
              </div>

              <button
                type="submit"
                className="w-full bg-untele hover:bg-red-700 text-white py-3 transition-colors font-black uppercase tracking-widest text-xs"
              >
                Send Message
              </button>
            </form>
          </div>

          {/* Contact Info */}
          <div className="space-y-6">
            <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
              <h3 className="text-xl font-black mb-4 flex items-center">
                <MapPin className="w-5 h-5 mr-2" />
                Get in Touch
              </h3>
              <div className="space-y-4 text-slate-200">
                <p>
                  We&apos;re always excited to hear from our community members,
                  content creators, and anyone interested in what we&apos;re
                  building at UnTelevised Live.
                </p>
                <p>
                  Whether you have questions about our platform, want to report
                  an issue, or have suggestions for improvements, we&apos;re
                  here to listen.
                </p>
              </div>
            </div>

            <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
              <h3 className="text-xl font-black mb-4">Frequently Asked</h3>
              <div className="space-y-3">
                <div>
                  <h4 className="font-semibold text-blue-400 mb-1">
                    How do I submit content?
                  </h4>
                  <p className="text-slate-300 text-sm">
                    Visit our{" "}
                    <a href="/submit" className="text-blue-400 hover:underline">
                      Submit page
                    </a>{" "}
                    to add your streams to our platform.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-green-400 mb-1">
                    Technical issues?
                  </h4>
                  <p className="text-slate-300 text-sm">
                    Email support@untelevised.live with details about the
                    problem you&apos;re experiencing.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-purple-400 mb-1">
                    Partnership opportunities?
                  </h4>
                  <p className="text-slate-300 text-sm">
                    We&apos;d love to hear from you! Send us an email with your
                    proposal.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
              <h3 className="text-xl font-black mb-4">Community</h3>
              <p className="text-slate-200 mb-4">
                Join our community and stay updated with the latest news and
                updates.
              </p>
              <div className="space-y-2">
                <a
                  href="#"
                  className="block text-blue-400 hover:text-blue-300 text-sm"
                >
                  Discord Community
                </a>
                <a
                  href="#"
                  className="block text-blue-400 hover:text-blue-300 text-sm"
                >
                  Twitter Updates
                </a>
                <a
                  href="#"
                  className="block text-blue-400 hover:text-blue-300 text-sm"
                >
                  GitHub Repository
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
