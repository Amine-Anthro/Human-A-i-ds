// Formats français, sans dépendre d'Intl (support partiel sous Hermes).

// 12500.5 → "12 500,5"
export function formatNumber(n: number): string {
  const [int, dec] = n.toString().split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
  return dec ? `${grouped},${dec}` : grouped;
}

// Une pub rapporte une fraction de centime : sous 1 €, deux décimales afficheraient
// "0,00 €" même après plusieurs parties, d'où les quatre décimales.
export function formatEuros(n: number): string {
  const [int, dec] = n.toFixed(n > 0 && n < 1 ? 4 : 2).split('.');
  return `${formatNumber(Number(int))},${dec}\u00A0€`;
}
