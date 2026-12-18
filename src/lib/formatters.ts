const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function addThousandDots(num: number): string {
  const rounded = Math.round(Math.abs(num));
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Deterministic IDR formatter safe on Android Hermes JS engine
 */
export function formatRupiah(amount: number | bigint | null | undefined, hide: boolean = false): string {
  if (hide) return 'Rp••••••';
  const val = Number(amount) || 0;
  const sign = val < 0 ? '-' : '';
  return `${sign}Rp${addThousandDots(val)}`;
}

/**
 * Format numeric string input with thousand separator dots: 200000 -> 200.000
 */
export function formatNumberWithDots(val: string | number): string {
  if (val === null || val === undefined || val === '') return '';
  const clean = val.toString().replace(/[^0-9]/g, '');
  if (!clean) return '';
  const parsed = parseInt(clean, 10);
  if (isNaN(parsed)) return '';
  return addThousandDots(parsed);
}

/**
 * Parse formatted string number to integer: "200.000" -> 200000
 */
export function parseRawNumber(formattedVal: string): number {
  if (!formattedVal) return 0;
  const clean = formattedVal.replace(/[^0-9]/g, '');
  return parseInt(clean, 10) || 0;
}

/**
 * Format YYYY-MM-DD (or ISO string) to DD/MM/YYYY
 */
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '-';
  const datePart = dateString.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateString;
}

/**
 * Format YYYY-MM-DD to short label like "12 Des"
 */
export function formatShortDayMonth(dateString: string): string {
  const parts = dateString.slice(0, 10).split('-');
  if (parts.length !== 3) return dateString;
  const day = parts[2];
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${day} ${SHORT_MONTHS_ID[monthIdx] || parts[1]}`;
}

/**
 * Return local YYYY-MM-DD string
 */
export function getTodayDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Return local YYYY-MM string
 */
export function getCurrentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Return Indonesian month + year label, e.g., "Desember 2026"
 */
export function getCurrentMonthLabel(): string {
  const d = new Date();
  return `${MONTH_NAMES_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function calculatePercentage(part: number, total: number): number {
  if (!total || total <= 0 || !part || part <= 0) return 0;
  const pct = (part / total) * 100;
  if (pct > 0 && pct < 1) {
    return Math.round(pct * 10) / 10;
  }
  return Math.min(100, Math.round(pct));
}
