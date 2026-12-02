'use client';

import type { EnrichedListing } from '@/modules/listings';
import { ListingCard } from './ListingCard';
import styles from './ListingList.module.css';

interface ListingListProps {
  items: EnrichedListing[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function ListingList({
  items,
  selectedId,
  onSelect,
}: ListingListProps) {
  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        Filtritele ei vasta ühtegi pakkumist. Lõdvendage skoori või hinna
        piire.
      </div>
    );
  }

  return (
    <div className={styles.list} role="list">
      {items.map((item) => (
        <div key={item.listing.id} role="listitem">
          <ListingCard
            item={item}
            selected={item.listing.id === selectedId}
            onSelect={onSelect}
          />
        </div>
      ))}
    </div>
  );
}
