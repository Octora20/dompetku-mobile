import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { navigateTo } from '../navigation/navigationRef';
import {
  Account,
  Asset,
  Budget,
  Category,
  Obligation,
  SavingsGoal,
  Transaction,
  Workspace,
} from '../types/database';

interface AppDataContextValue {
  session: Session | null;
  loading: boolean;
  refreshing: boolean;
  isBalanceHidden: boolean;
  selectedWorkspace: string;
  workspaces: Workspace[];
  accounts: Account[];
  transactions: Transaction[];
  filteredAccounts: Account[];
  filteredTransactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  goals: SavingsGoal[];
  obligations: Obligation[];
  assets: Asset[];
  quickTxVisible: boolean;
  openQuickTx: () => void;
  closeQuickTx: () => void;
  toggleBalanceHidden: () => void;
  setSelectedWorkspace: (ws: string) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isBalanceHidden, setIsBalanceHidden] = useState(false);
  const [selectedWorkspace, setSelectedWorkspace] = useState('all');
  const [quickTxVisible, setQuickTxVisible] = useState(false);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);

  const fetchAllData = useCallback(async (userId: string, activeSession?: Session | null) => {
    try {
      const currentSession = activeSession ?? session;
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

      if (!profile && currentSession?.user) {
        await supabase.from('profiles').upsert(
          {
            id: userId,
            email: currentSession.user.email || '',
            full_name:
              currentSession.user.user_metadata?.full_name ||
              currentSession.user.user_metadata?.name ||
              currentSession.user.email?.split('@')[0],
            avatar_url: currentSession.user.user_metadata?.avatar_url || null,
          },
          { onConflict: 'id' }
        );
      }

      let { data: wsData } = await supabase
        .from('workspaces')
        .select('*')
        .eq('user_id', userId);

      if (!wsData || wsData.length === 0) {
        const { data: newWs } = await supabase
          .from('workspaces')
          .insert({
            user_id: userId,
            name: 'Keuangan Pribadi',
            type: 'personal',
            is_default: true,
            color: '#3730A3',
          })
          .select('*')
          .single();
        if (newWs) wsData = [newWs];
      }

      const { data: memberRows } = await supabase
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', userId);

      const memberWsIds = memberRows?.map((m) => m.workspace_id) || [];

      let allWsQuery = supabase.from('workspaces').select('*');
      if (memberWsIds.length > 0) {
        allWsQuery = allWsQuery.or(`user_id.eq.${userId},id.in.(${memberWsIds.join(',')})`);
      } else {
        allWsQuery = allWsQuery.eq('user_id', userId);
      }
      const { data: combinedWs } = await allWsQuery;
      const combinedWorkspaces = (combinedWs as Workspace[]) || (wsData as Workspace[]) || [];
      setWorkspaces(combinedWorkspaces);

      const allWorkspaceIds = combinedWorkspaces.map((w) => w.id);

      let accQuery = supabase.from('accounts').select('*').eq('status', 'active');
      if (allWorkspaceIds.length > 0) {
        accQuery = accQuery.or(`user_id.eq.${userId},workspace_id.in.(${allWorkspaceIds.join(',')})`);
      } else {
        accQuery = accQuery.eq('user_id', userId);
      }
      const { data: accs } = await accQuery;
      if (accs) setAccounts(accs as Account[]);

      const { data: cats } = await supabase
        .from('categories')
        .select('*')
        .or(`user_id.eq.${userId},is_system.eq.true`);
      if (cats) setCategories(cats as Category[]);

      let txQuery = supabase
        .from('transactions')
        .select('*, category:categories(*), source_account:accounts!source_account_id(*), destination_account:accounts!destination_account_id(*)')
        .eq('is_deleted', false);
      if (allWorkspaceIds.length > 0) {
        txQuery = txQuery.or(`user_id.eq.${userId},workspace_id.in.(${allWorkspaceIds.join(',')})`);
      } else {
        txQuery = txQuery.eq('user_id', userId);
      }
      const { data: txs } = await txQuery
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });
      if (txs) setTransactions(txs as unknown as Transaction[]);

      const { data: bdgs } = await supabase
        .from('budgets')
        .select('*, category:categories(*)')
        .eq('user_id', userId);
      if (bdgs) setBudgets(bdgs as unknown as Budget[]);

      const { data: gls } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', userId);
      if (gls) setGoals(gls as SavingsGoal[]);

      const { data: obls } = await supabase
        .from('obligations')
        .select('*')
        .eq('user_id', userId);
      if (obls) setObligations(obls as Obligation[]);

      const { data: asts } = await supabase
        .from('assets')
        .select('*')
        .eq('user_id', userId);
      if (asts) setAssets(asts as Asset[]);
    } catch (err) {
      console.error('Fetch error:', err);
    }
  }, [session]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setLoading(false);
      if (s) fetchAllData(s.user.id, s);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) fetchAllData(s.user.id, s);
    });

    return () => subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!session?.user?.id) return;
    setRefreshing(true);
    await fetchAllData(session.user.id, session);
    setRefreshing(false);
  }, [session, fetchAllData]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setAccounts([]);
    setTransactions([]);
    setWorkspaces([]);
    setBudgets([]);
    setGoals([]);
    setObligations([]);
    setAssets([]);
  }, []);

  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (selectedWorkspace === 'all') return true;
      if (selectedWorkspace === 'personal') {
        return !acc.workspace_id || workspaces.some((w) => w.id === acc.workspace_id && w.type === 'personal');
      }
      if (selectedWorkspace === 'business') {
        return workspaces.some((w) => w.id === acc.workspace_id && w.type === 'business');
      }
      if (selectedWorkspace === 'shared') {
        return workspaces.some((w) => w.id === acc.workspace_id && w.type === 'shared');
      }
      return acc.workspace_id === selectedWorkspace;
    });
  }, [accounts, selectedWorkspace, workspaces]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (tx.is_deleted) return false;
      if (selectedWorkspace === 'all') return true;
      if (selectedWorkspace === 'personal') {
        return !tx.workspace_id || workspaces.some((w) => w.id === tx.workspace_id && w.type === 'personal');
      }
      if (selectedWorkspace === 'business') {
        return workspaces.some((w) => w.id === tx.workspace_id && w.type === 'business');
      }
      if (selectedWorkspace === 'shared') {
        return workspaces.some((w) => w.id === tx.workspace_id && w.type === 'shared');
      }
      return tx.workspace_id === selectedWorkspace;
    });
  }, [transactions, selectedWorkspace, workspaces]);

  const openQuickTx = useCallback(() => navigateTo('QuickTransaction'), []);
  const closeQuickTx = useCallback(() => setQuickTxVisible(false), []);
  const toggleBalanceHidden = useCallback(() => setIsBalanceHidden((p) => !p), []);

  const contextValue = useMemo<AppDataContextValue>(
    () => ({
      session,
      loading,
      refreshing,
      isBalanceHidden,
      selectedWorkspace,
      workspaces,
      accounts,
      transactions,
      filteredAccounts,
      filteredTransactions,
      categories,
      budgets,
      goals,
      obligations,
      assets,
      quickTxVisible,
      openQuickTx,
      closeQuickTx,
      toggleBalanceHidden,
      setSelectedWorkspace,
      refresh,
      logout,
    }),
    [
      session,
      loading,
      refreshing,
      isBalanceHidden,
      selectedWorkspace,
      workspaces,
      accounts,
      transactions,
      filteredAccounts,
      filteredTransactions,
      categories,
      budgets,
      goals,
      obligations,
      assets,
      quickTxVisible,
      openQuickTx,
      closeQuickTx,
      toggleBalanceHidden,
      refresh,
      logout,
    ]
  );

  return (
    <AppDataContext.Provider value={contextValue}>
      {children}
    </AppDataContext.Provider>
  );
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
