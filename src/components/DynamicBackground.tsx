'use client';

import styles from './DynamicBackground.module.css';

export function DynamicBackground() {
  return (
    <div className={styles.container}>
      <div className={styles.background} />
      <div className={styles.overlay} />
    </div>
  );
}
