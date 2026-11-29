export const KASHLY_DATA_UPDATED_EVENT = "kashly:data-updated";

export function notifyKashlyDataUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(KASHLY_DATA_UPDATED_EVENT));
  }
}

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `৳${safe.toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
}
