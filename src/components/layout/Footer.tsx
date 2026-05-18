"use client";

import Link from "next/link";
import { Github, Twitter, Heart, Tv2, Youtube, Radio } from "lucide-react";

const PLATFORM_LINKS = [
  { href: "/streams", label: "Live Streams" },
  { href: "/creators", label: "Creators" },
  { href: "/schedule", label: "Schedule" },
  { href: "/archive", label: "Archive" },
  { href: "/submit", label: "Submit Stream" },
];

const COMMUNITY_LINKS = [
  { href: "/about", label: "About" },
  { href: "/rules", label: "Community Rules" },
  { href: "/contact", label: "Contact" },
  { href: "/support", label: "Support" },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/dmca", label: "DMCA" },
  { href: "/cookies", label: "Cookie Policy" },
];

const Footer = () => {
  return (
    <footer className="bg-black border-t-4 border-untele mt-auto">


      <div className="max-w-screen-2xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand column */}
          <div className="space-y-5">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-untele flex items-center justify-center shadow-[0_0_16px_theme(colors.untele/30%)]">
                <Tv2 className="w-5 h-5 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <span className="font-black uppercase tracking-widest text-base text-white block leading-none">
                  Un<span className="text-untele">Televised</span>
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest">
                  Live Streaming
                </span>
              </div>
            </Link>

            <p className="text-slate-300 text-sm leading-relaxed">
              Community-first live streaming for the UnTelevised Media network.
              Watch, chat, and connect in real time.
            </p>

            <div className="flex items-center gap-3">
              <a
                href="https://github.com/untelevised"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-700 hover:border-untele transition-all"
                aria-label="GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://twitter.com/untelevised"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-700 hover:border-untele transition-all"
                aria-label="Twitter / X"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href="https://youtube.com/@untelevised"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-700 hover:border-untele transition-all"
                aria-label="YouTube"
              >
                <Youtube className="w-4 h-4" />
              </a>
            </div>

            {/* Live status pill */}
            <div className="inline-flex items-center gap-1.5 bg-untele/10 border border-untele/40 px-3 py-1.5">
              <Radio className="w-3 h-3 text-untele animate-pulse" />
              <span className="text-xs font-black text-untele uppercase tracking-widest">
                Streaming 24/7
              </span>
            </div>
          </div>

          {/* Platform */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-untele uppercase tracking-widest">
              Platform
            </h3>
            <ul className="space-y-2.5">
              {PLATFORM_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-slate-300 hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Community */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-untele uppercase tracking-widest">
              Community
            </h3>
            <ul className="space-y-2.5">
              {COMMUNITY_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-slate-300 hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-untele uppercase tracking-widest">
              Legal
            </h3>
            <ul className="space-y-2.5">
              {LEGAL_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-slate-300 hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} UnTelevised Media. All rights reserved.
          </p>
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span>Made with</span>
            <Heart className="w-3 h-3 text-untele fill-untele" />
            <span>by the UnTelevised team</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
