'use client';

import dynamic from 'next/dynamic';
import type { EnrichedListing } from '@/modules/listings';
import styles from './DealMapLazy.module.css';

const DealMap = dynamic(
  () => import('./DealMap').then((mod) => mod.DealMap),
  {
    ssr: false,
    loading: () => <div className={styles.loading}>Kaardi laadimine…</div>,
  },
);

interface DealMapLazyProps {
  items: EnrichedListing[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  theme: 'dark' | 'light';
}

export function DealMapLazy(props: DealMapLazyProps) {
  return <DealMap {...props} />;
}
