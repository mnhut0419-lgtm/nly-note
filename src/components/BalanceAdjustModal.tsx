import { useState, useEffect, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Account } from '../types';
import { formatNumberInput, formatVnd, parseVndInput } from '../lib/format';
import { AmountSuggestions } from './AmountSuggestions';

interface BalanceAdjustModalProps {
  account: Account | null;
  onClose: () => void;
  onSaveBalance: (accountId: string, newBalance: number) => Promise<void>;
}

export function BalanceAdjustModal({
  account,
  onClose,
  onSaveBalance,
}: BalanceAdjustModalProps) {
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (account) {
      setText(formatNumberInput(String(Math.abs(account.balance))));
    }
  }, [account]);

  if (!account) return null;

  const isCredit = account.account_type === 'credit';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveBalance(account.id, parseVndInput(text));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/10 bg-[#141720] px-5 pt-3 pb-safe sm:p-5 shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-white/15 mx-auto mb-3.5" />
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-white">
            Khớp {isCredit ? 'dư nợ' : 'số dư'} · {account.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-zinc-400 bg-white/[0.06] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
          Hiện đang ghi nhận:{' '}
          <span className="font-money font-semibold text-zinc-200">{formatVnd(account.balance)}</span>.
          Nhập đúng số thực tế hiện có để cập nhật ngay.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                value={text}
                onChange={(e) => setText(formatNumberInput(e.target.value))}
                placeholder="0"
                className="w-full h-14 rounded-2xl border border-white/10 bg-[#1A1E29] px-4 pr-20 text-2xl font-bold font-money text-white focus:outline-none focus:border-indigo-500"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {parseVndInput(text) > 0 && (
                  <button
                    type="button"
                    onClick={() => setText('')}
                    aria-label="Xóa số"
                    className="w-7 h-7 rounded-lg bg-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <span className="text-base text-zinc-500 px-1">₫</span>
              </div>
            </div>
            <AmountSuggestions
              value={parseVndInput(text)}
              onSelect={(amt) => setText(formatNumberInput(String(amt)))}
              presetMode="balance"
              tone={isCredit ? 'amber' : 'neutral'}
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 cursor-pointer"
          >
            {saving ? 'Đang cập nhật...' : 'Cập nhật ngay'}
          </button>
        </form>
      </div>
    </div>
  );
}
