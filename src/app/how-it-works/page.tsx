'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import styles from './page.module.css';

type Step = {
  id: number;
  title: string;
  detail: string;
  icon: string;
};

const steps: Step[] = [
  {
    id: 1,
    title: 'Capture Indoor View',
    icon: '📱',
    detail: 'User opens camera mode and aligns the phone with the corridor. NavMe reads visual anchors to understand position indoors.',
  },
  {
    id: 2,
    title: 'Voice Destination Input',
    icon: '🎤',
    detail: 'User speaks destination naturally. Voice intent resolves location and floor context so the route can be generated instantly.',
  },
  {
    id: 3,
    title: 'AR Direction Overlay',
    icon: '🧭',
    detail: 'NavMe overlays directional arrows (straight, left, right) over the live feed while continuously updating as the user walks.',
  },
  {
    id: 4,
    title: 'Safe Arrival & Rerouting',
    icon: '✓',
    detail: 'If the path changes or emergency conditions occur, NavMe reroutes to the safest nearest valid route in real time.',
  },
];

export default function HowItWorksPage() {
  const [visibleIndices, setVisibleIndices] = useState<Set<number>>(new Set());
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const furthestVisibleIndex = visibleIndices.size > 0 ? Math.max(...Array.from(visibleIndices)) : -1;
  const progressPercent = Math.max(0, ((furthestVisibleIndex + 1) / steps.length) * 100);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const newVisible = new Set(visibleIndices);
        entries.forEach((entry) => {
          const index = cardRefs.current.indexOf(entry.target as HTMLElement);
          if (entry.isIntersecting) {
            newVisible.add(index);
          } else {
            newVisible.delete(index);
          }
        });
        setVisibleIndices(newVisible);
      },
      { threshold: 0.2 }
    );

    cardRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [visibleIndices]);

  return (
    <main className={styles.page}>
      <nav className={styles.fixedNav}>
        <div className={styles.navContainer}>
          <Link href="/about-nav" className={styles.brand}>
            NavMe
          </Link>
          <div className={styles.navPills}>
            <Link href="/about-nav" className={styles.navPill}>
              About NavMe
            </Link>
            <span className={`${styles.navPill} ${styles.navPillActive}`}>How It Works</span>
            <Link href="/ar-navigation" className={styles.navPill}>
              Start NavMe
            </Link>
          </div>
        </div>
      </nav>

      <div className={styles.shell}>
        {/* Header */}
        <header className={styles.header}>
          <div className={styles.headerContent}>
            <p className={styles.kicker}>How It Works</p>
            <h1 className={styles.title}>The NavMe Pipeline</h1>
            <p className={styles.subtitle}>
              Discover how indoor navigation comes to life in four seamless steps—from camera capture to real-time AR guidance.
            </p>
            <div className={styles.headerActions}>
              <Link href="/" className={styles.ghostBtn}>
                ← Back Home
              </Link>
              <Link href="/ar-navigation" className={styles.primaryBtn}>
                Start NavMe →
              </Link>
            </div>
          </div>
        </header>

        {/* Progress Bar */}
        <div className={styles.progressContainer}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{
                width: `${progressPercent}%`,
              }}
            />
          </div>
        </div>

        {/* Cards Section */}
        <section className={styles.cardsSection}>
          <div className={styles.cardsGrid}>
            {steps.map((step, idx) => {
              const isVisible = visibleIndices.has(idx);
              return (
                <article
                  key={step.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className={`${styles.card} ${isVisible ? styles.cardVisible : ''}`}
                >
                  <div className={styles.cardInner}>
                    <div className={styles.cardIcon}>{step.icon}</div>
                    <div className={styles.cardNumber}>{step.id}</div>
                    <h3 className={styles.cardTitle}>{step.title}</h3>
                    <p className={styles.cardDescription}>{step.detail}</p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Timeline Indicator */}
          <div className={styles.timeline}>
            {steps.map((step, idx) => (
              <div
                key={step.id}
                className={`${styles.timelineStep} ${visibleIndices.has(idx) ? styles.timelineStepActive : ''}`}
              >
                <div className={styles.timelineMarker} />
                <span className={styles.timelineLabel}>{step.title}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Call to Action */}
        <section className={styles.ctaSection}>
          <div className={styles.ctaCard}>
            <h2 className={styles.ctaTitle}>Ready to Navigate?</h2>
            <p className={styles.ctaText}>
              Experience the future of indoor navigation with NavMe's AI-powered AR guidance system.
            </p>
            <Link href="/ar-navigation" className={styles.ctaButton}>
              Launch AR Navigation
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
