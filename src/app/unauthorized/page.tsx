"use client";

import Link from "next/link";
import { Shield, ArrowLeft, Home } from "lucide-react";

const UnauthorizedPage = () => {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center text-white max-w-md mx-4">
        <div className="w-20 h-20 bg-untele/10 border border-untele/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <Shield className="w-10 h-10 text-untele" />
        </div>
        <h1 className="text-3xl font-black uppercase tracking-widest mb-4">Access Denied</h1>
        <p className="text-slate-400 mb-8 text-lg">
          You don&apos;t have permission to access this area. Admin privileges
          are required.
        </p>

        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            If you believe you should have access, please contact an
            administrator.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/"
              className="flex items-center justify-center gap-2 px-6 py-3 bg-untele hover:bg-red-700 text-white transition-colors font-black uppercase tracking-widest text-xs"
            >
              <Home className="w-5 h-5" />
              <span>Go Home</span>
            </Link>

            <button
              onClick={() => window.history.back()}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Go Back</span>
            </button>
          </div>
        </div>

        <div className="mt-8 p-4 bg-slate-950 border border-slate-800 ">
          <h3 className="text-sm font-medium mb-2">Need Admin Access?</h3>
          <p className="text-xs text-slate-400">
            To gain admin access, your account must be configured with admin
            privileges. Contact your system administrator for assistance.
          </p>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
