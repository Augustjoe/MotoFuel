import type { FuelEntry, FuelInterval } from '../types';

export function sortEntriesAscending(entries: FuelEntry[]): FuelEntry[] {
  return [...entries].sort((a, b) => {
    const timeDifference = new Date(a.fueledAt).getTime() - new Date(b.fueledAt).getTime();
    return timeDifference || a.createdAt.localeCompare(b.createdAt);
  });
}

export function buildFuelIntervals(entries: FuelEntry[]): FuelInterval[] {
  const ordered = sortEntriesAscending(entries);
  const intervals: FuelInterval[] = [];
  let start: FuelEntry | null = null;
  let bucket: FuelEntry[] = [];

  for (const entry of ordered) {
    if (entry.odometerEvent !== 'normal') {
      start = entry.isFullTank ? entry : null;
      bucket = [];
      continue;
    }

    if (!start) {
      if (entry.isFullTank) start = entry;
      continue;
    }

    bucket.push(entry);
    if (!entry.isFullTank) continue;

    const distanceKm = (entry.odometerM - start.odometerM) / 1000;
    const liters = bucket.reduce((sum, item) => sum + item.litersMl, 0) / 1000;
    const hasCompleteCost = bucket.every((item) => item.totalAmountMinor !== null);
    const amountMinor = hasCompleteCost
      ? bucket.reduce((sum, item) => sum + (item.totalAmountMinor ?? 0), 0)
      : null;

    if (distanceKm > 0 && liters > 0) {
      const consumptionLPer100Km = (liters / distanceKm) * 100;
      intervals.push({
        id: `${start.id}:${entry.id}`,
        vehicleId: entry.vehicleId,
        startEntryId: start.id,
        endEntryId: entry.id,
        startedAt: start.fueledAt,
        endedAt: entry.fueledAt,
        distanceKm,
        liters,
        amountMinor,
        partialFillCount: bucket.filter((item) => !item.isFullTank).length,
        consumptionLPer100Km,
        efficiencyKmPerLiter: distanceKm / liters,
        costPerKmMinor: amountMinor === null ? null : amountMinor / distanceKm,
        isSuspicious: consumptionLPer100Km < 0.5 || consumptionLPer100Km > 20,
      });
    }

    start = entry;
    bucket = [];
  }

  return intervals;
}

export function weightedAverageConsumption(intervals: FuelInterval[]): number | null {
  if (!intervals.length) return null;
  const distance = intervals.reduce((sum, interval) => sum + interval.distanceKm, 0);
  const liters = intervals.reduce((sum, interval) => sum + interval.liters, 0);
  return distance > 0 ? (liters / distance) * 100 : null;
}

export function weightedCostPerKm(intervals: FuelInterval[]): number | null {
  const complete = intervals.filter((interval) => interval.amountMinor !== null);
  if (!complete.length) return null;
  const distance = complete.reduce((sum, interval) => sum + interval.distanceKm, 0);
  const amountMinor = complete.reduce((sum, interval) => sum + (interval.amountMinor ?? 0), 0);
  return distance > 0 ? amountMinor / distance : null;
}

export function formatConsumption(value: number | null, unit: 'L_PER_100KM' | 'KM_PER_L'): string {
  if (value === null || !Number.isFinite(value)) return '--';
  return unit === 'L_PER_100KM' ? value.toFixed(2) : (100 / value).toFixed(2);
}

export function consumptionUnitLabel(unit: 'L_PER_100KM' | 'KM_PER_L'): string {
  return unit === 'L_PER_100KM' ? 'L/100km' : 'km/L';
}

