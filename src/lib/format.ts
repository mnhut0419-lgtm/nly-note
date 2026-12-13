export function formatVnd(amount: number, hideBalance = false): string {
  if (hideBalance) return '•••••• ₫';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amount));
  return `${sign}${abs.toLocaleString('vi-VN')} ₫`;
}

export function formatSignedVnd(amount: number, type: 'income' | 'expense', hideBalance = false): string {
  if (hideBalance) return type === 'income' ? '+•••••• ₫' : '-•••••• ₫';
  const abs = Math.abs(Math.round(amount));
  const prefix = type === 'income' ? '+' : '-';
  return `${prefix}${abs.toLocaleString('vi-VN')} ₫`;
}

export function formatNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('vi-VN');
}

export function parseVndInput(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 0;
  const num = Number(digits);
  return Number.isFinite(num) ? Math.min(num, 999_999_999_999) : 0;
}

export function getVndSuggestions(
  value: number,
  options?: { recentAmounts?: number[]; presetMode?: 'transaction' | 'balance' | 'limit' }
): number[] {
  const mode = options?.presetMode ?? 'transaction';

  if (value <= 0) {
    if (mode === 'limit') {
      return [10_000_000, 20_000_000, 30_000_000, 50_000_000, 100_000_000];
    }
    if (mode === 'balance') {
      return [100_000, 500_000, 1_000_000, 2_000_000, 5_000_000, 10_000_000];
    }
    const defaults = [20_000, 30_000, 50_000, 100_000, 200_000, 500_000];
    const recent = (options?.recentAmounts ?? []).filter((n) => n >= 1_000 && n <= 999_000_000);
    const merged: number[] = [];
    for (const n of [...recent.slice(0, 3), ...defaults]) {
      if (!merged.includes(n)) merged.push(n);
      if (merged.length >= 6) break;
    }
    return merged;
  }

  const maxCap = 999_000_000;
  const multipliers = value < 1_000 ? [1_000, 10_000, 100_000, 1_000_000] : [10, 100, 1_000, 10_000];
  const results: number[] = [];
  for (const m of multipliers) {
    const candidate = value * m;
    if (candidate >= 1_000 && candidate <= maxCap && candidate !== value) {
      results.push(candidate);
    }
    if (results.length >= 4) break;
  }
  return results;
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Hôm qua';
  if (days < 7) return `${days} ngày trước`;
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatDateGroup(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(date, today)) return 'Hôm nay';
  if (sameDay(date, yesterday)) return 'Hôm qua';
  return date.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatTimeOnly(iso: string): string {
  return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function toLocalDateTimeInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getMonthKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  return `Tháng ${Number(month)}/${year}`;
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Chào buổi sáng';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function stripHtmlToSnippet(html: string, maxLen = 110): string {
  if (!html) return '';
  const text = html
    .replace(/<\/(p|div|li|h1|h2|h3|blockquote)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen).trimEnd()}…`;
}

export function getChecklistStats(html: string): { done: number; total: number } {
  if (!html || !html.includes('taskItem')) return { done: 0, total: 0 };
  const matches = html.match(/<li[^>]*data-type="taskItem"[^>]*>/g) ?? [];
  let done = 0;
  for (const tag of matches) {
    if (/data-checked="true"/.test(tag)) done++;
  }
  return { done, total: matches.length };
}

export const CATEGORY_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#10b981',
  '#0ea5e9',
  '#f59e0b',
  '#f43f5e',
  '#ec4899',
  '#14b8a6',
];

export const ACCOUNT_COLORS = [
  '#10b981',
  '#3b82f6',
  '#ec4899',
  '#0ea5e9',
  '#f59e0b',
  '#8b5cf6',
  '#f43f5e',
  '#14b8a6',
];
