import { formatScore } from '@/lib/format';
import styles from './ScoreBadge.module.css';

interface ScoreBadgeProps {
  score: number;
  size?: 'sm' | 'md';
}

function toneFor(score: number): string {
  if (score >= 70) return styles.high;
  if (score >= 45) return styles.mid;
  return styles.low;
}

export function ScoreBadge({ score, size = 'sm' }: ScoreBadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[size]} ${toneFor(score)}`}>
      {formatScore(score)}
    </span>
  );
}
