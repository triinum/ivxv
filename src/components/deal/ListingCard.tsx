'use client';

import { formatAreaSqm, formatEur, rehabLabel } from '@/lib/format';
import type { EnrichedListing } from '@/modules/listings';
import { MetricChip } from '@/components/ui/MetricChip';
import { ScoreBadge } from '@/components/ui/ScoreBadge';
import styles from './ListingCard.module.css';

interface ListingCardProps {
  item: EnrichedListing;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function ListingCard({ item, selected, onSelect }: ListingCardProps) {
  const { listing, flip, score } = item;
  const profitTone = flip.potentialProfitEur >= 0 ? 'good' : 'warn';

  return (
    <button
      type="button"
      className={`${styles.card} ${selected ? styles.selected : ''}`}
      onClick={() => onSelect(listing.id)}
    >
      <div className={styles.top}>
        <div>
          <h3 className={styles.address}>{listing.address}</h3>
          <p className={styles.meta}>
            {listing.asum}, {listing.linn} · {formatAreaSqm(listing.areaSqm)} ·{' '}
            {listing.rooms} tuba · {rehabLabel(listing.rehabLevel)}
          </p>
        </div>
        <ScoreBadge score={score.total} />
      </div>
      <div className={styles.metrics}>
        <MetricChip label="Hind" value={formatEur(listing.askingPriceEur)} />
        <MetricChip label="MAO" value={formatEur(flip.maxAllowableOfferEur)} />
        <MetricChip
          label="Kasum"
          value={formatEur(flip.potentialProfitEur)}
          tone={profitTone}
        />
      </div>
    </button>
  );
}
