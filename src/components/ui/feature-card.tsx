"use client";

import { motion } from "framer-motion";

export function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <motion.article
      className="glass card"
      whileHover={{ y: -6, rotateX: 3, rotateY: -3 }}
      transition={{ type: "spring", stiffness: 180, damping: 16 }}
      style={{ transformStyle: "preserve-3d" }}
    >
      <h3 style={{ marginBottom: "0.4rem" }}>{title}</h3>
      <p className="subtitle">{description}</p>
    </motion.article>
  );
}
