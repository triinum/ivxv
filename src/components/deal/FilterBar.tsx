'use client';

import type { RehabLevel } from '@/modules/flipping';
import type { ListingFilters } from '@/modules/listings';
import styles from './FilterBar.module.css';

interface FilterBarProps {
  filters: ListingFilters;
  onChange: (next: ListingFilters) => void;
}

const REHAB_OPTIONS: RehabLevel[] = ['light', 'medium', 'full'];

function toggleRehab(
  current: RehabLevel[],
  level: RehabLevel,
): RehabLevel[] {
  if (current.includes(level)) {
    return current.filter((item) => item !== level);
  }
  return [...current, level];
}

export function FilterBar({ filters, onChange }: FilterBarProps) {
  return (
    <div className={styles.bar}>
      <label className={styles.field}>
        <span>Max hind €</span>
        <input
          type="number"
          value={filters.maxPriceEur}
          onChange={(e) =>
            onChange({ ...filters, maxPriceEur: Number(e.target.value) || 0 })
          }
        />
      </label>
      <label className={styles.field}>
        <span>Min m²</span>
        <input
          type="number"
          value={filters.minAreaSqm}
          onChange={(e) =>
            onChange({ ...filters, minAreaSqm: Number(e.target.value) || 0 })
          }
        />
      </label>
      <label className={styles.field}>
        <span>Min toad</span>
        <input
          type="number"
          min={1}
          value={filters.minRooms}
          onChange={(e) =>
            onChange({ ...filters, minRooms: Number(e.target.value) || 1 })
          }
        />
      </label>
      <label className={styles.field}>
        <span>Min skoor</span>
        <input
          type="range"
          min={0}
          max={100}
          value={filters.minScore}
          onChange={(e) =>
            onChange({ ...filters, minScore: Number(e.target.value) })
          }
        />
        <em>{filters.minScore}</em>
      </label>
      <div className={styles.rehab}>
        <span>Remont</span>
        <div className={styles.rehabRow}>
          {REHAB_OPTIONS.map((level) => {
            const active = filters.rehabLevels.includes(level);
            return (
              <button
                key={level}
                type="button"
                className={active ? styles.active : ''}
                onClick={() =>
                  onChange({
                    ...filters,
                    rehabLevels: toggleRehab(filters.rehabLevels, level),
                  })
                }
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
