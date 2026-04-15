"use client";

import { motion } from "framer-motion";
import { Navigation } from "lucide-react";

export function AROverlay({ steps }: { steps: Array<{ x: number; y: number; label: string }> }) {
  return (
    <div
      className="glass overflow-hidden relative"
      style={{
        height: "500px",
        width: "100%",
        borderRadius: "24px",
        background:
          "linear-gradient(180deg, rgba(85, 107, 47, 0.4), rgba(26, 28, 24, 0.8)), url('https://images.unsplash.com/photo-1517502884422-41eaead171d4?auto=format&fit=crop&w=1600&q=80') center/cover",
      }}
    >
      {/* Simulation Overlay Effect */}
      <div className="absolute inset-0 pointer-events-none border-[12px] border-white/10 rounded-[24px]" />
      <div className="absolute top-6 left-6 flex items-center gap-2 px-3 py-1.5 bg-red-500/20 rounded-full border border-red-500/30">
          <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
          <span className="text-[10px] font-bold text-red-100 uppercase tracking-widest leading-none">Live Simulation</span>
      </div>

      <div className="absolute bottom-6 left-6 text-white/40 text-[9px] font-bold uppercase tracking-[0.4em]">
         Spatial Grid Calibration v4.0.2
      </div>

      {steps.map((step, index) => (
        <motion.div
          key={`${step.label}-${index}`}
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ 
            duration: 0.8,
            delay: index * 0.15,
            ease: [0.16, 1, 0.3, 1]
          }}
          style={{
            position: "absolute",
            left: `${step.x}%`,
            top: `${step.y}%`,
            transform: "translate(-50%, -50%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "8px",
          }}
        >
          {/* AR Waypoint Pin */}
          <div className="relative">
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.8, 0.4] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-[-10px] bg-primary/30 rounded-full blur-md"
            />
            <div className="w-6 h-6 bg-primary rounded-full border-2 border-white shadow-lg flex items-center justify-center relative z-10">
               <Navigation className="w-3 h-3 text-white" />
            </div>
          </div>
          
          <div className="glass-pill !py-1 !px-2.5 !bg-black/40 !border-white/10 backdrop-blur-md">
            <span className="text-[10px] font-bold text-white uppercase tracking-wider">{step.label}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
