import { Sparkles } from 'lucide-react';
import { getVndSuggestions } from '../lib/format';

interface AmountSuggestionsProps {
  value: number;
  onSelect: (amount: number) => void;
  recentAmounts?: number[];
  presetMode?: 'transaction' | 'balance' | 'limit';
  tone?: 'expense' | 'income' | 'neutral' | 'amber';
}

export function AmountSuggestions({
  value,
  onSelect,
  recentAmounts,
  presetMode = 'transaction',
  tone = 'neutral',
}: AmountSuggestionsProps) {
  const suggestions = getVndSuggestions(value, { recentAmounts, presetMode });
  if (suggestions.length === 0) return null;

  const chipTone =
    tone === 'expense'
      ? 'bg-rose-500/12 border-rose-500/30 text-rose-200 hover:bg-rose-500/22'
      : tone === 'income'
        ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-200 hover:bg-emerald-500/22'
        : tone === 'amber'
          ? 'bg-amber-500/12 border-amber-500/30 text-amber-200 hover:bg-amber-500/22'
          : 'bg-indigo-500/12 border-indigo-500/30 text-indigo-200 hover:bg-indigo-500/22';

  return (
    <div className="mt-2.5 space-y-1.5">
      <div className="flex items-center gap-1 text-[11px] font-medium text-zinc-500">
        <Sparkles className="w-3 h-3 text-indigo-400" />
        <span>{value > 0 ? 'Đề xuất nhanh (chạm để chọn)' : 'Mức tiền phổ biến (chạm để điền)'}</span>
      </div>
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {suggestions.map((amt) => (
          <button
            key={amt}
            type="button"
            onClick={() => onSelect(amt)}
            className={`h-10 px-3.5 rounded-xl border text-sm font-bold font-money shrink-0 active:scale-95 transition-all cursor-pointer ${chipTone}`}
          >
            {amt.toLocaleString('vi-VN')} ₫
          </button>
        ))}
      </div>
    </div>
  );
}
