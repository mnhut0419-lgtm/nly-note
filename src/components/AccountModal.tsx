import { useState, useEffect, type FormEvent } from 'react';
import { X, Check, Archive, Trash2 } from 'lucide-react';
import type { Account, AccountGroupType, AccountType } from '../types';
import { ACCOUNT_COLORS, formatNumberInput, parseVndInput } from '../lib/format';
import { AmountSuggestions } from './AmountSuggestions';

interface AccountModalProps {
  open: boolean;
  defaultGroup?: AccountGroupType;
  editingAccount: Account | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    group_type: AccountGroupType;
    account_type: AccountType;
    balance: number;
    credit_limit: number;
    color: string;
  }) => Promise<void>;
  onArchive?: (accountId: string, archived: boolean) => Promise<void>;
  onDelete?: (accountId: string) => Promise<void>;
}

export function AccountModal({
  open,
  defaultGroup = 'account',
  editingAccount,
  onClose,
  onSave,
  onArchive,
  onDelete,
}: AccountModalProps) {
  const [name, setName] = useState('');
  const [groupType, setGroupType] = useState<AccountGroupType>(defaultGroup);
  const [accountType, setAccountType] = useState<AccountType>('debit');
  const [balanceText, setBalanceText] = useState('');
  const [limitText, setLimitText] = useState('');
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingAccount) {
      setName(editingAccount.name);
      setGroupType(editingAccount.group_type);
      setAccountType(editingAccount.account_type);
      setBalanceText(
        editingAccount.balance ? formatNumberInput(String(Math.abs(editingAccount.balance))) : '0'
      );
      setLimitText(
        editingAccount.credit_limit ? formatNumberInput(String(editingAccount.credit_limit)) : ''
      );
      setColor(editingAccount.color || ACCOUNT_COLORS[0]);
    } else {
      setName('');
      setGroupType(defaultGroup);
      setAccountType('debit');
      setBalanceText('0');
      setLimitText('');
      setColor(defaultGroup === 'cash' ? '#10b981' : '#3b82f6');
    }
    setConfirmDelete(false);
  }, [open, editingAccount, defaultGroup]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onSave({
        id: editingAccount?.id,
        name: trimmed,
        group_type: groupType,
        account_type: groupType === 'cash' ? 'debit' : accountType,
        balance: parseVndInput(balanceText),
        credit_limit: groupType === 'account' && accountType === 'credit' ? parseVndInput(limitText) : 0,
        color,
      });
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
            {editingAccount ? `Sửa "${editingAccount.name}"` : 'Thêm nguồn tiền'}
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
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Tên ví / tài khoản</label>
            <input
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Techcombank, ZaloPay, Thẻ Visa..."
              className="w-full h-12 rounded-2xl border border-white/[0.1] bg-[#1A1E29] px-4 text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Nhóm nguồn tiền</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setGroupType('cash');
                  setAccountType('debit');
                }}
                className={`h-11 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  groupType === 'cash'
                    ? 'bg-emerald-500/18 border-emerald-500/45 text-emerald-200'
                    : 'bg-[#1A1E29] border-white/[0.08] text-zinc-400'
                }`}
              >
                Tiền mặt
              </button>
              <button
                type="button"
                onClick={() => setGroupType('account')}
                className={`h-11 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  groupType === 'account'
                    ? 'bg-indigo-500/18 border-indigo-500/45 text-indigo-200'
                    : 'bg-[#1A1E29] border-white/[0.08] text-zinc-400'
                }`}
              >
                Tiền tài khoản
              </button>
            </div>
          </div>

          {groupType === 'account' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Loại tài khoản</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAccountType('debit')}
                  className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                    accountType === 'debit'
                      ? 'bg-sky-500/18 border-sky-500/45 text-white'
                      : 'bg-[#1A1E29] border-white/[0.08] text-zinc-400'
                  }`}
                >
                  <div className="text-xs font-bold">Thường / Ghi nợ</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">Theo dõi số dư có</div>
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('credit')}
                  className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                    accountType === 'credit'
                      ? 'bg-amber-500/18 border-amber-500/45 text-amber-100'
                      : 'bg-[#1A1E29] border-white/[0.08] text-zinc-400'
                  }`}
                >
                  <div className="text-xs font-bold">Tín dụng (Credit)</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">Hạn mức &amp; dư nợ</div>
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
              {groupType === 'account' && accountType === 'credit'
                ? 'Dư nợ hiện tại (VNĐ)'
                : editingAccount
                  ? 'Số dư hiện tại (VNĐ)'
                  : 'Số dư ban đầu (VNĐ)'}
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={balanceText}
                onChange={(e) => setBalanceText(formatNumberInput(e.target.value))}
                placeholder="0"
                className="w-full h-12 rounded-2xl border border-white/[0.1] bg-[#1A1E29] px-4 pr-16 text-lg font-bold font-money text-white focus:outline-none focus:border-indigo-500"
              />
              {parseVndInput(balanceText) > 0 && (
                <button
                  type="button"
                  onClick={() => setBalanceText('')}
                  aria-label="Xóa số"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-white/[0.08] text-zinc-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <AmountSuggestions
              value={parseVndInput(balanceText)}
              onSelect={(amt) => setBalanceText(formatNumberInput(String(amt)))}
              presetMode="balance"
              tone={groupType === 'account' && accountType === 'credit' ? 'amber' : 'neutral'}
            />
          </div>

          {groupType === 'account' && accountType === 'credit' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                Hạn mức thẻ tín dụng (VNĐ)
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={limitText}
                  onChange={(e) => setLimitText(formatNumberInput(e.target.value))}
                  placeholder="Ví dụ: 30 → 30.000.000"
                  className="w-full h-12 rounded-2xl border border-amber-500/35 bg-[#1A1E29] px-4 pr-16 text-lg font-bold font-money text-amber-200 placeholder:text-sm placeholder:font-sans placeholder:font-normal placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                />
                {parseVndInput(limitText) > 0 && (
                  <button
                    type="button"
                    onClick={() => setLimitText('')}
                    aria-label="Xóa hạn mức"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-white/[0.08] text-zinc-300 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <AmountSuggestions
                value={parseVndInput(limitText)}
                onSelect={(amt) => setLimitText(formatNumberInput(String(amt)))}
                presetMode="limit"
                tone="amber"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-2">Màu hiển thị</label>
            <div className="flex flex-wrap gap-3">
              {ACCOUNT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                    color === c
                      ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#141720]'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2">
            {editingAccount && onArchive && (
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onArchive(editingAccount.id, true);
                    onClose();
                  } finally {
                    setSaving(false);
                  }
                }}
                title="Ẩn ví này"
                className="h-12 px-3.5 rounded-2xl bg-white/[0.06] text-zinc-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Archive className="w-4 h-4" />
                <span>Ẩn</span>
              </button>
            )}
            {editingAccount && onDelete && (
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  if (!confirmDelete) {
                    setConfirmDelete(true);
                    return;
                  }
                  setSaving(true);
                  try {
                    await onDelete(editingAccount.id);
                    onClose();
                  } finally {
                    setSaving(false);
                  }
                }}
                className={`h-12 px-3.5 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  confirmDelete
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-500/12 text-rose-400 border border-rose-500/25'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                <span>{confirmDelete ? 'Xóa luôn?' : 'Xóa'}</span>
              </button>
            )}

            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="flex-1 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : editingAccount ? 'Lưu thay đổi' : 'Thêm nguồn tiền'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
