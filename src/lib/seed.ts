import { supabase } from './supabase';

export async function seedInitialUserData(userId: string): Promise<boolean> {
  const [{ count: accCount }, { count: catCount }] = await Promise.all([
    supabase.from('accounts').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('note_categories').select('id', { count: 'exact', head: true }).eq('user_id', userId),
  ]);

  if ((accCount ?? 0) > 0 || (catCount ?? 0) > 0) {
    return false;
  }

  const defaultCategories = [
    { user_id: userId, name: 'Cá nhân', color: '#6366f1', icon: 'user', sort_order: 0 },
    { user_id: userId, name: 'Công việc', color: '#0ea5e9', icon: 'briefcase', sort_order: 1 },
    { user_id: userId, name: 'Ý tưởng', color: '#f59e0b', icon: 'lightbulb', sort_order: 2 },
  ];

  const defaultAccounts = [
    {
      user_id: userId,
      name: 'Tiền mặt',
      group_type: 'cash',
      account_type: 'debit',
      balance: 0,
      credit_limit: 0,
      color: '#10b981',
      icon: 'banknote',
      sort_order: 0,
    },
    {
      user_id: userId,
      name: 'MB Bank',
      group_type: 'account',
      account_type: 'debit',
      balance: 0,
      credit_limit: 0,
      color: '#3b82f6',
      icon: 'landmark',
      sort_order: 1,
    },
    {
      user_id: userId,
      name: 'MoMo',
      group_type: 'account',
      account_type: 'debit',
      balance: 0,
      credit_limit: 0,
      color: '#ec4899',
      icon: 'smartphone',
      sort_order: 2,
    },
    {
      user_id: userId,
      name: 'Sacombank',
      group_type: 'account',
      account_type: 'debit',
      balance: 0,
      credit_limit: 0,
      color: '#0ea5e9',
      icon: 'landmark',
      sort_order: 3,
    },
    {
      user_id: userId,
      name: 'Visa',
      group_type: 'account',
      account_type: 'debit',
      balance: 0,
      credit_limit: 0,
      color: '#f59e0b',
      icon: 'credit-card',
      sort_order: 4,
    },
  ];

  const [catRes, accRes] = await Promise.all([
    supabase.from('note_categories').insert(defaultCategories).select(),
    supabase.from('accounts').insert(defaultAccounts).select(),
  ]);

  const personalCatId = catRes.data?.[0]?.id ?? null;

  if (!catRes.error && !accRes.error) {
    await supabase.from('notes').insert({
      user_id: userId,
      category_id: personalCatId,
      title: 'Chào mừng đến với NLY Note',
      content:
        '<p>Đây là không gian ghi chú &amp; quản lý dòng tiền riêng của bạn, tự động đồng bộ qua Cloud.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Kết nối đồng bộ Cloud Supabase</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Cập nhật số dư ban đầu cho Tiền mặt, MB Bank, MoMo, Sacombank, Visa</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Tạo thêm mục ghi chú hoặc đổi tên theo thói quen hằng ngày</p></div></li></ul>',
      tags: ['hướng-dẫn'],
      is_pinned: true,
    });
  }

  return true;
}
