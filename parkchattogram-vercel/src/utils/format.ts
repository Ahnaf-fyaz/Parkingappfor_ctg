export function formatBDT(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '৳ 0';
  return `৳ ${num.toLocaleString('en-BD')}`;
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDuration(start: string, end: string): string {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return '—';
  const hours = Math.ceil((e - s) / 3600000);
  if (hours >= 24 && hours % 24 === 0) {
    const days = hours / 24;
    return `${days} ${days === 1 ? 'day' : 'days'}`;
  }
  return `${hours} ${hours === 1 ? 'hr' : 'hrs'}`;
}

export function statusTextClass(status: string): string {
  switch (status) {
    case 'confirmed':
    case 'completed':
    case 'paid':
    case 'active':
      return 'text-emerald-700 font-semibold';
    case 'pending':
      return 'text-amber-700 font-semibold';
    case 'cancelled':
    case 'rejected':
    case 'failed':
    case 'refunded':
      return 'text-red-700 font-semibold';
    default:
      return 'text-slate-600 font-medium';
  }
}

export const CURATED_SPACE_IMAGES = [
  { label: 'Covered Garage', url: '/src/assets/images/space_covered_garage_1797222704430.jpg' },
  { label: 'Corporate Basement', url: '/src/assets/images/space_basement_corporate_1797222705405.jpg' },
  { label: 'Gated Open Lot', url: '/src/assets/images/space_outdoor_lot_1797222705385.jpg' },
  { label: 'Private Driveway', url: '/src/assets/images/space_private_driveway_1797222706298.jpg' },
  { label: 'Modern Pavilion', url: '/src/assets/images/hero_parking_chattogram_1797222705611.jpg' },
];
