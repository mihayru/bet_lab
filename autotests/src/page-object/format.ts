/** Rounds like the app: money and total odds to two decimals. */
function toCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/** The app's money format, e.g. `€35.50`. */
export function formatMoney(amount: number): string {
  return `€${toCents(amount).toFixed(2)}`;
}

/** The app's odds format, e.g. `2.10`. */
export function formatOdds(odds: number): string {
  return toCents(odds).toFixed(2);
}

/** How the app prints a status, e.g. `CASHED_OUT` → `CASHED OUT`. */
export function formatStatus(status: string): string {
  return status.replace('_', ' ');
}
