export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  phone_number: string | null;
  currency: string;
  timezone: string;
  date_format: string;
  is_onboarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  user_id: string;
  name: string;
  type: 'personal' | 'business' | 'shared';
  description: string | null;
  icon: string | null;
  color: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Account {
  id: string;
  user_id: string;
  workspace_id: string | null;
  name: string;
  bank_name: string;
  account_number: string | null;
  type: 'cash' | 'bank' | 'ewallet' | 'investment' | 'credit';
  opening_balance: number;
  current_balance: number;
  color: string;
  icon: string;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  type: 'income' | 'expense' | 'transfer';
  icon: string;
  color: string;
  is_system: boolean;
  status: 'active' | 'archived';
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  workspace_id: string | null;
  type: 'income' | 'expense' | 'transfer' | 'refund' | 'adjustment';
  amount: number;
  category_id: string | null;
  source_account_id: string | null;
  destination_account_id: string | null;
  description: string;
  merchant_recipient: string | null;
  date: string;
  tags: string[];
  notes: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  category?: Category;
  source_account?: Account;
  destination_account?: Account;
}

export interface Budget {
  id: string;
  user_id: string;
  workspace_id: string | null;
  category_id: string;
  amount_limit: number;
  month: number;
  year: number;
  created_at: string;
  category?: Category;
  used_amount?: number;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  workspace_id: string | null;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  account_id: string | null;
  status: 'in_progress' | 'completed' | 'cancelled';
  notes: string | null;
  created_at: string;
  account?: Account;
}

export interface Obligation {
  id: string;
  user_id: string;
  workspace_id: string | null;
  name: string;
  type: 'debt' | 'receivable' | 'bill' | 'installment';
  total_amount: number;
  remaining_amount: number;
  installment_amount: number;
  due_date: string | null;
  related_entity: string | null;
  status: 'unpaid' | 'due_soon' | 'overdue' | 'paid';
  notes: string | null;
  created_at: string;
}

export interface ObligationPayment {
  id: string;
  obligation_id: string;
  user_id: string;
  amount: number;
  payment_date: string;
  transaction_id: string | null;
  notes: string | null;
  created_at: string;
}

export interface Asset {
  id: string;
  user_id: string;
  workspace_id: string | null;
  name: string;
  type: 'vehicle' | 'property' | 'gold' | 'investment' | 'other';
  estimated_value: number;
  acquisition_date: string | null;
  notes: string | null;
  created_at: string;
}
