'use client';

import styles from './ThemeToggle.module.css';

interface ThemeToggleProps {
  theme: 'dark' | 'light';
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={onToggle}
      aria-label="Vaheta teemat"
    >
      {theme === 'dark' ? 'Hele' : 'Tume'}
    </button>
  );
}
