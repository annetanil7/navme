"use client";

import { motion } from "framer-motion";

const bars = [16, 24, 36, 42, 30, 20, 34, 26, 38, 18, 30, 22, 28, 14, 20, 25];

export function VoiceWaveform({ active }: { active: boolean }) {
  return (
    <div
      className="glass !p-12 flex items-center justify-center gap-2 min-h-[200px] overflow-hidden relative"
    >
      {/* Background Decor */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 opacity-50" />
      
      <div className="flex items-center justify-center gap-1.5 h-16 relative z-10">
        {bars.map((height, index) => (
          <motion.div
            key={index}
            animate={
              active
                ? { height: [8, height, 10, height * 0.8, 8] }
                : { height: 8, opacity: 0.3 }
            }
            transition={{ 
                duration: 1.2, 
                repeat: Infinity, 
                delay: index * 0.04,
                ease: "easeInOut" 
            }}
            style={{
              width: "4px",
              borderRadius: "999px",
              background: "linear-gradient(180deg, var(--primary), var(--primary-light))",
              boxShadow: active ? "0 0 10px rgba(85, 107, 47, 0.4)" : "none"
            }}
          />
        ))}
      </div>

      {!active && (
        <div className="absolute bottom-6 text-[9px] font-bold text-muted uppercase tracking-[0.4em]">
          Voice Matrix Idle
        </div>
      )}
    </div>
  );
}
