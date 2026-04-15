'use client';

import { useEffect, useState } from 'react';

export function LoadingPage() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Faster progress increments
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 95) return p;
        return p + 20 + Math.random() * 10;
      });
    }, 150); // Reduced from 300ms to 150ms

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-white via-[#f8f7f4] to-[#ebe9e3] flex items-center justify-center overflow-hidden z-50">
      {/* Main content - no motion wrapper for faster rendering */}
      <div className="relative z-10 text-center flex flex-col items-center justify-center gap-6 px-4">
        {/* Simple CSS spinner - no JavaScript animation */}
        <div className="w-12 h-12 border-3 border-[#556b2f]/20 border-t-[#556b2f] rounded-full animate-spin"></div>

        {/* Title */}
        <h1 className="text-2xl md:text-3xl font-bold text-[#2c2c2c]">
          Loading<span className="animate-pulse">...</span>
        </h1>

        {/* Progress bar - pure CSS, no motion library */}
        <div className="w-full max-w-xs">
          <div className="h-1 bg-[#556b2f]/10 rounded-full overflow-hidden border border-[#556b2f]/20">
            <div
              style={{ width: `${progress}%` }}
              className="h-full bg-gradient-to-r from-[#556b2f] to-[#6b8e23] transition-all duration-150"
            />
          </div>
          <p className="text-[#556b2f] text-xs mt-2">{Math.round(progress)}%</p>
        </div>
      </div>
    </div>
  );
}
