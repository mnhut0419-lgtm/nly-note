import { useState, useEffect } from 'react';
import {
  Cloud,
  Download,
  LogOut,
  RefreshCw,
  Smartphone,
  RotateCcw,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { Account, Note, NoteCategory, Transaction } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface SettingsViewProps {
  userEmail: string;
  notes: Note[];
  categories: NoteCategory[];
  accounts: Account[];
  transactions: Transaction[];
  hideBalance: boolean;
  onToggleHideBalance: () => void;
  onRefreshAll: () => Promise<void>;
  onRestoreAccount: (accountId: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function SettingsView({
  userEmail,
  notes,
  categories,
  accounts,
  transactions,
  hideBalance,
  onToggleHideBalance,
  onRefreshAll,
  onRestoreAccount,
  onSignOut,
  onNotify,
}: SettingsViewProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const archivedAccounts = accounts.filter((a) => a.is_archived);

  const handleExportBackup = () => {
    const payload = {
      app: 'NLY Note',
      exported_at: new Date().toISOString(),
      account_email: userEmail,
      summary: {
        categories: categories.length,
        notes: notes.length,
        accounts: accounts.length,
        transactions: transactions.length,
      },
      data: {
        note_categories: categories,
        notes,
        accounts,
        transactions,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `nly-note-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'Đã tải xuống file sao lưu dữ liệu (.json).');
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      onNotify('success', 'Đã cài đặt NLY Note lên màn hình chính!');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshAll();
      onNotify('success', 'Đã đồng bộ dữ liệu mới nhất từ Cloud.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 sm:py-7 space-y-4 pb-6">
      <div className="hidden lg:block">
        <h1 className="text-2xl font-bold text-white tracking-tight">Cài đặt &amp; Sao lưu</h1>
        <p className="text-xs text-zinc-400 mt-0.5">Quản lý đồng bộ Cloud, quyền riêng tư và cài app PWA</p>
      </div>

      {/* Account & Cloud Status */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#12141A] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 font-bold text-lg uppercase shrink-0">
              {userEmail.slice(0, 1) || 'N'}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm text-white truncate">{userEmail}</div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 mt-0.5">
                <Cloud className="w-3.5 h-3.5" />
                <span>Đã kết nối Supabase Cloud (Singapore)</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-white/[0.08] bg-[#181B23] hover:bg-[#1E222D] text-xs font-semibold text-zinc-200 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Đồng bộ</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/[0.06] text-center">
          <div className="p-2.5 rounded-xl bg-[#0D0F14]">
            <div className="text-lg font-bold font-money text-white">{categories.length}</div>
            <div className="text-[11px] text-zinc-500">Mục ghi chú</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D0F14]">
            <div className="text-lg font-bold font-money text-white">{notes.length}</div>
            <div className="text-[11px] text-zinc-500">Ghi chú</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D0F14]">
            <div className="text-lg font-bold font-money text-white">{accounts.length}</div>
            <div className="text-[11px] text-zinc-500">Nguồn tiền</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D0F14]">
            <div className="text-lg font-bold font-money text-white">{transactions.length}</div>
            <div className="text-[11px] text-zinc-500">Giao dịch</div>
          </div>
        </div>
      </section>

      {/* Privacy & Backup */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#12141A] divide-y divide-white/[0.06]">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
              {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </div>
            <div>
              <div className="font-semibold text-sm text-white">Chế độ ẩn số dư tiền</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Che tất cả số tiền bằng ký hiệu •••••• khi mở app nơi công cộng
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleHideBalance}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
              hideBalance
                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]'
            }`}
          >
            {hideBalance ? 'Đang bật' : 'Đang tắt'}
          </button>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <div className="font-semibold text-sm text-white">Xuất bản sao lưu (.json)</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Tải toàn bộ ghi chú, mục, ví và lịch sử thu chi về máy cá nhân để lưu dự phòng
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shrink-0 cursor-pointer"
          >
            Tải về
          </button>
        </div>

        <div className="p-4 sm:p-5 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <div className="font-semibold text-sm text-white">Cài NLY Note ra màn hình chính (PWA)</div>
            <div className="text-xs text-zinc-400 mt-1 leading-relaxed">
              • <strong>Android / Chrome / Edge:</strong> Mở menu trình duyệt → chọn <em>"Thêm vào màn hình chính"</em> (Add to Home screen).
              <br />• <strong>iPhone (Safari):</strong> Bấm nút <em>Chia sẻ (Share)</em> ở thanh dưới → chọn <em>"Thêm vào MH chính"</em>.
            </div>
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="mt-3 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
              >
                Cài NLY Note ngay
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Archived Accounts */}
      {archivedAccounts.length > 0 && (
        <section className="rounded-2xl border border-white/[0.08] bg-[#12141A] p-5 space-y-3">
          <h2 className="text-sm font-bold text-zinc-200">Tài khoản đang ẩn ({archivedAccounts.length})</h2>
          <div className="space-y-2">
            {archivedAccounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#161922] border border-white/[0.06]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: acc.color }} />
                  <span className="text-sm font-medium text-zinc-200">{acc.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onRestoreAccount(acc.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Hiện lại</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Security & Sign Out */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#12141A] p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Dữ liệu được khóa RLS riêng cho tài khoản của bạn.</span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="h-10 inline-flex items-center gap-1.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/25 text-xs font-bold transition-colors shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </button>
      </section>
    </div>
  );
}
