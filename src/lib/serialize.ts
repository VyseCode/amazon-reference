import { Types } from "mongoose";

type DocLike = { toJSON?: () => unknown };

export function serialize(doc: DocLike): Record<string, unknown> {
  const raw =
    doc && typeof doc.toJSON === "function" ? doc.toJSON() : (doc as unknown);
  const value = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;
  const id = value._id;
  delete value._id;
  delete value.__v;
  value.id = String(id);
  return value;
}

export function serializeMany(docs: DocLike[]): Record<string, unknown>[] {
  return docs.map(serialize);
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function oid(value: string): Types.ObjectId {
  return new Types.ObjectId(value);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${sign}$${dollars.toLocaleString("en-US")}.${String(rem).padStart(2, "0")}`;
}
