import type { SecurityEvent, Severity, TimeRange } from '@/types';
import { DEMO_NOW, HOUR } from '@/data/assets';

export const RANGE_HOURS: Record<TimeRange, number> = { '24h': 24, '7d': 168, '30d': 720 };

export const inRange = (iso: string, range: TimeRange, now = DEMO_NOW) => now - new Date(iso).getTime() <= RANGE_HOURS[range] * HOUR;

export interface Bucket {
  label: string;
  start: number;
  total: number;
  Critical: number;
  High: number;
  Medium: number;
  Low: number;
}

/** Buckets events into hourly (24h), 6-hourly (7d) or daily (30d) bins ending at the demo anchor. */
export function bucketEvents(events: SecurityEvent[], range: TimeRange, now = DEMO_NOW): Bucket[] {
  const size = range === '24h' ? HOUR : range === '7d' ? 6 * HOUR : 24 * HOUR;
  const count = Math.round((RANGE_HOURS[range] * HOUR) / size);
  const start = now - count * size;
  const buckets: Bucket[] = Array.from({ length: count }, (_, i) => {
    const s = start + i * size;
    const d = new Date(s + size);
    const label =
      range === '24h'
        ? `${String(d.getUTCHours()).padStart(2, '0')}:00`
        : range === '7d'
          ? `${d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })} ${String(d.getUTCHours()).padStart(2, '0')}h`
          : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    return { label, start: s, total: 0, Critical: 0, High: 0, Medium: 0, Low: 0 };
  });
  events.forEach((e) => {
    const t = new Date(e.timestamp).getTime();
    if (t < start || t > now) return;
    const idx = Math.min(count - 1, Math.floor((t - start) / size));
    buckets[idx].total++;
    buckets[idx][e.severity]++;
  });
  return buckets;
}

export function countBy<T, K extends string>(items: T[], key: (item: T) => K): Record<K, number> {
  return items.reduce(
    (acc, it) => {
      const k = key(it);
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    },
    {} as Record<K, number>,
  );
}

export const severityCounts = (events: { severity: Severity }[]) => {
  const c = countBy(events, (e) => e.severity);
  return (['Critical', 'High', 'Medium', 'Low'] as Severity[]).map((s) => ({ name: s, value: c[s] ?? 0 }));
};

/** Percent change between the latest window and the one before it. */
export function windowTrend(events: SecurityEvent[], hours: number, now = DEMO_NOW) {
  const cur = events.filter((e) => now - new Date(e.timestamp).getTime() <= hours * HOUR).length;
  const prev = events.filter((e) => {
    const d = now - new Date(e.timestamp).getTime();
    return d > hours * HOUR && d <= 2 * hours * HOUR;
  }).length;
  const pct = prev ? ((cur - prev) / prev) * 100 : 0;
  return { cur, prev, pct };
}
