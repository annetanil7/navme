'use client';

import { useEffect, useRef } from 'react';
import styles from './AnimatedSection.module.css';

interface AnimatedSectionProps {
  children: React.ReactNode;
  className?: string;
  animationType?: 'fadeIn' | 'slideInUp' | 'slideInLeft' | 'slideInRight' | 'slideInDown' | 'scaleUp';
  duration?: number;
  delay?: number;
  triggerOnce?: boolean;
}

export function AnimatedSection({
  children,
  className,
  animationType = 'fadeIn',
  duration = 600,
  delay = 0,
  triggerOnce = true,
}: AnimatedSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const animatedRef = useRef(false);

  useEffect(() => {
    if (!sectionRef.current) return;

    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px',
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && (!triggerOnce || !animatedRef.current)) {
          animatedRef.current = true;
          
          if (sectionRef.current) {
            sectionRef.current.style.animation = `${animationType} ${duration}ms ease-out ${delay}ms forwards`;
            sectionRef.current.classList.add(styles.animated);
          }
        }
      });
    }, observerOptions);

    observer.observe(sectionRef.current);

    return () => observer.disconnect();
  }, [animationType, duration, delay, triggerOnce]);

  const combinedClassName = `${styles.section} ${className || ''}`;

  return (
    <div ref={sectionRef} className={combinedClassName}>
      {children}
    </div>
  );
}
