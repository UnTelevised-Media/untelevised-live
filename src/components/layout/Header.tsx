"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/SimpleAuthProvider";
import { useChat } from "@/stores/chat-store";
import { LoginButton } from "@/components/auth/LoginButton";
import { cn } from "@/lib/utils";
import {
  Menu,
  X,
  User,
  Settings,
  LogOut,
  MessageCircle,
  Bell,
  Search,
} from "lucide-react";

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { state: chatState } = useChat();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className="bg-dark-900 border-b border-dark-700">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">U</span>
            </div>
            <span className="text-xl font-bold text-white">
              UnTelevised Live
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link
              href="/"
              className="text-gray-300 hover:text-white transition-colors"
            >
              Streams
            </Link>
            <Link
              href="/about"
              className="text-gray-300 hover:text-white transition-colors"
            >
              About
            </Link>
            <Link
              href="/community"
              className="text-gray-300 hover:text-white transition-colors"
            >
              Community
            </Link>
          </nav>

          {/* Right side */}
          <div className="flex items-center space-x-4">
            {/* Search */}
            <button className="p-2 text-gray-400 hover:text-white transition-colors">
              <Search className="w-5 h-5" />
            </button>

            {/* Notifications */}
            <button className="relative p-2 text-gray-400 hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
              {chatState.unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {chatState.unreadCount > 9 ? "9+" : chatState.unreadCount}
                </span>
              )}
            </button>

            {/* Chat indicator */}
            <div className="flex items-center space-x-1">
              <MessageCircle
                className={cn(
                  "w-4 h-4",
                  chatState.isConnected ? "text-green-500" : "text-red-500"
                )}
              />
              <span className="text-xs text-gray-400">
                {chatState.isConnected ? "Connected" : "Disconnected"}
              </span>
            </div>

            {/* User menu */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center space-x-2 p-2 rounded-lg hover:bg-dark-800 transition-colors"
                >
                  <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {user?.username?.charAt(0).toUpperCase() ||
                        user?.email?.charAt(0).toUpperCase() ||
                        "U"}
                    </span>
                  </div>
                  <span className="text-white text-sm hidden sm:block">
                    {user?.username || user?.displayName || "User"}
                  </span>
                </button>

                {showUserMenu && (
                  <>
                    <div className="absolute right-0 top-12 w-48 bg-dark-800 rounded-lg shadow-xl border border-dark-600 py-2 z-50">
                      <div className="px-4 py-2 border-b border-dark-600">
                        <p className="text-sm font-medium text-white">
                          {user?.displayName ||
                            user?.username ||
                            user?.email ||
                            "User"}
                        </p>
                        <p className="text-xs text-gray-400 capitalize">
                          {user?.role || "user"}
                        </p>
                      </div>

                      <Link
                        href="/profile"
                        className="flex items-center space-x-2 px-4 py-2 text-gray-300 hover:bg-dark-700 transition-colors"
                      >
                        <User className="w-4 h-4" />
                        <span>Profile</span>
                      </Link>

                      <Link
                        href="/settings"
                        className="flex items-center space-x-2 px-4 py-2 text-gray-300 hover:bg-dark-700 transition-colors"
                      >
                        <Settings className="w-4 h-4" />
                        <span>Settings</span>
                      </Link>

                      <button
                        onClick={logout}
                        className="flex items-center space-x-2 w-full px-4 py-2 text-gray-300 hover:bg-dark-700 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>

                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowUserMenu(false)}
                    />
                  </>
                )}
              </div>
            ) : (
              <LoginButton />
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-dark-700 py-4">
            <nav className="space-y-2">
              <Link
                href="/"
                className="block px-4 py-2 text-gray-300 hover:text-white hover:bg-dark-800 rounded-lg transition-colors"
              >
                Streams
              </Link>
              <Link
                href="/about"
                className="block px-4 py-2 text-gray-300 hover:text-white hover:bg-dark-800 rounded-lg transition-colors"
              >
                About
              </Link>
              <Link
                href="/community"
                className="block px-4 py-2 text-gray-300 hover:text-white hover:bg-dark-800 rounded-lg transition-colors"
              >
                Community
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
