import { useState, useEffect, type ReactNode } from 'react';
import {
  LayoutDashboard,
  FileText,
  Wallet,
  Settings,
  Plus,
  Eye,
  EyeOff,
  ArrowDownUp,
  StickyNote,
  FolderPlus,
  X,
  Cloud,
  AlertTriangle,
} from 'lucide-react';
import type { AppTab, NoteCategory } from '../types';

interface LayoutProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  hideBalance: boolean;
  onToggleHideBalance: () => void;
  userEmail: string;
  categories: NoteCategory[];
  selectedCategoryId: string | null;
  onSelectCategoryFromSidebar: (categoryId: string | null) => void;
  onQuickNewNote: () => void;
  onQuickNewTransaction: () => void;
  onOpenNewCategory: () => void;
  syncing: boolean;
  children: ReactNode;
}

const MOBILE_TITLES: Record<AppTab, string> = {
  dashboard: 'NLY Note',
  notes: 'Ghi chú',
  finance: 'Dòng tiền',
  settings: 'Cài đặt',
};

export function Layout({
  activeTab,
  onChangeTab,
  hideBalance,
  onToggleHideBalance,
  userEmail,
  categories,
  selectedCategoryId,
  onSelectCategoryFromSidebar,
  onQuickNewNote,
  onQuickNewTransaction,
  onOpenNewCategory,
  syncing,
  children,
}: LayoutProps) {
  const [quickSheetOpen, setQuickSheetOpen] = useState(false);
  const [isDesktopModeOnPhone, setIsDesktopModeOnPhone] = useState(false);
  const [dismissDesktopWarn, setDismissDesktopWarn] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      const physicalMin = Math.min(window.screen.width, window.screen.height);
      const isTouch = navigator.maxTouchPoints > 0;
      setIsDesktopModeOnPhone(isTouch && physicalMin > 0 && physicalMin <= 520 && window.innerWidth >= 750);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const navItems: { id: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'notes', label: 'Ghi chú', icon: FileText },
    { id: 'finance', label: 'Dòng tiền', icon: Wallet },
    { id: 'settings', label: 'Cài đặt', icon: Settings },
  ];

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#0A0B0E] text-zinc-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-white/[0.07] bg-[#0D0F14] h-full">
        {/* Logo Header */}
        <div className="px-5 py-5 flex items-center justify-between border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="NLY Note" className="w-8 h-8 rounded-xl" />
            <div>
              <div className="font-bold text-base tracking-tight text-white leading-none">NLY Note</div>
              <div className="flex items-center gap-1.5 mt-1 text-[11px] text-zinc-500">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    syncing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                  }`}
                />
                <span>{syncing ? 'Đang đồng bộ...' : 'Cloud sẵn sàng'}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleHideBalance}
            title={hideBalance ? 'Hiện số dư tiền' : 'Ẩn số dư tiền'}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              hideBalance
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                : 'border-white/[0.07] bg-white/[0.03] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
            }`}
          >
            {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {/* 1-Tap Quick Actions */}
        <div className="p-3.5 grid grid-cols-2 gap-2 border-b border-white/[0.06]">
          <button
            type="button"
            onClick={onQuickNewNote}
            className="flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span>Ghi chú</span>
          </button>
          <button
            type="button"
            onClick={onQuickNewTransaction}
            className="flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <ArrowDownUp className="w-3.5 h-3.5" />
            <span>Thu / Chi</span>
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-white/[0.08] text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-indigo-400' : 'text-zinc-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Note Categories Quick Tree */}
        <div className="px-3 pt-2 pb-4 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Mục ghi chú
            </span>
            <button
              type="button"
              onClick={onOpenNewCategory}
              title="Tạo mục ghi chú mới"
              className="text-zinc-500 hover:text-indigo-400 p-1 rounded-md transition-colors cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-0.5">
            {categories.map((cat) => {
              const isSelected = activeTab === 'notes' && selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategoryFromSidebar(cat.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-500/15 text-indigo-200 border border-indigo-500/25'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom User Strip */}
        <div className="p-3.5 border-t border-white/[0.06] flex items-center gap-2.5 text-xs text-zinc-400">
          <div className="w-7 h-7 rounded-full bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 font-bold shrink-0 uppercase">
            {userEmail.slice(0, 1) || 'N'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-zinc-200 font-medium">{userEmail}</div>
          </div>
          <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        </div>
      </aside>

      {/* Locked Mobile Top App Bar */}
      <header className="lg:hidden shrink-0 z-20 border-b border-white/[0.07] bg-[#0D0F14]/95 backdrop-blur-xl px-4 pb-3 pt-safe flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <img src="/icon.svg" alt="NLY Note" className="w-8 h-8 rounded-xl shrink-0" />
          <div className="min-w-0">
            <div className="font-bold text-lg tracking-tight text-white leading-tight truncate">
              {MOBILE_TITLES[activeTab]}
            </div>
          </div>
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              syncing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400/90'
            }`}
            title={syncing ? 'Đang đồng bộ' : 'Cloud sẵn sàng'}
          />
        </div>

        <button
          type="button"
          onClick={onToggleHideBalance}
          aria-label={hideBalance ? 'Hiện số dư' : 'Ẩn số dư'}
          className={`h-10 px-3 rounded-xl border inline-flex items-center gap-1.5 text-xs font-semibold active:scale-95 transition-all ${
            hideBalance
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-white/[0.09] bg-[#161922] text-zinc-200'
          }`}
        >
          {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          <span>{hideBalance ? 'Đang ẩn' : 'Ẩn tiền'}</span>
        </button>
      </header>

      {/* Warning banner when phone browser forces 980px Desktop Site mode */}
      {isDesktopModeOnPhone && !dismissDesktopWarn && (
        <div className="shrink-0 bg-amber-500/20 border-b border-amber-500/40 px-4 py-3 flex items-start gap-3 text-amber-100">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-sm leading-snug">
            <strong>Điện thoại đang bật "Trang web cho máy tính"</strong> nên giao diện bị thu nhỏ. Hãy mở Chrome → bấm <strong>⋮</strong> → tắt <strong>Trang web cho máy tính</strong> rồi cài lại ra màn hình chính nhé!
          </div>
          <button
            type="button"
            onClick={() => setDismissDesktopWarn(true)}
            className="p-1.5 rounded-lg bg-white/10 text-amber-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Locked Scrollable Viewport */}
      <main className="flex-1 min-h-0 min-w-0 app-scroll relative">{children}</main>

      {/* Locked Mobile Bottom Tab Bar (Flex child — never overlaps content!) */}
      <nav className="lg:hidden shrink-0 z-30 border-t border-white/[0.08] bg-[#0D0F14]/98 backdrop-blur-xl px-2 pt-1.5 pb-safe-tight">
        <div className="grid grid-cols-5 items-center max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => onChangeTab('dashboard')}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-2xl active:scale-95 transition-all ${
              activeTab === 'dashboard' ? 'text-indigo-400' : 'text-zinc-500'
            }`}
          >
            <LayoutDashboard className="w-[22px] h-[22px]" />
            <span className="text-[11px] font-semibold leading-none">Trang chủ</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('notes')}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-2xl active:scale-95 transition-all ${
              activeTab === 'notes' ? 'text-indigo-400' : 'text-zinc-500'
            }`}
          >
            <FileText className="w-[22px] h-[22px]" />
            <span className="text-[11px] font-semibold leading-none">Ghi chú</span>
          </button>

          {/* Center Thumb-Reach Quick Action */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setQuickSheetOpen(true)}
              aria-label="Tạo nhanh"
              className="w-[52px] h-[52px] -mt-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-lg shadow-indigo-600/40 border border-indigo-400/35 flex items-center justify-center active:scale-90 transition-transform"
            >
              <Plus className="w-7 h-7 stroke-[2.4]" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onChangeTab('finance')}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-2xl active:scale-95 transition-all ${
              activeTab === 'finance' ? 'text-indigo-400' : 'text-zinc-500'
            }`}
          >
            <Wallet className="w-[22px] h-[22px]" />
            <span className="text-[11px] font-semibold leading-none">Dòng tiền</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('settings')}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-2xl active:scale-95 transition-all ${
              activeTab === 'settings' ? 'text-indigo-400' : 'text-zinc-500'
            }`}
          >
            <Settings className="w-[22px] h-[22px]" />
            <span className="text-[11px] font-semibold leading-none">Cài đặt</span>
          </button>
        </div>
      </nav>

      {/* Mobile Native 1-Tap Quick Action Sheet */}
      {quickSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end"
          onClick={() => setQuickSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-white/10 bg-[#141720] px-5 pt-3 pb-safe shadow-2xl animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-white/15 mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-base font-bold text-white">Tạo nhanh</span>
              <button
                type="button"
                onClick={() => setQuickSheetOpen(false)}
                className="w-9 h-9 rounded-xl text-zinc-400 bg-white/[0.06] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 pb-2">
              <button
                type="button"
                onClick={() => {
                  setQuickSheetOpen(false);
                  onQuickNewNote();
                }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/12 text-left active:scale-[0.98] transition-transform"
              >
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/25 text-indigo-300 flex items-center justify-center shrink-0">
                  <StickyNote className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-base text-white">Ghi chú mới</div>
                  <div className="text-xs text-zinc-400 mt-0.5">Viết nhanh, checklist việc cần làm, chèn ảnh</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setQuickSheetOpen(false);
                  onQuickNewTransaction();
                }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/12 text-left active:scale-[0.98] transition-transform"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/25 text-emerald-300 flex items-center justify-center shrink-0">
                  <ArrowDownUp className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-base text-white">Ghi Thu / Chi mới</div>
                  <div className="text-xs text-zinc-400 mt-0.5">Cập nhật số dư Tiền mặt, MB, MoMo, Sacombank, Visa</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
