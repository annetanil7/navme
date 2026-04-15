'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';
import { Hero3DScene } from './Hero3DScene';

interface HeroSection3DProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function HeroSection3D({
  title,
  subtitle,
  children,
}: HeroSection3DProps) {
  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Real 3D Background */}
      <Hero3DScene />

      {/* Hero Content Overlay */}
      <div className="relative z-10 container-wide px-6 py-32 text-center pointer-events-none">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-4xl mx-auto"
        >
          <div className="mb-6 pointer-events-auto">
            <span className="glass-pill text-[10px] font-bold text-olive uppercase tracking-[0.3em]">
              The Future of Navigation
            </span>
          </div>

          <h1 className="text-6xl md:text-8xl font-bold mb-8 tracking-tight text-main leading-[1.1] pointer-events-auto">
            {title.split(' ').map((word, i) => (
              <span key={i} className={i === 1 ? 'text-gradient' : ''}>
                {word}{' '}
              </span>
            ))}
          </h1>

          <p className="text-xl md:text-2xl text-muted mb-12 max-w-2xl mx-auto leading-relaxed pointer-events-auto">
            {subtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pointer-events-auto">
            {children}
          </div>
        </motion.div>
      </div>

      {/* Gradient Overlay for Fade out */}
      <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-b from-transparent via-transparent to-white/80" />
    </div>
  );
}
