'use client';

import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  hover?: boolean;
}

export function GlassCard({
  children,
  className = '',
  delay: _delay = 0,
  hover = false,
}: GlassCardProps) {
  return (
    <div className={`glass p-8 group cursor-pointer ${hover ? 'hover:shadow-md' : ''} ${className}`}>
      <div className="relative z-10">
        {children}
      </div>
      
      {/* Subtle Inner Glow on Hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-[inherit]" />
    </div>
  );
}
