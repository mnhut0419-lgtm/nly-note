import {
  Eye,
  EyeOff,
  StickyNote,
  ArrowDownUp,
  Pin,
  ChevronRight,
  Banknote,
  Landmark,
  CreditCard,
  TrendingUp,
  TrendingDown,
  CheckSquare,
  Image as ImageIcon,
} from 'lucide-react';
import type { Account, Note, NoteCategory, Transaction } from '../types';
import {
  formatRelativeTime,
  formatVnd,
  getChecklistStats,
  getGreeting,
  getMonthKey,
  stripHtmlToSnippet,
} from '../lib/format';

interface DashboardViewProps {
  notes: Note[];
  categories: NoteCategory[];
  accounts: Account[];
  transactions: Transaction[];
  hideBalance: boolean;
  onToggleHideBalance: () => void;
  onQuickNewNote: () => void;
  onQuickNewTransaction: (accountId?: string) => void;
  onOpenNote: (noteId: string) => void;
  onGoToNotes: () => void;
  onGoToFinance: () => void;
}

export function DashboardView({
  notes,
  categories,
  accounts,
  transactions,
  hideBalance,
  onToggleHideBalance,
  onQuickNewNote,
  onQuickNewTransaction,
  onOpenNote,
  onGoToNotes,
  onGoToFinance,
}: DashboardViewProps) {
  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const cashTotal = activeAccounts
    .filter((a) => a.group_type === 'cash' && a.account_type === 'debit')
    .reduce((sum, a) => sum + Number(a.balance), 0);
  const bankDebitTotal = activeAccounts
    .filter((a) => a.group_type === 'account' && a.account_type === 'debit')
    .reduce((sum, a) => sum + Number(a.balance), 0);
  const creditDebtTotal = activeAccounts
    .filter((a) => a.account_type === 'credit')
    .reduce((sum, a) => sum + Number(a.balance), 0);
  const availableTotal = cashTotal + bankDebitTotal;
  const hasCredit = activeAccounts.some((a) => a.account_type === 'credit');

  const currentMonthKey = getMonthKey(new Date().toISOString());
  const monthTx = transactions.filter((t) => getMonthKey(t.occurred_at) === currentMonthKey);
  const monthIncome = monthTx
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount), 0);
  const monthExpense = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + Number(t.amount), 0);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const recentNotes = [...notes]
    .sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    })
    .slice(0, 5);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-7 space-y-5">
      {/* Desktop Greeting Row (mobile already shows clean App Bar) */}
      <div className="hidden lg:flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            {new Date().toLocaleDateString('vi-VN', {
              weekday: 'long',
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white mt-1">{getGreeting()}</h1>
        </div>
        <button
          type="button"
          onClick={onToggleHideBalance}
          className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
            hideBalance
              ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
              : 'border-white/[0.08] bg-[#14171F] text-zinc-300 hover:bg-[#1B1F2A]'
          }`}
        >
          {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          <span>{hideBalance ? 'Đang ẩn số dư' : 'Ẩn số dư'}</span>
        </button>
      </div>

      {/* Hero Fintech Balance Card */}
      <section className="rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#171A26] via-[#12151E] to-[#101218] p-5 shadow-xl shadow-black/40">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-xs font-semibold text-zinc-400">
            {getGreeting()} · Tổng khả dụng
          </span>
          <button
            type="button"
            onClick={onGoToFinance}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-indigo-400 active:opacity-75 cursor-pointer py-1 pl-2"
          >
            <span>Chi tiết</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="text-[30px] sm:text-4xl font-bold tracking-tight text-white font-money leading-tight">
          {formatVnd(availableTotal, hideBalance)}
        </div>

        {/* Cash vs Bank Pills */}
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]">
            <div className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Banknote className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Tiền mặt</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-zinc-100 font-money mt-1 truncate">
              {formatVnd(cashTotal, hideBalance)}
            </div>
          </div>

          <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]">
            <div className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Landmark className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Tài khoản</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-zinc-100 font-money mt-1 truncate">
              {formatVnd(bankDebitTotal, hideBalance)}
            </div>
          </div>
        </div>

        {hasCredit && (
          <div className="mt-2.5 px-3.5 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-amber-300 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4" />
              <span>Dư nợ thẻ tín dụng</span>
            </span>
            <span className="text-sm font-bold text-amber-200 font-money">
              {formatVnd(creditDebtTotal, hideBalance)}
            </span>
          </div>
        )}

        {/* Compact Month Income / Expense Strip */}
        <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-white/[0.07]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-zinc-400">Thu tháng này</div>
              <div className="text-xs sm:text-sm font-bold text-emerald-400 font-money truncate">
                {hideBalance ? '+••••••' : `+${formatVnd(monthIncome)}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-zinc-400">Chi tháng này</div>
              <div className="text-xs sm:text-sm font-bold text-rose-400 font-money truncate">
                {hideBalance ? '-••••••' : `-${formatVnd(monthExpense)}`}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Big Thumb-Friendly 1-Tap Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onQuickNewNote}
          className="h-14 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.97] text-white font-bold text-sm sm:text-base shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
        >
          <StickyNote className="w-5 h-5 shrink-0" />
          <span>Ghi chú mới</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickNewTransaction()}
          className="h-14 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.97] text-white font-bold text-sm sm:text-base shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
        >
          <ArrowDownUp className="w-5 h-5 shrink-0" />
          <span>Thu / Chi</span>
        </button>
      </div>

      {/* Swipeable Account Strip on Mobile / Grid on Desktop */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-200">Nguồn tiền của bạn</h2>
          <button
            type="button"
            onClick={onGoToFinance}
            className="text-xs font-semibold text-indigo-400 active:opacity-75 cursor-pointer py-1"
          >
            Xem tất cả
          </button>
        </div>

        <div className="-mx-4 px-4 lg:mx-0 lg:px-0 flex lg:grid lg:grid-cols-5 gap-2.5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory no-scrollbar pb-1">
          {activeAccounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => onQuickNewTransaction(acc.id)}
              className="snap-start shrink-0 w-[158px] lg:w-auto text-left p-3.5 rounded-2xl border border-white/[0.08] bg-[#13161F] hover:border-white/20 active:scale-[0.97] transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1.5 mb-2">
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: acc.color }}
                  />
                  <span className="text-sm font-semibold text-zinc-100 truncate">{acc.name}</span>
                </span>
                {acc.account_type === 'credit' && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 shrink-0">
                    Credit
                  </span>
                )}
              </div>
              <div
                className={`text-base font-bold font-money truncate ${
                  acc.account_type === 'credit' ? 'text-amber-300' : 'text-white'
                }`}
              >
                {formatVnd(Number(acc.balance), hideBalance)}
              </div>
              <div className="text-xs text-zinc-500 mt-1">
                {acc.account_type === 'credit' ? 'Dư nợ · Chạm ghi' : 'Chạm để Thu/Chi'}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent & Pinned Notes */}
      <section className="space-y-2.5 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-200">Ghi chú gần đây ({notes.length})</h2>
          <button
            type="button"
            onClick={onGoToNotes}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-indigo-400 active:opacity-75 cursor-pointer py-1"
          >
            <span>Tất cả</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {recentNotes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.1] bg-[#12141A]/60 p-7 text-center">
            <p className="text-sm text-zinc-400 mb-3">Chưa có ghi chú nào.</p>
            <button
              type="button"
              onClick={onQuickNewNote}
              className="h-11 px-5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
            >
              + Tạo ghi chú đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {recentNotes.map((note) => {
              const cat = note.category_id ? categoryMap.get(note.category_id) : undefined;
              const checklist = getChecklistStats(note.content);
              const snippet = stripHtmlToSnippet(note.content, 100);
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onOpenNote(note.id)}
                  className="w-full text-left p-4 rounded-2xl border border-white/[0.08] bg-[#13161F] hover:border-indigo-500/35 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-[15px] text-white line-clamp-1">
                      {note.title.trim() || 'Ghi chú chưa đặt tên'}
                    </h3>
                    {note.is_pinned && (
                      <Pin className="w-4 h-4 text-amber-400 shrink-0 fill-amber-400/20 mt-0.5" />
                    )}
                  </div>
                  <p className="text-[13px] text-zinc-400 line-clamp-2 mt-1.5 leading-relaxed">
                    {snippet || 'Chưa có nội dung...'}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs text-zinc-500">
                    <div className="flex items-center gap-2 min-w-0">
                      {cat && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/[0.06] text-zinc-200 truncate max-w-[130px]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="truncate">{cat.name}</span>
                        </span>
                      )}
                      {checklist.total > 0 && (
                        <span className="inline-flex items-center gap-1 text-indigo-300 font-medium">
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>
                            {checklist.done}/{checklist.total}
                          </span>
                        </span>
                      )}
                      {note.images && note.images.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>{note.images.length}</span>
                        </span>
                      )}
                    </div>
                    <span className="shrink-0">{formatRelativeTime(note.updated_at)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
