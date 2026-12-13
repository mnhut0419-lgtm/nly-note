export type AppTab = 'dashboard' | 'notes' | 'finance' | 'settings';

export interface NoteCategory {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface NoteImage {
  path: string;
  name: string;
  size: number;
  uploaded_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  content: string;
  checklist: unknown[];
  images: NoteImage[];
  tags: string[];
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export type AccountGroupType = 'cash' | 'account';
export type AccountType = 'debit' | 'credit';

export interface Account {
  id: string;
  user_id: string;
  name: string;
  group_type: AccountGroupType;
  account_type: AccountType;
  balance: number;
  credit_limit: number;
  color: string;
  icon: string;
  sort_order: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  type: TransactionType;
  amount: number;
  note: string;
  occurred_at: string;
  created_at: string;
}
