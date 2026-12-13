/** Fictional delivery zones by ZIP prefix. Creative enhancement. */
export type DeliveryZone = {
  zone: string;
  label: string;
  minDays: number;
  maxDays: number;
  primeDays: number;
};

export function zoneForZip(zip: string): DeliveryZone {
  const first = Number(zip.slice(0, 1));
  if (first <= 1)
    return { zone: "NE", label: "Northeast (fictional zone)", minDays: 2, maxDays: 4, primeDays: 1 };
  if (first === 2)
    return { zone: "SE", label: "Southeast (fictional zone)", minDays: 2, maxDays: 5, primeDays: 1 };
  if (first === 3)
    return { zone: "MW-S", label: "Midwest South (fictional zone)", minDays: 3, maxDays: 5, primeDays: 2 };
  if (first === 4)
    return { zone: "MW", label: "Midwest (fictional zone)", minDays: 2, maxDays: 4, primeDays: 1 };
  if (first === 5)
    return { zone: "PL", label: "Plains (fictional zone)", minDays: 3, maxDays: 6, primeDays: 2 };
  if (first === 6)
    return { zone: "MT", label: "Mountain (fictional zone)", minDays: 3, maxDays: 6, primeDays: 2 };
  if (first === 7)
    return { zone: "SC", label: "South Central (fictional zone)", minDays: 2, maxDays: 5, primeDays: 1 };
  if (first === 8)
    return { zone: "SW", label: "Southwest (fictional zone)", minDays: 3, maxDays: 6, primeDays: 2 };
  return { zone: "WC", label: "West Coast (fictional zone)", minDays: 2, maxDays: 4, primeDays: 1 };
}

export function estimateDates(zip: string, primeEligible: boolean) {
  const zone = zoneForZip(zip);
  const days = primeEligible ? zone.primeDays : zone.maxDays;
  const minDays = primeEligible ? zone.primeDays : zone.minDays;
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const now = Date.now();
  const from = new Date(now + minDays * 86400000);
  const to = new Date(now + days * 86400000);
  return {
    zone: zone.zone,
    label: zone.label,
    minDays,
    maxDays: days,
    fromISO: from.toISOString(),
    toISO: to.toISOString(),
    fromLabel: fmt(from),
    toLabel: fmt(to),
    primeEligible,
  };
}
