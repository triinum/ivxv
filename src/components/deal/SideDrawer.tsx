'use client';

import type { EnrichedListing, ListingFilters } from '@/modules/listings';
import { FilterBar } from './FilterBar';
import { ListingList } from './ListingList';
import styles from './SideDrawer.module.css';

interface SideDrawerProps {
  items: EnrichedListing[];
  filters: ListingFilters;
  selectedId: string | null;
  onFiltersChange: (next: ListingFilters) => void;
  onSelect: (id: string) => void;
}

export function SideDrawer({
  items,
  filters,
  selectedId,
  onFiltersChange,
  onSelect,
}: SideDrawerProps) {
  return (
    <aside className={styles.drawer} aria-label="Pakkumiste nimekiri">
      <div className={styles.head}>
        <h2>Deal pipeline</h2>
        <p>Filtreeri MAO, remondi ja skoori järgi</p>
      </div>
      <FilterBar filters={filters} onChange={onFiltersChange} />
      <div className={styles.scroll}>
        <ListingList
          items={items}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      </div>
    </aside>
  );
}
