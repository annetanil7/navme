"use client";

import { motion } from "framer-motion";

export function EmergencyAlert({ active, message }: { active: boolean; message: string }) {
  return (
    <motion.section
      className="glass card"
      animate={
        active
          ? {
              borderColor: ["rgba(255,84,112,0.45)", "rgba(255,84,112,1)", "rgba(255,84,112,0.45)"],
            }
          : { borderColor: "rgba(255,255,255,0.24)" }
      }
      transition={{ duration: 1.2, repeat: active ? Infinity : 0 }}
      style={{
        border: "1px solid rgba(255,255,255,0.24)",
        background: active
          ? "linear-gradient(120deg, rgba(255,84,112,0.18), rgba(10,14,30,0.7))"
          : undefined,
      }}
    >
      <h3 style={{ color: active ? "#ff9aad" : "var(--text)" }}>
        {active ? "Emergency Mode Active" : "Emergency Mode Standby"}
      </h3>
      <p className="subtitle" style={{ marginTop: "0.35rem" }}>
        {message}
      </p>
    </motion.section>
  );
}
