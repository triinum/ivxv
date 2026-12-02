'use client';

import { formatAreaSqm, formatEur, rehabLabel } from '@/lib/format';
import type { EnrichedListing } from '@/modules/listings';
import { MetricChip } from '@/components/ui/MetricChip';
import { ScoreBadge } from '@/components/ui/ScoreBadge';
import styles from './DetailPanel.module.css';

interface DetailPanelProps {
  item: EnrichedListing | null;
  onClose: () => void;
}

export function DetailPanel({ item, onClose }: DetailPanelProps) {
  if (!item) return null;

  const { listing, flip, score } = item;
  const profitTone = flip.potentialProfitEur >= 0 ? 'good' : 'warn';

  return (
    <aside className={styles.panel} aria-label="Objekti detailid">
      <div className={styles.head}>
        <div>
          <p className={styles.kicker}>Valitud objekt</p>
          <h2>{listing.address}</h2>
          <p className={styles.sub}>
            {listing.asum}, {listing.linn} · {listing.maakond}
          </p>
        </div>
        <div className={styles.headActions}>
          <ScoreBadge score={score.total} size="md" />
          <button type="button" className={styles.close} onClick={onClose}>
            Sulge
          </button>
        </div>
      </div>

      <div className={styles.grid}>
        <MetricChip label="Küsimishind" value={formatEur(listing.askingPriceEur)} />
        <MetricChip label="MAO" value={formatEur(flip.maxAllowableOfferEur)} />
        <MetricChip
          label="Potentsiaalne kasum"
          value={formatEur(flip.potentialProfitEur)}
          tone={profitTone}
        />
        <MetricChip label="ARV" value={formatEur(flip.arvEur)} />
        <MetricChip label="Remont" value={formatEur(flip.totalRehabEur)} />
        <MetricChip
          label="Holding + sulgemine"
          value={formatEur(flip.holdingAndClosingCostsEur)}
        />
        <MetricChip label="ROI" value={`${flip.roiPercent}%`} tone="muted" />
        <MetricChip
          label="Pind / toad"
          value={`${formatAreaSqm(listing.areaSqm)} · ${listing.rooms}`}
        />
        <MetricChip label="Remondi tase" value={rehabLabel(listing.rehabLevel)} />
      </div>

      <div className={styles.scoreBlock}>
        <h3>Skoori jaotus</h3>
        <ul>
          <li>
            <span>Kasumipotentsiaal</span>
            <strong>{score.profitPotential.toFixed(0)}</strong>
          </li>
          <li>
            <span>Likviidsus</span>
            <strong>{score.liquidity.toFixed(0)}</strong>
          </li>
          <li>
            <span>Müüja motivatsioon</span>
            <strong>{score.sellerMotivation.toFixed(0)}</strong>
          </li>
        </ul>
      </div>

      <p className={styles.blurb}>{listing.description}</p>
      <a className={styles.cta} href={`#deal-${listing.id}`}>
        Arvuta tehing uuesti
      </a>
    </aside>
  );
}
