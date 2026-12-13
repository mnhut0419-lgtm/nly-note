import { useState, useEffect, type FormEvent } from 'react';
import { X, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import type { Account, Transaction, TransactionType } from '../types';
import { formatNumberInput, parseVndInput, toLocalDateTimeInput } from '../lib/format';
import { AmountSuggestions } from './AmountSuggestions';

interface TransactionModalProps {
  open: boolean;
  accounts: Account[];
  recentAmounts?: number[];
  defaultAccountId?: string | null;
  editingTransaction: Transaction | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    account_id: string;
    type: TransactionType;
    amount: number;
    note: string;
    occurred_at: string;
  }) => Promise<void>;
  onDelete?: (transactionId: string) => Promise<void>;
}

export function TransactionModal({
  open,
  accounts,
  recentAmounts,
  defaultAccountId,
  editingTransaction,
  onClose,
  onSave,
  onDelete,
}: TransactionModalProps) {
  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const cashAccounts = activeAccounts.filter((a) => a.group_type === 'cash');
  const bankAccounts = activeAccounts.filter((a) => a.group_type === 'account');

  const [type, setType] = useState<TransactionType>('expense');
  const [accountId, setAccountId] = useState('');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [occurredAt, setOccurredAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAccountId(editingTransaction.account_id);
      setAmountText(formatNumberInput(String(editingTransaction.amount)));
      setNote(editingTransaction.note ?? '');
      setOccurredAt(toLocalDateTimeInput(editingTransaction.occurred_at));
    } else {
      setType('expense');
      const fallback = defaultAccountId || activeAccounts[0]?.id || '';
      setAccountId(fallback);
      setAmountText('');
      setNote('');
      setOccurredAt(toLocalDateTimeInput());
    }
    setConfirmDelete(false);
  }, [open, editingTransaction, defaultAccountId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const selectedAccount = accounts.find((a) => a.id === accountId);
  const isCredit = selectedAccount?.account_type === 'credit';
  const numericAmount = parseVndInput(amountText);

  const handleSelectSuggestion = (amt: number) => {
    setAmountText(formatNumberInput(String(amt)));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!accountId || numericAmount <= 0) return;
    setSaving(true);
    try {
      await onSave({
        id: editingTransaction?.id,
        account_id: accountId,
        type,
        amount: numericAmount,
        note: note.trim(),
        occurred_at: new Date(occurredAt || Date.now()).toISOString(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTransaction || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    try {
      await onDelete(editingTransaction.id);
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
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/10 bg-[#141720] px-5 pt-3 pb-safe sm:p-5 shadow-2xl max-h-[92dvh] app-scroll animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-white/15 mx-auto mb-3.5" />
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white">
            {editingTransaction ? 'Sửa giao dịch' : 'Ghi Thu / Chi'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-zinc-400 hover:text-zinc-200 bg-white/[0.06] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Expense vs Income Big Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0D0F14] border border-white/[0.07]">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`h-11 flex items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                type === 'expense'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'text-zinc-400'
              }`}
            >
              <TrendingDown className="w-4 h-4" />
              <span>{isCredit ? 'Chi (+dư nợ)' : 'Chi tiền (-)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`h-11 flex items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                type === 'income'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-zinc-400'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>{isCredit ? 'Trả thẻ (-nợ)' : 'Thu tiền (+)'}</span>
            </button>
          </div>

          {/* Huge Clear Amount Input + Smart VND Auto-Suggestions */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Số tiền (VNĐ)</label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                required
                value={amountText}
                onChange={(e) => setAmountText(formatNumberInput(e.target.value))}
                placeholder="Nhập số, vd: 50 → 50.000"
                className={`w-full h-14 rounded-2xl border bg-[#1A1E29] px-4 pr-20 text-2xl sm:text-3xl font-bold font-money placeholder:text-base placeholder:font-sans placeholder:font-normal placeholder:text-zinc-500 focus:outline-none transition-all ${
                  type === 'expense'
                    ? 'border-rose-500/35 text-rose-300 focus:border-rose-500'
                    : 'border-emerald-500/35 text-emerald-300 focus:border-emerald-500'
                }`}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {numericAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmountText('')}
                    aria-label="Xóa số tiền"
                    className="w-7 h-7 rounded-lg bg-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <span className="text-base font-bold text-zinc-500 px-1">₫</span>
              </div>
            </div>

            <AmountSuggestions
              value={numericAmount}
              onSelect={handleSelectSuggestion}
              recentAmounts={recentAmounts}
              presetMode="transaction"
              tone={type === 'expense' ? 'expense' : 'income'}
            />
          </div>

          {/* Account Selector */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-2">Nguồn tiền</label>
            <div className="space-y-2.5">
              {cashAccounts.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold text-zinc-500 mb-1.5">Tiền mặt</div>
                  <div className="flex flex-wrap gap-2">
                    {cashAccounts.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setAccountId(acc.id)}
                        className={`h-10 inline-flex items-center gap-2 px-3.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                          accountId === acc.id
                            ? 'bg-indigo-500/25 border-indigo-400 text-white'
                            : 'bg-[#1A1E29] border-white/[0.08] text-zinc-300'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: acc.color }}
                        />
                        <span>{acc.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {bankAccounts.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold text-zinc-500 mb-1.5">Tiền tài khoản</div>
                  <div className="flex flex-wrap gap-2">
                    {bankAccounts.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setAccountId(acc.id)}
                        className={`h-10 inline-flex items-center gap-2 px-3.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                          accountId === acc.id
                            ? 'bg-indigo-500/25 border-indigo-400 text-white'
                            : 'bg-[#1A1E29] border-white/[0.08] text-zinc-300'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: acc.color }}
                        />
                        <span>{acc.name}</span>
                        {acc.account_type === 'credit' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            Credit
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Ghi chú</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ăn trưa, Đổ xăng, Tiền lương..."
              className="w-full h-12 rounded-2xl border border-white/[0.09] bg-[#1A1E29] px-4 text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Date/Time */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Thời gian</label>
            <input
              type="datetime-local"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full h-12 rounded-2xl border border-white/[0.09] bg-[#1A1E29] px-4 text-base text-zinc-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Big Primary Action Footer */}
          <div className="pt-2 flex items-center gap-2.5">
            {editingTransaction && onDelete && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className={`h-12 px-4 rounded-2xl inline-flex items-center justify-center gap-1.5 text-sm font-bold transition-all cursor-pointer ${
                  confirmDelete
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-500/12 text-rose-400 border border-rose-500/25'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                <span>{confirmDelete ? 'Xóa luôn' : 'Xóa'}</span>
              </button>
            )}

            <button
              type="submit"
              disabled={saving || !accountId || numericAmount <= 0}
              className={`flex-1 h-12 rounded-2xl text-sm font-bold text-white shadow-lg disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer ${
                type === 'expense'
                  ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/25'
                  : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25'
              }`}
            >
              {saving
                ? 'Đang lưu...'
                : editingTransaction
                  ? 'Lưu thay đổi'
                  : type === 'expense'
                    ? 'Lưu khoản Chi'
                    : 'Lưu khoản Thu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
