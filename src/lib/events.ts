export type DomainEvent = {
  type: string;
  entity: string;
  entityId?: string;
  occurredAt: string;
  payload?: Record<string, unknown>;
};

/** Realtime seam: currently a logged no-op; later fans out to SSE/WebSocket. */
export function publish(event: Omit<DomainEvent, "occurredAt">): void {
  const full: DomainEvent = { ...event, occurredAt: new Date().toISOString() };
  console.log("[event]", full.type, full.entity, full.entityId ?? "");
}
