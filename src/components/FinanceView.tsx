import { useState, useMemo } from 'react';
import {
  Plus,
  Eye,
  EyeOff,
  Banknote,
  Landmark,
  CreditCard,
  Pencil,
  SlidersHorizontal,
  TrendingUp,
  TrendingDown,
  ArrowDownUp,
  Calendar,
  Wallet,
  History,
} from 'lucide-react';
import type { Account, AccountGroupType, Transaction } from '../types';
import {
  formatDateGroup,
  formatMonthLabel,
  formatSignedVnd,
  formatTimeOnly,
  formatVnd,
  getMonthKey,
} from '../lib/format';

interface FinanceViewProps {
  accounts: Account[];
  transactions: Transaction[];
  hideBalance: boolean;
  onToggleHideBalance: () => void;
  onOpenNewTransaction: (accountId?: string) => void;
  onOpenEditTransaction: (tx: Transaction) => void;
  onOpenNewAccount: (group: AccountGroupType) => void;
  onOpenEditAccount: (acc: Account) => void;
  onOpenAdjustBalance: (acc: Account) => void;
}

export function FinanceView({
  accounts,
  transactions,
  hideBalance,
  onToggleHideBalance,
  onOpenNewTransaction,
  onOpenEditTransaction,
  onOpenNewAccount,
  onOpenEditAccount,
  onOpenAdjustBalance,
}: FinanceViewProps) {
  const currentMonth = getMonthKey(new Date().toISOString());
  const [mobileSubTab, setMobileSubTab] = useState<'wallets' | 'history'>('wallets');
  const [monthFilter, setMonthFilter] = useState<string>(currentMonth);
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');

  const activeAccounts = useMemo(
    () => accounts.filter((a) => !a.is_archived).sort((a, b) => a.sort_order - b.sort_order),
    [accounts]
  );
  const cashAccounts = activeAccounts.filter((a) => a.group_type === 'cash');
  const bankAccounts = activeAccounts.filter((a) => a.group_type === 'account');
  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const cashTotal = cashAccounts.reduce((s, a) => s + Number(a.balance), 0);
  const bankDebitTotal = bankAccounts
    .filter((a) => a.account_type === 'debit')
    .reduce((s, a) => s + Number(a.balance), 0);
  const creditDebtTotal = bankAccounts
    .filter((a) => a.account_type === 'credit')
    .reduce((s, a) => s + Number(a.balance), 0);
  const availableTotal = cashTotal + bankDebitTotal;
  const hasCredit = bankAccounts.some((a) => a.account_type === 'credit');

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonth]);
    for (const tx of transactions) {
      set.add(getMonthKey(tx.occurred_at));
    }
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [transactions, currentMonth]);

  const filteredTx = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (monthFilter !== 'all' && getMonthKey(tx.occurred_at) !== monthFilter) return false;
        if (accountFilter !== 'all' && tx.account_id !== accountFilter) return false;
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime());
  }, [transactions, monthFilter, accountFilter, typeFilter]);

  const filteredIncome = filteredTx
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount), 0);
  const filteredExpense = filteredTx
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + Number(t.amount), 0);

  const groupedTx = useMemo(() => {
    const groups: { label: string; items: Transaction[] }[] = [];
    for (const tx of filteredTx) {
      const label = formatDateGroup(tx.occurred_at);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(tx);
      } else {
        groups.push({ label, items: [tx] });
      }
    }
    return groups;
  }, [filteredTx]);

  const renderAccountCard = (acc: Account) => {
    const isCredit = acc.account_type === 'credit';
    const limit = Number(acc.credit_limit) || 0;
    const balance = Number(acc.balance) || 0;
    const usagePct = isCredit && limit > 0 ? Math.min(100, Math.max(0, (balance / limit) * 100)) : 0;
    const remainingLimit = isCredit && limit > 0 ? limit - balance : 0;

    return (
      <div
        key={acc.id}
        className="rounded-2xl border border-white/[0.08] bg-[#13161F] p-4 flex flex-col justify-between gap-3.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border border-white/10"
              style={{ backgroundColor: `${acc.color}22`, color: acc.color }}
            >
              {isCredit ? (
                <CreditCard className="w-5 h-5" />
              ) : acc.group_type === 'cash' ? (
                <Banknote className="w-5 h-5" />
              ) : (
                <Landmark className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-[15px] text-white truncate">{acc.name}</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                {isCredit
                  ? 'Thẻ tín dụng (Credit)'
                  : acc.group_type === 'cash'
                    ? 'Tiền mặt'
                    : 'Tài khoản thường'}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[11px] text-zinc-500">
              {isCredit ? 'Dư nợ' : 'Số dư'}
            </div>
            <div
              className={`text-base sm:text-lg font-bold font-money ${
                isCredit ? 'text-amber-300' : 'text-white'
              }`}
            >
              {formatVnd(balance, hideBalance)}
            </div>
          </div>
        </div>

        {isCredit && limit > 0 && (
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePct > 85 ? 'bg-rose-500' : 'bg-amber-400'
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-400 font-money">
              <span>Còn lại: {formatVnd(remainingLimit, hideBalance)}</span>
              <span>HM: {formatVnd(limit, hideBalance)}</span>
            </div>
          </div>
        )}

        <div className="pt-2.5 border-t border-white/[0.06] flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenNewTransaction(acc.id)}
            className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500/18 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/25 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer"
          >
            <ArrowDownUp className="w-4 h-4" />
            <span>Thu / Chi</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAdjustBalance(acc)}
            className="h-10 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-zinc-200 active:scale-[0.98] transition-all cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Khớp số</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenEditAccount(acc)}
            title="Sửa / đổi tên tài khoản"
            className="w-10 h-10 inline-flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-zinc-300 active:scale-[0.98] transition-all cursor-pointer shrink-0"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-7 space-y-5 pb-6">
      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Quản lý dòng tiền</h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Theo dõi Tiền mặt &amp; các tài khoản ngân hàng, ví điện tử, thẻ Visa
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHideBalance}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
              hideBalance
                ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
                : 'border-white/[0.08] bg-[#14171F] text-zinc-300 hover:bg-[#1B1F2A]'
            }`}
            title={hideBalance ? 'Hiện số tiền' : 'Ẩn số tiền'}
          >
            {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onOpenNewTransaction()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-md shadow-emerald-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ghi Thu / Chi</span>
          </button>
        </div>
      </div>

      {/* Top Balance Summary Card */}
      <div className="rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#171A26] to-[#101218] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-zinc-400">Tổng tiền khả dụng</div>
            <div className="text-[28px] sm:text-3xl font-bold font-money text-white mt-0.5 leading-tight">
              {formatVnd(availableTotal, hideBalance)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenNewTransaction()}
            className="lg:hidden h-11 px-4 rounded-2xl bg-emerald-600 active:scale-95 text-white text-sm font-bold shadow-lg shadow-emerald-600/25 inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Thu / Chi</span>
          </button>
        </div>

        <div className={`grid ${hasCredit ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
          <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]">
            <div className="text-[11px] text-zinc-400">Tiền mặt</div>
            <div className="text-xs sm:text-sm font-bold font-money text-emerald-400 mt-0.5 truncate">
              {formatVnd(cashTotal, hideBalance)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]">
            <div className="text-[11px] text-zinc-400">Tài khoản</div>
            <div className="text-xs sm:text-sm font-bold font-money text-sky-400 mt-0.5 truncate">
              {formatVnd(bankDebitTotal, hideBalance)}
            </div>
          </div>
          {hasCredit && (
            <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20">
              <div className="text-[11px] text-amber-300">Dư nợ thẻ</div>
              <div className="text-xs sm:text-sm font-bold font-money text-amber-200 mt-0.5 truncate">
                {formatVnd(creditDebtTotal, hideBalance)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Native 2-Tab Switcher: Wallets vs History */}
      <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#13161F] border border-white/[0.08]">
        <button
          type="button"
          onClick={() => setMobileSubTab('wallets')}
          className={`h-11 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-bold transition-all ${
            mobileSubTab === 'wallets'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
              : 'text-zinc-400'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Nguồn tiền ({activeAccounts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileSubTab('history')}
          className={`h-11 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-bold transition-all ${
            mobileSubTab === 'history'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
              : 'text-zinc-400'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Lịch sử ({transactions.length})</span>
        </button>
      </div>

      {/* Wallets Section (always shown on Desktop, tab 1 on Mobile) */}
      <div className={`${mobileSubTab === 'wallets' ? 'block' : 'hidden'} lg:block space-y-5`}>
        {/* Cash Group */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Banknote className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-zinc-200">Tiền mặt ({cashAccounts.length})</h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenNewAccount('cash')}
              className="h-9 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm ví</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {cashAccounts.map(renderAccountCard)}
          </div>
        </section>

        {/* Bank / Card Group */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-bold text-zinc-200">
                Tiền tài khoản ({bankAccounts.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenNewAccount('account')}
              className="h-9 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm tài khoản</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {bankAccounts.map(renderAccountCard)}
          </div>
        </section>
      </div>

      {/* Transaction History Section (always shown on Desktop, tab 2 on Mobile) */}
      <section
        className={`${
          mobileSubTab === 'history' ? 'block' : 'hidden'
        } lg:block rounded-3xl border border-white/[0.08] bg-[#12141A] p-4 sm:p-5 space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white">Lịch sử Thu / Chi</h2>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="w-full h-10 rounded-xl border border-white/[0.09] bg-[#181B23] pl-9 pr-3 text-sm sm:text-xs font-semibold text-zinc-100 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="all">Tất cả tháng</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="w-full sm:w-auto h-10 rounded-xl border border-white/[0.09] bg-[#181B23] px-3 text-sm sm:text-xs font-semibold text-zinc-100 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">Tất cả nguồn</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <div className="col-span-2 sm:col-span-1 grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0D0F14] border border-white/[0.07]">
              {(
                [
                  ['all', 'Tất cả'],
                  ['income', 'Thu'],
                  ['expense', 'Chi'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTypeFilter(val)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    typeFilter === val
                      ? 'bg-[#1F2433] text-white'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Filtered Stats Strip */}
        <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#0D0F14] border border-white/[0.06]">
          <div className="min-w-0">
            <div className="text-[11px] text-zinc-500">Tổng Thu</div>
            <div className="text-xs sm:text-sm font-bold font-money text-emerald-400 mt-0.5 truncate">
              {hideBalance ? '+••••' : `+${formatVnd(filteredIncome)}`}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-zinc-500">Tổng Chi</div>
            <div className="text-xs sm:text-sm font-bold font-money text-rose-400 mt-0.5 truncate">
              {hideBalance ? '-••••' : `-${formatVnd(filteredExpense)}`}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-zinc-500">Chênh lệch</div>
            <div
              className={`text-xs sm:text-sm font-bold font-money mt-0.5 truncate ${
                filteredIncome - filteredExpense >= 0 ? 'text-zinc-100' : 'text-rose-300'
              }`}
            >
              {formatVnd(filteredIncome - filteredExpense, hideBalance)}
            </div>
          </div>
        </div>

        {/* Grouped Transaction List */}
        {groupedTx.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-zinc-400 mb-4">Chưa có giao dịch nào trong bộ lọc này.</p>
            <button
              type="button"
              onClick={() => onOpenNewTransaction()}
              className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold text-white cursor-pointer"
            >
              + Ghi giao dịch đầu tiên
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedTx.map((group) => (
              <div key={group.label}>
                <div className="text-xs font-bold text-zinc-500 mb-2">{group.label}</div>
                <div className="space-y-2">
                  {group.items.map((tx) => {
                    const acc = accountMap.get(tx.account_id);
                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => onOpenEditTransaction(tx)}
                        className="w-full min-h-[64px] text-left flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#161922] hover:bg-[#1B1F2B] active:scale-[0.99] border border-white/[0.06] transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              tx.type === 'income'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {tx.type === 'income' ? (
                              <TrendingUp className="w-5 h-5" />
                            ) : (
                              <TrendingDown className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-zinc-100 truncate">
                              {tx.note || (tx.type === 'income' ? 'Khoản thu' : 'Khoản chi')}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-zinc-500 mt-0.5">
                              {acc && (
                                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: acc.color }}
                                  />
                                  <span>{acc.name}</span>
                                </span>
                              )}
                              <span>·</span>
                              <span>{formatTimeOnly(tx.occurred_at)}</span>
                            </div>
                          </div>
                        </div>

                        <div
                          className={`text-sm sm:text-base font-bold font-money shrink-0 ${
                            tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {formatSignedVnd(Number(tx.amount), tx.type, hideBalance)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
