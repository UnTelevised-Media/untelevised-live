"use client";

import Link from "next/link";
import { Shield, ArrowLeft, Home } from "lucide-react";

const UnauthorizedPage = () => {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-center text-white max-w-md mx-4">
        <Shield className="w-20 h-20 text-red-400 mx-auto mb-6" />
        <h1 className="text-3xl font-bold mb-4">Access Denied</h1>
        <p className="text-gray-400 mb-8 text-lg">
          You don&apos;t have permission to access this area. Admin privileges
          are required.
        </p>

        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            If you believe you should have access, please contact an
            administrator.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/"
              className="flex items-center justify-center space-x-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
            >
              <Home className="w-5 h-5" />
              <span>Go Home</span>
            </Link>

            <button
              onClick={() => window.history.back()}
              className="flex items-center justify-center space-x-2 px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Go Back</span>
            </button>
          </div>
        </div>

        <div className="mt-8 p-4 bg-gray-800 rounded-lg">
          <h3 className="text-sm font-medium mb-2">Need Admin Access?</h3>
          <p className="text-xs text-gray-400">
            To gain admin access, your account must be configured with admin
            privileges. Contact your system administrator for assistance.
          </p>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
