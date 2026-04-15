'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './page.module.css';

export default function AboutNav() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className={styles.aboutNavPage}>
      <div className={styles.wallpaperLayer} />
      <div className={styles.overlayLayer} />

      {/* Fixed Navigation */}
      <nav className={styles.fixedNav}>
        <div className={styles.navContainer}>
          <div className={styles.brand}>NavMe</div>
          <div className={styles.navPills}>
            <div className={`${styles.navPill} ${styles.navPillActive}`}>
              About NavMe
            </div>
            <Link href="/how-it-works" className={styles.navPill}>
              How It Works
            </Link>
            <Link href="/ar-navigation" className={styles.navPill}>
              Start NavMe
            </Link>
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className={styles.mainContent}>
        <section className={styles.aboutHeader}>
          <h1 className={styles.title}>About NavMe</h1>
          <p className={styles.subtitle}>
            Transforming how people navigate indoor spaces through intelligent AR and voice guidance
          </p>
        </section>

        <section className={styles.aboutGrid}>
          {[
            {
              title: 'AR-Powered Guidance',
              description: 'See turn-by-turn directions overlaid on your camera view, making navigation intuitive and immersive.',
              icon: '📍',
            },
            {
              title: 'Voice-Assisted Navigation',
              description: 'Hands-free operation with natural language commands. Request destinations by voice and receive real-time spoken guidance.',
              icon: '🎙️',
            },
            {
              title: 'Emergency Routing',
              description: 'Intelligent re-routing during emergencies. Users get directed to nearest safe exits with dynamic path updates.',
              icon: '🚨',
            },
          ].map((feature) => (
            <article key={feature.title} className={styles.featureCard}>
              <div className={styles.featureIcon}>{feature.icon}</div>
              <h3 className={styles.featureTitle}>{feature.title}</h3>
              <p className={styles.featureDescription}>{feature.description}</p>
            </article>
          ))}
        </section>

        <section className={styles.ctaSection}>
          <h2>Ready to get started?</h2>
          <p>Experience seamless indoor navigation today</p>
          <div className={styles.ctaButtons}>
            <Link href="/ar-navigation" className={styles.btnPrimary}>
              Start NavMe
            </Link>
            <Link href="/how-it-works" className={styles.btnSecondary}>
              Learn How It Works
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
