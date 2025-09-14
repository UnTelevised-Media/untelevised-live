"use client";

import { useUser } from "@/stores/user-store";
import Link from "next/link";

const LazyHeader = () => {
  const { state, logout } = useUser();
  const user = state.currentUser;

  return (
    <header className="bg-dark-900 border-b border-dark-700 px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center space-x-2">
          <h1 className="text-xl font-bold text-white">UnTelevised Live</h1>
        </div>

        {/* Simple Auth Integration */}
        <div className="flex items-center space-x-4">
          {user ? (
            <div className="flex items-center space-x-2">
              <span className="text-white text-sm">{user.displayName}</span>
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
      </div>
    </header>
  );
};

export default LazyHeader;
