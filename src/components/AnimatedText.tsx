'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './AnimatedText.module.css';

interface AnimatedTextProps {
  children: string;
  className?: string;
  staggerDelay?: number;
  animationType?: 'fade' | 'slideUp' | 'scale' | 'rotate' | 'typewriter' | 'scrollBlur';
  duration?: number;
  delay?: number;
  onComplete?: () => void;
}

export function AnimatedText({
  children,
  className = '',
  staggerDelay = 50,
  animationType = 'fade',
  duration = 800,
  delay = 0,
  onComplete,
}: AnimatedTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [chars, setChars] = useState<Array<{ id: number; char: string; delay: number }> | null>(null);

  useEffect(() => {
    // Generate chars only on client to avoid hydration mismatch
    const generatedChars = children.split('').map((char, index) => ({
      id: index,
      char,
      delay: delay + index * staggerDelay,
    }));
    setChars(generatedChars);

    if (onComplete && animationType !== 'scrollBlur') {
      const timer = setTimeout(onComplete, delay + generatedChars.length * staggerDelay + duration);
      return () => clearTimeout(timer);
    }
  }, [children, staggerDelay, duration, delay, onComplete, animationType]);

  // Scroll blur effect setup
  useEffect(() => {
    if (animationType !== 'scrollBlur' || !containerRef.current) return;

    const handleScroll = () => {
      const element = containerRef.current;
      if (!element) return;

      const rect = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const elementCenter = rect.top + rect.height / 2;
      const distance = Math.abs(elementCenter - viewportHeight / 2);
      const maxDistance = viewportHeight / 2;
      const blurAmount = Math.max(0, (distance / maxDistance) * 10);
      
      element.style.filter = `blur(${blurAmount}px)`;
      element.style.opacity = `${1 - (distance / maxDistance) * 0.3}`;
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [animationType]);

  // Server renders plain text, client hydrates with animation
  if (chars === null) {
    return <div className={className}>{children}</div>;
  }

  if (animationType === 'scrollBlur') {
    return (
      <div 
        ref={containerRef} 
        className={className} 
        style={{ display: 'inline', transition: 'filter 0.1s ease, opacity 0.1s ease' }}
      >
        {children}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={className} style={{ display: 'inline' }}>
      {chars.map((c) => (
        <span
          key={c.id}
          className={`${styles.char} ${styles[animationType]}`}
          style={{
            animationDelay: `${c.delay}ms`,
            animationDuration: `${duration}ms`,
          }}
        >
          {c.char}
        </span>
      ))}
    </div>
  );
}
