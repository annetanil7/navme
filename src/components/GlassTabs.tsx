'use client';

import React from 'react';

interface Tab {
  id: string;
  label: string;
}

interface GlassTabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange?: (id: string) => void;
  onTabChange?: (id: string) => void;
  className?: string;
}

export function GlassTabs({
  tabs,
  activeTab,
  onChange,
  onTabChange,
  className = '',
}: GlassTabsProps) {
  const handleChange = onChange ?? onTabChange ?? (() => undefined);

  return (
    <div className={`glass p-2 inline-flex gap-2 ${className}`}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => handleChange(tab.id)}
            className={`relative px-6 py-2.5 text-sm font-semibold transition-colors duration-300 rounded-lg ${
              isActive ? 'text-white' : 'text-muted hover:text-olive'
            }`}
          >
            {isActive && (
              <span className="absolute inset-0 bg-primary rounded-lg shadow-[0_4px_12px_rgba(85,107,47,0.3)]" />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
