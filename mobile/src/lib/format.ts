export function formatMoney(amount: number): string {
  return `€${amount.toFixed(2)}`;
}

export function formatOdds(odds: number): string {
  return odds.toFixed(2);
}

/** CASHED_OUT → CASHED OUT, as on the website. */
export function formatStatus(status: string): string {
  return status.replace('_', ' ');
}

/**
 * Text field → number for the API. Accepts a decimal comma (some iOS locales show it on the
 * decimal pad). Range and precision are checked by the API, not here.
 * An empty or non-numeric field gives NaN.
 */
export function parseAmount(text: string): number {
  const normalized = text.trim().replace(',', '.');
  return normalized === '' ? Number.NaN : Number(normalized);
}
