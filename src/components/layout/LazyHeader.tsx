"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/auth/SimpleAuthProvider";
import { LoginButton } from "@/components/auth/LoginButton";
import { User, Settings, LogOut } from "lucide-react";

export function LazyHeader() {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { user, isGuest, isAuthenticated, logout } = useAuth();

  const handleUserMenuClick = () => {
    setShowUserMenu(!showUserMenu);
  };

  return (
    <header className="bg-dark-900 border-b border-dark-700 px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center space-x-2">
          <h1 className="text-xl font-bold text-white">UnTelevised Live</h1>
        </div>

        {/* User menu */}
        <div className="relative">
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={handleUserMenuClick}
                className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-dark-700 hover:bg-dark-600 text-white transition-colors"
              >
                <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user.username?.charAt(0).toUpperCase() ||
                      user.email?.charAt(0).toUpperCase() ||
                      "U"}
                  </span>
                </div>
                <span className="text-sm">
                  {user.username || user.email?.split("@")[0] || "User"}
                </span>
              </button>

              {/* Dropdown menu */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-dark-800 rounded-lg shadow-lg border border-dark-600 py-1 z-50">
                  <div className="px-3 py-2 border-b border-dark-600">
                    <p className="text-sm text-gray-300">{user.email}</p>
                    <p className="text-xs text-gray-500 capitalize">
                      {user.role}
                    </p>
                  </div>

                  <button className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-dark-700 flex items-center space-x-2">
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </button>

                  <button
                    onClick={() => {
                      logout();
                      setShowUserMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-dark-700 flex items-center space-x-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <LoginButton />
            </div>
          )}
        </div>
      </div>

      {/* Click outside to close menu */}
      {showUserMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowUserMenu(false)}
        />
      )}
    </header>
  );
}
