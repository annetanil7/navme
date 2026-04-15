'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';

export default function Home() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleKnowMore = () => {
    router.push('/about-nav');
  };

  if (!mounted) return null;

  return (
    <div className={styles.introPage}>
      <div className={styles.wallpaperLayer} />
      <div className={styles.overlayLayer} />
      
      <div className={styles.introCard}>
        <div className={styles.kicker}>Welcome to NavMe</div>
        <h1 className={styles.title}>Navigate with Confidence</h1>
        <p className={styles.subtitle}>
          Your intelligent companion for navigating shopping malls and large buildings. 
          Experience seamless AR-powered navigation and voice-guided pathfinding.
        </p>
        <button 
          className={styles.knowMoreButton}
          onClick={handleKnowMore}
        >
          Know More
        </button>
      </div>
    </div>
  );
}
