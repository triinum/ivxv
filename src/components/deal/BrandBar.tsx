'use client';

import { ThemeToggle } from '@/components/ui/ThemeToggle';
import styles from './BrandBar.module.css';

interface BrandBarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  dealCount: number;
}

export function BrandBar({
  theme,
  onToggleTheme,
  dealCount,
}: BrandBarProps) {
  return (
    <header className={styles.bar}>
      <div className={styles.brandBlock}>
        <p className={styles.mark}>FLIPKAART</p>
        <p className={styles.tagline}>
          Eesti korterite flip deal-finder · MAO + skoor
        </p>
      </div>
      <div className={styles.right}>
        <span className={styles.count}>{dealCount} tehingut kaardil</span>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
