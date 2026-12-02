import styles from './MetricChip.module.css';

type Tone = 'neutral' | 'good' | 'warn' | 'muted';

interface MetricChipProps {
  label: string;
  value: string;
  tone?: Tone;
}

export function MetricChip({
  label,
  value,
  tone = 'neutral',
}: MetricChipProps) {
  return (
    <div className={`${styles.chip} ${styles[tone]}`}>
      <span className={styles.label}>{label}</span>
      <strong className={styles.value}>{value}</strong>
    </div>
  );
}
