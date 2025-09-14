"use client";

import { useState } from "react";
import Link from "next/link";
import { useUser } from "@/stores/user-store";
import { useChat } from "@/stores/chat-store";
import { cn } from "@/lib/utils";
import { Menu, X, MessageCircle, Bell, Search, User } from "lucide-react";

const Header = () => {
  const { state, logout } = useUser();
  const user = state.currentUser;
  const { state: chatState } = useChat();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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

            {/* Simple Auth Integration */}
            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-2">
                  <span className="text-white text-sm">{user.displayName}</span>
                  <Link href="/profile">
                    <button className="p-2 text-gray-400 hover:text-white transition-colors">
                      <User className="w-4 h-4" />
                    </button>
                  </Link>
                  <button
                    onClick={logout}
                    className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded transition-colors"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <Link href="/login">
                  <button className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors">
                    Sign In
                  </button>
                </Link>
              )}
            </div>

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
};

export default Header;
