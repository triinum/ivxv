'use client';

import { useMemo, useState } from 'react';
import {
  DEFAULT_LISTING_FILTERS,
  filterEnrichedListings,
  sortByScoreDesc,
  type EnrichedListing,
  type ListingFilters,
} from '@/modules/listings';
import { BrandBar } from './BrandBar';
import { DealMapLazy } from './DealMapLazy';
import { DetailPanel } from './DetailPanel';
import { SideDrawer } from './SideDrawer';
import styles from './DealWorkspace.module.css';

interface DealWorkspaceProps {
  deals: EnrichedListing[];
}

export function DealWorkspace({ deals: initialDeals }: DealWorkspaceProps) {
  const [deals, setDeals] = useState(initialDeals);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [filters, setFilters] = useState<ListingFilters>(DEFAULT_LISTING_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = useMemo(
    () => sortByScoreDesc(filterEnrichedListings(deals, filters)),
    [deals, filters],
  );

  const selected =
    visible.find((item) => item.listing.id === selectedId) ?? null;

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
  }

  function handleImported(deal: EnrichedListing) {
    setDeals((current) => {
      const without = current.filter(
        (item) => item.listing.id !== deal.listing.id,
      );
      return [deal, ...without];
    });
    setSelectedId(deal.listing.id);
  }

  return (
    <main className={styles.workspace}>
      <DealMapLazy
        items={visible}
        selectedId={selected?.listing.id ?? null}
        onSelect={setSelectedId}
        theme={theme}
      />
      <BrandBar
        theme={theme}
        onToggleTheme={toggleTheme}
        dealCount={visible.length}
      />
      <SideDrawer
        items={visible}
        filters={filters}
        selectedId={selected?.listing.id ?? null}
        onFiltersChange={setFilters}
        onSelect={setSelectedId}
        onImported={handleImported}
      />
      <DetailPanel item={selected} onClose={() => setSelectedId(null)} />
    </main>
  );
}
