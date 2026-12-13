import { useState, useEffect, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';
import { supabase } from './lib/supabase';
import { seedInitialUserData } from './lib/seed';
import type {
  Account,
  AccountGroupType,
  AccountType,
  AppTab,
  Note,
  NoteCategory,
  Transaction,
  TransactionType,
} from './types';
import { AuthScreen } from './components/AuthScreen';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { NotesView } from './components/NotesView';
import { FinanceView } from './components/FinanceView';
import { SettingsView } from './components/SettingsView';
import { CategoryModal } from './components/CategoryModal';
import { TransactionModal } from './components/TransactionModal';
import { AccountModal } from './components/AccountModal';
import { BalanceAdjustModal } from './components/BalanceAdjustModal';
import { ToastContainer, type ToastMessage } from './components/Toast';

const HIDE_BALANCE_KEY = 'nly_note_hide_balance';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [hideBalance, setHideBalance] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HIDE_BALANCE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [categories, setCategories] = useState<NoteCategory[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Notes UI state
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  // Modals state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<NoteCategory | null>(null);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txDefaultAccountId, setTxDefaultAccountId] = useState<string | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountDefaultGroup, setAccountDefaultGroup] = useState<AccountGroupType>('account');
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  const [adjustBalanceAccount, setAdjustBalanceAccount] = useState<Account | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleHideBalance = useCallback(() => {
    setHideBalance((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HIDE_BALANCE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchAllData = useCallback(
    async (userId: string, initialLoad = false) => {
      if (initialLoad) setLoadingData(true);
      setSyncing(true);
      try {
        if (initialLoad) {
          await seedInitialUserData(userId);
        }

        const [catRes, noteRes, accRes, txRes] = await Promise.all([
          supabase.from('note_categories').select('*').order('sort_order', { ascending: true }),
          supabase
            .from('notes')
            .select('*')
            .order('is_pinned', { ascending: false })
            .order('updated_at', { ascending: false }),
          supabase.from('accounts').select('*').order('sort_order', { ascending: true }),
          supabase.from('transactions').select('*').order('occurred_at', { ascending: false }),
        ]);

        if (catRes.error) throw catRes.error;
        if (noteRes.error) throw noteRes.error;
        if (accRes.error) throw accRes.error;
        if (txRes.error) throw txRes.error;

        setCategories((catRes.data as NoteCategory[]) ?? []);
        setNotes(
          ((noteRes.data as Note[]) ?? []).map((n) => ({
            ...n,
            tags: Array.isArray(n.tags) ? n.tags : [],
            images: Array.isArray(n.images) ? n.images : [],
          }))
        );
        setAccounts(
          ((accRes.data as Account[]) ?? []).map((a) => ({
            ...a,
            balance: Number(a.balance) || 0,
            credit_limit: Number(a.credit_limit) || 0,
          }))
        );
        setTransactions(
          ((txRes.data as Transaction[]) ?? []).map((t) => ({
            ...t,
            amount: Number(t.amount) || 0,
          }))
        );
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Không tải được dữ liệu từ Cloud.');
      } finally {
        setLoadingData(false);
        setSyncing(false);
      }
    },
    [notify]
  );

  // Load user data when logged in
  useEffect(() => {
    if (session?.user?.id) {
      void fetchAllData(session.user.id, true);
    } else {
      setCategories([]);
      setNotes([]);
      setAccounts([]);
      setTransactions([]);
      setActiveNoteId(null);
    }
  }, [session?.user?.id, fetchAllData]);

  // Refresh quietly when returning to the tab (cross-device sync feel)
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void fetchAllData(userId, false);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [session?.user?.id, fetchAllData]);

  // Refresh finance tables after transaction triggers update balances on DB
  const refreshFinance = useCallback(async () => {
    setSyncing(true);
    try {
      const [accRes, txRes] = await Promise.all([
        supabase.from('accounts').select('*').order('sort_order', { ascending: true }),
        supabase.from('transactions').select('*').order('occurred_at', { ascending: false }),
      ]);
      if (accRes.data) {
        setAccounts(
          (accRes.data as Account[]).map((a) => ({
            ...a,
            balance: Number(a.balance) || 0,
            credit_limit: Number(a.credit_limit) || 0,
          }))
        );
      }
      if (txRes.data) {
        setTransactions(
          (txRes.data as Transaction[]).map((t) => ({
            ...t,
            amount: Number(t.amount) || 0,
          }))
        );
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  // --- Category CRUD ---
  const handleSaveCategory = async (payload: { id?: string; name: string; color: string }) => {
    if (!session?.user) return;
    setSyncing(true);
    try {
      if (payload.id) {
        const { data, error } = await supabase
          .from('note_categories')
          .update({ name: payload.name, color: payload.color })
          .eq('id', payload.id)
          .select()
          .single();
        if (error) throw error;
        setCategories((prev) => prev.map((c) => (c.id === payload.id ? (data as NoteCategory) : c)));
        notify('success', `Đã cập nhật mục "${payload.name}".`);
      } else {
        const { data, error } = await supabase
          .from('note_categories')
          .insert({
            user_id: session.user.id,
            name: payload.name,
            color: payload.color,
            sort_order: categories.length,
          })
          .select()
          .single();
        if (error) throw error;
        const created = data as NoteCategory;
        setCategories((prev) => [...prev, created]);
        notify('success', `Đã tạo mục "${created.name}".`);
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Lỗi khi lưu mục ghi chú.');
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    setSyncing(true);
    try {
      const { error } = await supabase.from('note_categories').delete().eq('id', categoryId);
      if (error) throw error;
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      setNotes((prev) =>
        prev.map((n) => (n.category_id === categoryId ? { ...n, category_id: null } : n))
      );
      if (selectedCategoryId === categoryId) setSelectedCategoryId(null);
      notify('info', 'Đã xóa mục ghi chú.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không xóa được mục.');
    } finally {
      setSyncing(false);
    }
  };

  // --- Note CRUD ---
  const handleCreateNote = async (categoryId: string | null = null) => {
    if (!session?.user) return;
    setSyncing(true);
    try {
      const { data, error } = await supabase
        .from('notes')
        .insert({
          user_id: session.user.id,
          category_id: categoryId,
          title: '',
          content: '',
          tags: [],
          images: [],
          is_pinned: false,
        })
        .select()
        .single();
      if (error) throw error;
      const created: Note = {
        ...(data as Note),
        tags: [],
        images: [],
      };
      setNotes((prev) => [created, ...prev]);
      setActiveTab('notes');
      setActiveNoteId(created.id);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không tạo được ghi chú mới.');
    } finally {
      setSyncing(false);
    }
  };

  const handleUpdateNote = async (
    noteId: string,
    patch: Partial<Pick<Note, 'title' | 'content' | 'category_id' | 'tags' | 'is_pinned' | 'images'>>
  ) => {
    const nowIso = new Date().toISOString();
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, ...patch, updated_at: nowIso } : n))
    );
    setSyncing(true);
    try {
      const { error } = await supabase.from('notes').update(patch).eq('id', noteId);
      if (error) throw error;
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Lỗi đồng bộ ghi chú.');
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    setSyncing(true);
    try {
      const { error } = await supabase.from('notes').delete().eq('id', noteId);
      if (error) throw error;
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (activeNoteId === noteId) setActiveNoteId(null);
      notify('info', 'Đã xóa ghi chú.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không xóa được ghi chú.');
    } finally {
      setSyncing(false);
    }
  };

  // --- Transaction CRUD ---
  const handleSaveTransaction = async (payload: {
    id?: string;
    account_id: string;
    type: TransactionType;
    amount: number;
    note: string;
    occurred_at: string;
  }) => {
    if (!session?.user) return;
    setSyncing(true);
    try {
      if (payload.id) {
        const { error } = await supabase
          .from('transactions')
          .update({
            account_id: payload.account_id,
            type: payload.type,
            amount: payload.amount,
            note: payload.note,
            occurred_at: payload.occurred_at,
          })
          .eq('id', payload.id);
        if (error) throw error;
        notify('success', 'Đã cập nhật giao dịch & số dư.');
      } else {
        const { error } = await supabase.from('transactions').insert({
          user_id: session.user.id,
          account_id: payload.account_id,
          type: payload.type,
          amount: payload.amount,
          note: payload.note,
          occurred_at: payload.occurred_at,
        });
        if (error) throw error;
        notify('success', payload.type === 'expense' ? 'Đã ghi khoản Chi.' : 'Đã ghi khoản Thu.');
      }
      await refreshFinance();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không lưu được giao dịch.');
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    setSyncing(true);
    try {
      const { error } = await supabase.from('transactions').delete().eq('id', transactionId);
      if (error) throw error;
      await refreshFinance();
      notify('info', 'Đã xóa giao dịch và hoàn lại số dư.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không xóa được giao dịch.');
    } finally {
      setSyncing(false);
    }
  };

  // --- Account CRUD ---
  const handleSaveAccount = async (payload: {
    id?: string;
    name: string;
    group_type: AccountGroupType;
    account_type: AccountType;
    balance: number;
    credit_limit: number;
    color: string;
  }) => {
    if (!session?.user) return;
    setSyncing(true);
    try {
      if (payload.id) {
        const { error } = await supabase
          .from('accounts')
          .update({
            name: payload.name,
            group_type: payload.group_type,
            account_type: payload.account_type,
            balance: payload.balance,
            credit_limit: payload.credit_limit,
            color: payload.color,
          })
          .eq('id', payload.id);
        if (error) throw error;
        notify('success', `Đã cập nhật "${payload.name}".`);
      } else {
        const { error } = await supabase.from('accounts').insert({
          user_id: session.user.id,
          name: payload.name,
          group_type: payload.group_type,
          account_type: payload.account_type,
          balance: payload.balance,
          credit_limit: payload.credit_limit,
          color: payload.color,
          sort_order: accounts.length,
        });
        if (error) throw error;
        notify('success', `Đã thêm nguồn tiền "${payload.name}".`);
      }
      await refreshFinance();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không lưu được tài khoản.');
    } finally {
      setSyncing(false);
    }
  };

  const handleArchiveAccount = async (accountId: string, archived: boolean) => {
    setSyncing(true);
    try {
      const { error } = await supabase
        .from('accounts')
        .update({ is_archived: archived })
        .eq('id', accountId);
      if (error) throw error;
      await refreshFinance();
      notify('info', archived ? 'Đã ẩn tài khoản (có thể khôi phục trong Cài đặt).' : 'Đã hiện lại tài khoản.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không cập nhật được trạng thái tài khoản.');
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    setSyncing(true);
    try {
      const { error } = await supabase.from('accounts').delete().eq('id', accountId);
      if (error) throw error;
      await refreshFinance();
      notify('info', 'Đã xóa tài khoản.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không xóa được tài khoản.');
    } finally {
      setSyncing(false);
    }
  };

  const handleAdjustBalance = async (accountId: string, newBalance: number) => {
    setSyncing(true);
    try {
      const { error } = await supabase
        .from('accounts')
        .update({ balance: newBalance })
        .eq('id', accountId);
      if (error) throw error;
      await refreshFinance();
      notify('success', 'Đã khớp lại số dư thực tế.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Không cập nhật được số dư.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    notify('info', 'Đã đăng xuất khỏi NLY Note.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0A0B0E] flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <>
        <AuthScreen />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const user = session.user;

  return (
    <>
      <Layout
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'notes') setActiveNoteId(null);
        }}
        hideBalance={hideBalance}
        onToggleHideBalance={toggleHideBalance}
        userEmail={user.email ?? ''}
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategoryFromSidebar={(catId) => {
          setSelectedCategoryId(catId);
          setActiveTab('notes');
        }}
        onQuickNewNote={() => {
          void handleCreateNote(
            activeTab === 'notes' && selectedCategoryId && selectedCategoryId !== 'pinned'
              ? selectedCategoryId
              : null
          );
        }}
        onQuickNewTransaction={() => {
          setEditingTx(null);
          setTxDefaultAccountId(null);
          setTxModalOpen(true);
        }}
        onOpenNewCategory={() => {
          setEditingCategory(null);
          setCategoryModalOpen(true);
        }}
        syncing={syncing}
      >
        {loadingData ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-zinc-400">
            <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
            <span className="text-xs">Đang đồng bộ NLY Note từ Cloud...</span>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                notes={notes}
                categories={categories}
                accounts={accounts}
                transactions={transactions}
                hideBalance={hideBalance}
                onToggleHideBalance={toggleHideBalance}
                onQuickNewNote={() => void handleCreateNote(null)}
                onQuickNewTransaction={(accId) => {
                  setEditingTx(null);
                  setTxDefaultAccountId(accId ?? null);
                  setTxModalOpen(true);
                }}
                onOpenNote={(noteId) => {
                  setActiveTab('notes');
                  setActiveNoteId(noteId);
                }}
                onGoToNotes={() => setActiveTab('notes')}
                onGoToFinance={() => setActiveTab('finance')}
              />
            )}

            {activeTab === 'notes' && (
              <NotesView
                userId={user.id}
                notes={notes}
                categories={categories}
                selectedCategoryId={selectedCategoryId}
                onSelectCategory={setSelectedCategoryId}
                activeNoteId={activeNoteId}
                onSelectNote={setActiveNoteId}
                onCreateNote={handleCreateNote}
                onUpdateNote={handleUpdateNote}
                onDeleteNote={handleDeleteNote}
                onOpenNewCategory={() => {
                  setEditingCategory(null);
                  setCategoryModalOpen(true);
                }}
                onOpenEditCategory={(cat) => {
                  setEditingCategory(cat);
                  setCategoryModalOpen(true);
                }}
                onNotify={notify}
              />
            )}

            {activeTab === 'finance' && (
              <FinanceView
                accounts={accounts}
                transactions={transactions}
                hideBalance={hideBalance}
                onToggleHideBalance={toggleHideBalance}
                onOpenNewTransaction={(accId) => {
                  setEditingTx(null);
                  setTxDefaultAccountId(accId ?? null);
                  setTxModalOpen(true);
                }}
                onOpenEditTransaction={(tx) => {
                  setEditingTx(tx);
                  setTxDefaultAccountId(tx.account_id);
                  setTxModalOpen(true);
                }}
                onOpenNewAccount={(group) => {
                  setEditingAccount(null);
                  setAccountDefaultGroup(group);
                  setAccountModalOpen(true);
                }}
                onOpenEditAccount={(acc) => {
                  setEditingAccount(acc);
                  setAccountDefaultGroup(acc.group_type);
                  setAccountModalOpen(true);
                }}
                onOpenAdjustBalance={(acc) => setAdjustBalanceAccount(acc)}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                userEmail={user.email ?? ''}
                notes={notes}
                categories={categories}
                accounts={accounts}
                transactions={transactions}
                hideBalance={hideBalance}
                onToggleHideBalance={toggleHideBalance}
                onRefreshAll={() => fetchAllData(user.id, false)}
                onRestoreAccount={(id) => handleArchiveAccount(id, false)}
                onSignOut={handleSignOut}
                onNotify={notify}
              />
            )}
          </>
        )}
      </Layout>

      {/* Modals */}
      <CategoryModal
        open={categoryModalOpen}
        editingCategory={editingCategory}
        onClose={() => setCategoryModalOpen(false)}
        onSave={handleSaveCategory}
        onDelete={handleDeleteCategory}
      />

      <TransactionModal
        open={txModalOpen}
        accounts={accounts}
        recentAmounts={transactions.slice(0, 12).map((t) => Number(t.amount))}
        defaultAccountId={txDefaultAccountId}
        editingTransaction={editingTx}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
      />

      <AccountModal
        open={accountModalOpen}
        defaultGroup={accountDefaultGroup}
        editingAccount={editingAccount}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
        onSave={handleSaveAccount}
        onArchive={handleArchiveAccount}
        onDelete={handleDeleteAccount}
      />

      <BalanceAdjustModal
        account={adjustBalanceAccount}
        onClose={() => setAdjustBalanceAccount(null)}
        onSaveBalance={handleAdjustBalance}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
