'use client';

import { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import type { EnrichedListing } from '@/modules/listings';
import { formatScore } from '@/lib/format';
import 'leaflet/dist/leaflet.css';
import styles from './DealMap.module.css';

/** Esri hosted canvases — no API key for light demo use. */
const TILES = {
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
  light: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
} as const;

interface DealMapProps {
  items: EnrichedListing[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  theme: 'dark' | 'light';
}

function FitBounds({ items }: { items: EnrichedListing[] }) {
  const map = useMap();

  useEffect(() => {
    if (items.length === 0) return;
    const bounds = L.latLngBounds(
      items.map((item) => [item.listing.lat, item.listing.lng]),
    );
    map.fitBounds(bounds.pad(0.18));
  }, [items, map]);

  return null;
}

function FlyToSelected({
  item,
}: {
  item: EnrichedListing | undefined;
}) {
  const map = useMap();

  useEffect(() => {
    if (!item) return;
    map.flyTo([item.listing.lat, item.listing.lng], 13, { duration: 0.7 });
  }, [item, map]);

  return null;
}

function pinIcon(score: number, selected: boolean): L.DivIcon {
  const weak = score < 45 ? ' is-weak' : '';
  const sel = selected ? ' is-selected' : '';
  return L.divIcon({
    className: 'flip-pin',
    html: `<div class="flip-pin__dot${weak}${sel}">${formatScore(score)}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

export function DealMap({
  items,
  selectedId,
  onSelect,
  theme,
}: DealMapProps) {
  const selected = items.find((item) => item.listing.id === selectedId);
  const tiles = TILES[theme];

  return (
    <div className={styles.wrap}>
      <MapContainer
        center={[59.437, 24.753]}
        zoom={11}
        className={styles.map}
        zoomControl={false}
      >
        <TileLayer attribution={tiles.attribution} url={tiles.url} />
        <FitBounds items={items} />
        <FlyToSelected item={selected} />
        {items.map((item) => (
          <Marker
            key={item.listing.id}
            position={[item.listing.lat, item.listing.lng]}
            icon={pinIcon(item.score.total, item.listing.id === selectedId)}
            eventHandlers={{
              click: () => onSelect(item.listing.id),
            }}
          />
        ))}
      </MapContainer>
    </div>
  );
}
