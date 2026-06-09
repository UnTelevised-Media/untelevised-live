"use client";

import { useState, useEffect, Fragment } from "react";
import Link from "next/link";
import { useUser } from "@/stores/user-store";
import { useChat } from "@/stores/chat-store";
import { cn } from "@/lib/utils";
import {
  Menu,
  X,
  User,
  LogOut,
  ChevronDown,
  Flame,
  Music,
  BookOpen,
  LayoutDashboard,
  MonitorPlay,
  CalendarDays,
  ShieldAlert,
  LibraryBig,
} from "lucide-react";
import Socials from "./Socials";

// -- Typed nav items ------------------------------------------------------------

type SpecialLink = {
  kind: "special";
  href: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  hover: string;
  external?: boolean;
};

type PlainLink = {
  kind: "plain";
  href: string;
  label: string;
  external?: boolean;
};

type NavItem = SpecialLink | PlainLink;

const NAV: NavItem[] = [
  {
    kind: "special",
    href: "https://www.untelevised.media/",
    label: "Breaking News",
    icon: <Flame className="h-3.5 w-3.5 animate-pulse" />,
    color: "text-untele",
    hover: "hover:bg-untele/10",
    external: true,
  },
  {
    kind: "special",
    href: "https://www.untelevised.media/bookstore",
    label: "Bookstore",
    icon: <BookOpen className="h-3.5 w-3.5" />,
    color: "text-amber-400",
    hover: "hover:bg-amber-400/10",
  },
  {
    kind: "special",
    href: "https://radio.untelevised.live",
    label: "Radio",
    icon: <Music className="h-3.5 w-3.5 animate-pulse" />,
    color: "text-blue-400",
    hover: "hover:bg-blue-400/10",
    external: true,
  },
  { kind: "plain", href: "https://www.untelevised.media/staff/", label: "Creators", external: true },
  { kind: "plain", href: "/schedule", label: "Schedule" },
  { kind: "plain", href: "/archive", label: "Archive" },
  { kind: "plain", href: "/submit", label: "Submit" },
  { kind: "plain", href: "/about", label: "About" },
];

// -- Sub-components -------------------------------------------------------------

const DesktopSpecialLink = ({ item }: { item: SpecialLink }) => {
  return (
    <Link
      href={item.href}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noopener noreferrer" : undefined}
      className={cn(
        "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors duration-150 border border-transparent",
        item.color,
        item.hover,
      )}
    >
      {item.icon}
      {item.label}
    </Link>
  );
};

const DesktopPlainLink = ({ item }: { item: PlainLink }) => {
  return (
    <Link
      href={item.href}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noopener noreferrer" : undefined}
      className="group relative px-3 py-1.5 text-sm text-slate-200 hover:text-white hover:bg-slate-900 rounded-lg transition-all"
    >
      {item.label}
      <span className="absolute -bottom-0.5 left-3 right-3 h-px w-0 bg-untele transition-all duration-200 group-hover:w-[calc(100%-1.5rem)]" />
    </Link>
  );
};

const MobileSpecialLink = ({
  item,
  onClose,
}: {
  item: SpecialLink;
  onClose: () => void;
}) => {
  return (
    <Link
      href={item.href}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noopener noreferrer" : undefined}
      onClick={onClose}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150",
        item.color,
        item.hover,
      )}
    >
      <span className="shrink-0">{item.icon}</span>
      <span className="text-sm font-semibold">{item.label}</span>
      {item.external && (
        <span className="ml-auto text-[10px] font-bold uppercase tracking-widest opacity-50">
          ?
        </span>
      )}
    </Link>
  );
};

const MobilePlainLink = ({
  item,
  onClose,
}: {
  item: PlainLink;
  onClose: () => void;
}) => {
  return (
    <Link
      href={item.href}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noopener noreferrer" : undefined}
      onClick={onClose}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:text-white hover:bg-slate-900 transition-all"
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-untele" />
      {item.label}
    </Link>
  );
};

// -- Main component -------------------------------------------------------------

const ADMIN_LINKS: { href: string; label: string; icon: React.ReactNode; permission: string }[] = [
  { href: "/admin",                label: "Dashboard",      icon: <LayoutDashboard className="w-3.5 h-3.5" />, permission: "admin.access" },
  { href: "/admin/video",          label: "Video Controls", icon: <MonitorPlay     className="w-3.5 h-3.5" />, permission: "video.mode.switch" },
  { href: "/admin/media-library",  label: "Media Libraries", icon: <LibraryBig      className="w-3.5 h-3.5" />, permission: "video.mode.switch" },
  { href: "/admin/schedule",       label: "Schedule",       icon: <CalendarDays    className="w-3.5 h-3.5" />, permission: "settings.manage" },
  { href: "/moderation",           label: "Moderation",     icon: <ShieldAlert     className="w-3.5 h-3.5" />, permission: "moderation.log.view" },
];

const Header = ({ logoSlot }: { logoSlot: React.ReactNode }) => {
  const { state, logout, hasPermission } = useUser();
  const user = state.currentUser;
  const { state: chatState } = useChat();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let rafId: number;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => setIsScrolled(window.scrollY > 20));
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const closeMenu = () => setIsMobileMenuOpen(false);
  const specialItems = NAV.filter(
    (n): n is SpecialLink => n.kind === "special",
  );
  const plainItems = NAV.filter((n): n is PlainLink => n.kind === "plain");

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-all duration-300",
        isScrolled
          ? "border-b border-untele/20 bg-slate-950/98 shadow-2xl backdrop-blur-md"
          : "border-b border-slate-800 bg-slate-950/95 backdrop-blur-md",
      )}
    >
      {/* accent bar */}
      <div className="h-0.5 bg-gradient-to-r from-untele via-untele/50 to-transparent" />

      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          {logoSlot}

          {/* Desktop nav */}
          <nav
            className="hidden lg:flex items-center gap-1"
            aria-label="Main navigation"
          >
            {NAV.map((item) =>
              item.kind === "special" ? (
                <DesktopSpecialLink key={item.href} item={item} />
              ) : (
                <Fragment key={item.href}>
                  {item === plainItems[0] && (
                    <span className="mx-1 h-4 w-px bg-slate-800" />
                  )}
                  <DesktopPlainLink item={item} />
                </Fragment>
              ),
            )}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Auth */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-all"
                >
                  <div className="w-6 h-6 rounded-full bg-untele/20 border border-untele/40 flex items-center justify-center">
                    <span className="text-untele text-xs font-bold">
                      {user.displayName?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="text-sm text-white hidden sm:block max-w-24 truncate">
                    {user.displayName}
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 text-slate-400 transition-transform",
                      isUserMenuOpen && "rotate-180",
                    )}
                  />
                </button>

                {isUserMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsUserMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-full mt-1.5 w-52 bg-slate-950 border border-slate-700 shadow-2xl z-20 overflow-hidden">
                      {(() => {
                        const visibleLinks = ADMIN_LINKS.filter(l => hasPermission(l.permission));
                        if (visibleLinks.length === 0) { return null; }
                        return (
                          <>
                            <p className="px-3 pt-2.5 pb-1 text-[10px] font-black uppercase tracking-widest text-untele/70">
                              Admin
                            </p>
                            {visibleLinks.map((link) => (
                              <Link
                                key={link.href}
                                href={link.href}
                                className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-900 transition-colors"
                                onClick={() => setIsUserMenuOpen(false)}
                              >
                                {link.icon}
                                {link.label}
                              </Link>
                            ))}
                            <div className="border-t border-slate-800 my-1" />
                          </>
                        );
                      })()}
                      <Link
                        href="/profile"
                        className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-slate-200 hover:text-white hover:bg-slate-900 transition-colors"
                        onClick={() => setIsUserMenuOpen(false)}
                      >
                        <User className="w-3.5 h-3.5" />
                        Profile
                      </Link>
                      <div className="border-t border-slate-800" />
                      <button
                        onClick={() => {
                          logout();
                          setIsUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-untele hover:bg-untele/10 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                <Link href="/login">
                  <button className="px-3 py-1.5 bg-untele hover:bg-red-700 text-white text-xs font-black uppercase tracking-widest transition-all">
                    Sign In
                  </button>
                </Link>
                <div className="hidden lg:flex">
                  <Socials />
                </div>
              </>
            )}

            {/* Mobile toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-all"
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-slate-950">
          <div className="flex flex-col p-4">
            <p className="mb-2 px-3 text-[10px] font-black uppercase tracking-widest text-slate-500">
              Featured
            </p>
            <div className="mb-4 flex flex-col gap-1">
              {specialItems.map((item) => (
                <MobileSpecialLink
                  key={item.href}
                  item={item}
                  onClose={closeMenu}
                />
              ))}
            </div>

            <p className="mb-2 px-3 text-[10px] font-black uppercase tracking-widest text-slate-500">
              Navigate
            </p>
            <div className="flex flex-col gap-1">
              {plainItems.map((item) => (
                <MobilePlainLink
                  key={item.href}
                  item={item}
                  onClose={closeMenu}
                />
              ))}
            </div>

            {(() => {
              const visibleLinks = ADMIN_LINKS.filter(l => hasPermission(l.permission));
              if (visibleLinks.length === 0) { return null; }
              return (
                <div className="mt-4 border-t border-slate-800 pt-4">
                  <p className="mb-2 px-3 text-[10px] font-black uppercase tracking-widest text-untele/70">
                    Admin
                  </p>
                  <div className="flex flex-col gap-1">
                    {visibleLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={closeMenu}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-900 transition-all"
                      >
                        {link.icon}
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="mt-4 border-t border-slate-800 pt-4">
              <p className="mb-2 px-3 text-[10px] font-black uppercase tracking-widest text-slate-500">
                Follow Us
              </p>
              <div className="px-3">
                <Socials />
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
