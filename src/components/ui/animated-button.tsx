"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  variant?: "primary" | "outline";
};

export function AnimatedButton({ children, className, variant = "primary", ...props }: Props) {
  return (
    <motion.button
      whileHover={{ y: -2, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className={cn("btn", variant === "primary" ? "btn-primary" : "btn-outline", className)}
      {...props}
    >
      {children}
    </motion.button>
  );
}
