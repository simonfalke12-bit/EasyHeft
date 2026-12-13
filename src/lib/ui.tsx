import type { ReactNode } from 'react';
import type { Place } from './types';

export function Icon({ d, size = 22, stroke = 'currentColor', width = 2.2 }: { d: string; size?: number; stroke?: string; width?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      {d.split('|').map((p, i) => <path key={i} d={p} />)}
    </svg>
  );
}
export const I = {
  book: 'M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z|M9 8h6M9 12h6',
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8|M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  pen: 'M12 20h9|M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  check: 'M20 6L9 17l-5-5',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6L6 18M6 6l12 12',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9|M13.7 21a2 2 0 0 1-3.4 0',
  lock: 'M5 11h14v10H5z|M8 11V7a4 4 0 0 1 8 0v4',
  copy: 'M9 9h11v11H9z|M5 15H4V4h11v1',
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z|M19 10v2a7 7 0 0 1-14 0v-2|M12 19v3',
  stop: 'M7 7h10v10H7z',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z|M19 3v4M17 5h4',
  print: 'M6 9V2h12v7|M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2|M6 14h12v8H6z',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4|M16 17l5-5-5-5|M21 12H9',
};
export const PLACE_ICON: Record<Place, string> = {
  Betrieb: 'M3 18h18M5 18v-3a7 7 0 0 1 14 0v3M10 8V5h4v3',
  Berufsschule: 'M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7M8 11h5',
  'Überbetrieblich': 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6',
  Urlaub: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8|M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  Krank: 'M14 14.8V4.5a2.5 2.5 0 0 0-5 0v10.3a4.5 4.5 0 1 0 5 0z',
};
export function PlaceIcon({ place }: { place: Place }) {
  const abs = place === 'Urlaub' || place === 'Krank';
  return (
    <div className="placeicon" style={{ background: abs ? 'var(--absBg)' : 'var(--iconBg)', color: abs ? 'var(--absFg)' : 'var(--iconFg)' }}>
      <Icon d={PLACE_ICON[place]} />
    </div>
  );
}
export function Chips<T extends string | number>({ items, value, onPick, fill, label }: { items: (T | [T, string])[]; value: T | null | undefined; onPick: (v: T) => void; fill?: boolean; label?: (v: T) => ReactNode }) {
  return (
    <div className={'chips' + (fill ? ' fill' : '')}>
      {items.map((it) => {
        const [v, l]: [T, ReactNode] = Array.isArray(it) ? it : [it, label ? label(it) : String(it)];
        return <button type="button" key={String(v)} className={'chip' + (value === v ? ' on' : '')} aria-pressed={value === v} onClick={() => onPick(v)}>{l}</button>;
      })}
    </div>
  );
}
export function Ring({ value, total }: { value: number; total: number }) {
  const r = 40, c = 2 * Math.PI * r, pct = total ? value / total : 0;
  return (
    <div className="ring" role="img" aria-label={value + ' von ' + total + ' Wochen fertig'}>
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="9" />
        <circle cx="48" cy="48" r={r} fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      </svg>
      <div className="val">{value}/{total}<small>Wochen</small></div>
    </div>
  );
}
