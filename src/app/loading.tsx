import { Tv2 } from "lucide-react";

const Loading = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black gap-6">
      <div className="relative">
        {/* Spinning ring */}
        <div className="w-16 h-16 rounded-full border-2 border-slate-800 border-t-untele animate-spin" />
        {/* Center logo */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-9 h-9 bg-untele/10 border border-untele/30 rounded-lg flex items-center justify-center">
            <Tv2 className="w-5 h-5 text-untele" strokeWidth={2.5} />
          </div>
        </div>
      </div>
      <p className="text-xs text-slate-500 uppercase tracking-widest font-medium animate-pulse">
        Loading…
      </p>
    </div>
  );
};

export default Loading;
