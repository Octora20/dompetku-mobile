import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  LayoutAnimation,
} from 'react-native';
import {
  CreditCard,
  PlusCircle,
  Receipt,
  Target,
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronRight,
  Check,
} from 'lucide-react-native';
import { AppAlert } from '../context/DialogContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { Obligation, ObligationPayment, SavingsGoal } from '../types/database';
import {
  formatDate,
  formatNumberWithDots,
  formatRupiah,
  getTodayDateStr,
  parseRawNumber,
} from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoButton, NeoCard, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';
import {
  DatePickerField,
  DatePickerModal,
  formatDateDDMMYYYY,
} from '../components/DatePickerField';

export type PlanningActionMode =
  | 'addObligation'
  | 'payObligation'
  | 'addDebt'
  | 'history'
  | 'addGoal'
  | 'goalDeposit'
  | 'goalWithdraw';

export const PlanningActionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const mode: PlanningActionMode = route.params?.mode || 'addObligation';
  const obligation: Obligation | undefined = route.params?.obligation;
  const goal: SavingsGoal | undefined = route.params?.goal;

  const { session, filteredAccounts, isBalanceHidden, refresh } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);

  // Add Obligation
  const [oblName, setOblName] = useState('');
  const [oblType, setOblType] = useState<'bill' | 'debt' | 'installment' | 'receivable'>('debt');
  const [oblTotal, setOblTotal] = useState('');
  const [oblInstallment, setOblInstallment] = useState('');
  const [oblDueDate, setOblDueDate] = useState('');
  const [oblEntity, setOblEntity] = useState('');

  // Pay Obligation
  const [payAmount, setPayAmount] = useState(() => {
    if (!obligation) return '';
    const rem = Number(obligation.remaining_amount) || 0;
    const inst = Number(obligation.installment_amount) || 0;
    const defaultAmt = inst > 0 ? Math.min(inst, rem) : rem;
    return defaultAmt > 0 ? formatNumberWithDots(defaultAmt) : '';
  });
  const [payAccId, setPayAccId] = useState(filteredAccounts[0]?.id || '');
  const [payDate, setPayDate] = useState(getTodayDateStr());
  const [payNotes, setPayNotes] = useState('');

  // Add Debt
  const [addDebtAmt, setAddDebtAmt] = useState('');
  const [addDebtAccId, setAddDebtAccId] = useState('');
  const [addDebtDate, setAddDebtDate] = useState(getTodayDateStr());
  const [addDebtNotes, setAddDebtNotes] = useState('');
  const [addDebtInstallment, setAddDebtInstallment] = useState(
    obligation && Number(obligation.installment_amount) > 0
      ? formatNumberWithDots(obligation.installment_amount)
      : ''
  );
  const [isDebtAccOpen, setIsDebtAccOpen] = useState(false);
  const [isDebtDateOpen, setIsDebtDateOpen] = useState(false);
  const [isOblDateOpen, setIsOblDateOpen] = useState(false);
  const [isPayAccOpen, setIsPayAccOpen] = useState(false);
  const [isPayDateOpen, setIsPayDateOpen] = useState(false);
  const [histFilter, setHistFilter] = useState<'all' | 'payment' | 'addDebt'>('all');

  // History
  const [histList, setHistList] = useState<ObligationPayment[]>([]);
  const [histLoading, setHistLoading] = useState(mode === 'history');

  // Add Goal
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');
  const [goalDate, setGoalDate] = useState('');

  // Goal Deposit / Withdraw
  const [goalMutAmt, setGoalMutAmt] = useState('');
  const [goalMutAccId, setGoalMutAccId] = useState(filteredAccounts[0]?.id || '');
  const [isGoalAccOpen, setIsGoalAccOpen] = useState(false);
  const [goalAccQuery, setGoalAccQuery] = useState('');

  useEffect(() => {
    const titles: Record<PlanningActionMode, string> = {
      addObligation: 'Tambah Tagihan / Utang',
      payObligation: `Bayar: ${obligation?.name || ''}`,
      addDebt: `Tambah Utang: ${obligation?.name || ''}`,
      history: `Riwayat: ${obligation?.name || ''}`,
      addGoal: 'Buat Target Tabungan',
      goalDeposit: `Nabung: ${goal?.name || ''}`,
      goalWithdraw: `Tarik: ${goal?.name || ''}`,
    };
    navigation.setOptions({ title: titles[mode] });
  }, [mode, obligation, goal, navigation]);

  useEffect(() => {
    if (mode !== 'history' || !obligation) return;
    let active = true;
    (async () => {
      setHistLoading(true);
      const { data } = await supabase
        .from('obligation_payments')
        .select('*')
        .eq('obligation_id', obligation.id)
        .order('payment_date', { ascending: false });
      if (active) {
        setHistList((data as ObligationPayment[]) || []);
        setHistLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, obligation]);

  async function handleCreateObligation() {
    if (!session?.user?.id || !oblName.trim()) {
      AppAlert.alert('Validasi', 'Nama tagihan / utang wajib diisi.');
      return;
    }
    const total = parseRawNumber(oblTotal);
    if (total <= 0) {
      AppAlert.alert('Validasi', 'Nominal harus lebih dari Rp0.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('obligations').insert({
      user_id: session.user.id,
      name: oblName.trim(),
      type: oblType,
      total_amount: total,
      remaining_amount: total,
      installment_amount: parseRawNumber(oblInstallment),
      due_date: oblDueDate.trim() || null,
      related_entity: oblEntity.trim() || null,
      status: 'unpaid',
    });
    setSaving(false);
    if (error) AppAlert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  async function handlePaySubmit() {
    if (!obligation || !session?.user?.id) return;
    const val = parseRawNumber(payAmount);
    if (val <= 0 || val > Number(obligation.remaining_amount)) {
      AppAlert.alert('Validasi', 'Nominal pembayaran tidak valid atau melebihi sisa tagihan.');
      return;
    }

    setSaving(true);
    const newRemaining = Math.max(0, Number(obligation.remaining_amount) - val);
    const isPaid = newRemaining === 0;

    const { error: oblErr } = await supabase
      .from('obligations')
      .update({
        remaining_amount: newRemaining,
        status: isPaid ? 'paid' : 'unpaid',
        updated_at: new Date().toISOString(),
      })
      .eq('id', obligation.id)
      .eq('user_id', session.user.id);

    if (oblErr) {
      setSaving(false);
      AppAlert.alert('Gagal', oblErr.message);
      return;
    }

    let txId: string | null = null;
    if (payAccId) {
      const isReceivable = obligation.type === 'receivable';
      const txType = isReceivable ? 'income' : 'expense';
      const desc = payNotes.trim()
        ? payNotes.trim()
        : isPaid
        ? `Pelunasan ${obligation.name}`
        : `Cicilan ${obligation.name}`;

      let categoryId: string | null = null;
      if (txType === 'expense') {
        const { data: userCats } = await supabase
          .from('categories')
          .select('id, name')
          .eq('user_id', session.user.id)
          .eq('type', 'expense');
        const matched = (userCats || []).find((c) => {
          const n = c.name.toLowerCase();
          return n.includes('hutang') || n.includes('utang') || n.includes('cicilan');
        });
        if (matched) {
          categoryId = matched.id;
        } else {
          const { data: created } = await supabase
            .from('categories')
            .insert({
              user_id: session.user.id,
              name: 'Hutang',
              type: 'expense',
              icon: 'credit-card',
              color: '#F43F5E',
            })
            .select('id')
            .single();
          if (created) categoryId = created.id;
        }
      }

      const { data: newTx } = await supabase
        .from('transactions')
        .insert({
          user_id: session.user.id,
          type: txType,
          amount: Math.round(val),
          category_id: categoryId,
          source_account_id: payAccId,
          description: desc,
          date: payDate || getTodayDateStr(),
          merchant_recipient: obligation.related_entity || null,
          notes: `Pembayaran ${isPaid ? 'Lunas' : 'Cicilan'} untuk ${obligation.name}`,
        })
        .select('id')
        .single();
      if (newTx) txId = newTx.id;
    }

    await supabase.from('obligation_payments').insert({
      obligation_id: obligation.id,
      user_id: session.user.id,
      amount: Math.round(val),
      payment_date: payDate || getTodayDateStr(),
      transaction_id: txId,
      notes: payNotes.trim() || (isPaid ? 'Pelunasan Penuh' : 'Pembayaran Cicilan'),
    });

    setSaving(false);
    navigation.goBack();
    refresh();
  }

  async function handleAddDebtSubmit() {
    if (!obligation || !session?.user?.id) return;
    const val = parseRawNumber(addDebtAmt);
    if (val <= 0) {
      AppAlert.alert('Validasi', 'Nominal tambahan utang harus lebih dari Rp0.');
      return;
    }
    setSaving(true);
    const newTotal = Number(obligation.total_amount) + val;
    const newRemaining = Number(obligation.remaining_amount) + val;

    const newInst = parseRawNumber(addDebtInstallment);
    const updatePayload: Record<string, unknown> = {
      total_amount: newTotal,
      remaining_amount: newRemaining,
      status: 'unpaid',
      updated_at: new Date().toISOString(),
    };
    if (addDebtInstallment.trim() !== '' && newInst >= 0) {
      updatePayload.installment_amount = newInst;
    }

    const { error } = await supabase
      .from('obligations')
      .update(updatePayload)
      .eq('id', obligation.id)
      .eq('user_id', session.user.id);

    if (error) {
      setSaving(false);
      AppAlert.alert('Gagal', error.message);
      return;
    }

    let txId: string | null = null;
    if (addDebtAccId) {
      const isReceivable = obligation.type === 'receivable';
      const { data: txData } = await supabase
        .from('transactions')
        .insert({
          user_id: session.user.id,
          type: isReceivable ? 'expense' : 'income',
          amount: Math.round(val),
          source_account_id: addDebtAccId,
          description: addDebtNotes.trim() || `Tambah Utang: ${obligation.name}`,
          date: addDebtDate || getTodayDateStr(),
          merchant_recipient: obligation.related_entity || null,
        })
        .select('id')
        .single();
      txId = txData?.id || null;
    }

    await supabase.from('obligation_payments').insert({
      user_id: session.user.id,
      obligation_id: obligation.id,
      amount: Math.round(val),
      payment_date: addDebtDate || getTodayDateStr(),
      transaction_id: txId,
      notes: addDebtNotes.trim()
        ? `[Tambah Utang] ${addDebtNotes.trim()}`
        : '[Tambah Utang] Penambahan nominal utang',
    });

    setSaving(false);
    navigation.goBack();
    refresh();
  }

  async function handleCreateGoal() {
    if (!session?.user?.id || !goalName.trim()) {
      AppAlert.alert('Validasi', 'Nama target tabungan wajib diisi.');
      return;
    }
    const target = parseRawNumber(goalTarget);
    const curr = parseRawNumber(goalCurrent);
    if (target <= 0) {
      AppAlert.alert('Validasi', 'Target dana harus lebih dari Rp0.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('savings_goals').insert({
      user_id: session.user.id,
      name: goalName.trim(),
      target_amount: target,
      current_amount: curr,
      target_date: goalDate.trim() || null,
      status: curr >= target ? 'completed' : 'in_progress',
    });
    setSaving(false);
    if (error) AppAlert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  async function handleDepositGoal() {
    if (!goal || !session?.user?.id) return;
    const depVal = parseRawNumber(goalMutAmt);
    if (depVal <= 0) {
      AppAlert.alert('Validasi', 'Nominal setoran harus lebih dari Rp0.');
      return;
    }
    setSaving(true);
    const newAmt = Number(goal.current_amount || 0) + depVal;
    const { error } = await supabase
      .from('savings_goals')
      .update({
        current_amount: newAmt,
        status: newAmt >= Number(goal.target_amount) ? 'completed' : 'in_progress',
        updated_at: new Date().toISOString(),
      })
      .eq('id', goal.id)
      .eq('user_id', session.user.id);

    if (!error && goalMutAccId) {
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'transfer',
        amount: depVal,
        source_account_id: goalMutAccId,
        destination_account_id: null,
        description: `Setoran Tabungan: ${goal.name}`,
        date: getTodayDateStr(),
        tags: ['tabungan', 'nabung'],
        notes: `Menabung ke target ${goal.name} (tidak dihitung sebagai pengeluaran)`,
      });
    }
    setSaving(false);
    if (error) AppAlert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  async function handleWithdrawGoal() {
    if (!goal || !session?.user?.id) return;
    const withVal = parseRawNumber(goalMutAmt);
    const currSaved = Number(goal.current_amount || 0);
    if (withVal <= 0 || withVal > currSaved) {
      AppAlert.alert('Validasi', 'Nominal penarikan melebihi saldo tabungan atau tidak valid.');
      return;
    }
    setSaving(true);
    const newAmt = Math.max(0, currSaved - withVal);
    const { error } = await supabase
      .from('savings_goals')
      .update({
        current_amount: newAmt,
        status: newAmt >= Number(goal.target_amount) ? 'completed' : 'in_progress',
        updated_at: new Date().toISOString(),
      })
      .eq('id', goal.id)
      .eq('user_id', session.user.id);

    if (!error && goalMutAccId) {
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'transfer',
        amount: withVal,
        source_account_id: null,
        destination_account_id: goalMutAccId,
        description: `Tarik Dana Tabungan: ${goal.name}`,
        date: getTodayDateStr(),
        tags: ['tabungan', 'tarik-tabungan'],
        notes: `Penarikan dana dari target tabungan ${goal.name}`,
      });
    }
    setSaving(false);
    if (error) AppAlert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  const headerTitle =
    mode === 'addObligation'
      ? 'Tambah Tagihan / Utang'
      : mode === 'payObligation'
      ? 'Bayar Tagihan'
      : mode === 'addDebt'
      ? 'Tambah Utang'
      : mode === 'history'
      ? 'Riwayat Pembayaran'
      : mode === 'addGoal'
      ? 'Tambah Target Tabungan'
      : mode === 'goalDeposit'
      ? 'Setor Tabungan'
      : mode === 'goalWithdraw'
      ? 'Tarik Tabungan'
      : 'Perencanaan Keuangan';

  const heroMeta =
    mode === 'addObligation'
      ? {
          color:
            oblType === 'receivable'
              ? colors.income
              : oblType === 'installment'
              ? colors.orange
              : colors.danger,
          Icon: Receipt,
        }
      : mode === 'payObligation'
      ? { color: colors.primary, Icon: CreditCard }
      : mode === 'addDebt'
      ? { color: colors.orange, Icon: PlusCircle }
      : mode === 'addGoal'
      ? { color: colors.income, Icon: Target }
      : mode === 'goalDeposit'
      ? { color: colors.income, Icon: ArrowDownCircle }
      : { color: colors.orange, Icon: ArrowUpCircle };
  const HeroIcon = heroMeta.Icon;

  const isFormMode = mode !== 'history';

  return (
    <ScreenHeaderShell
      blurKey="PlanningAction"
      title={headerTitle}
      subtitle="Kelola tagihan, utang & target tabungan"
    >
      {(contentTopPadding) => (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingTop: contentTopPadding + 6, paddingBottom: isFormMode ? 110 : 36 },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {mode === 'history' ? (
              <>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                  {(
                    [
                      { key: 'all', label: 'Semua' },
                      { key: 'payment', label: 'Pembayaran' },
                      { key: 'addDebt', label: 'Tambah Utang' },
                    ] as const
                  ).map((f) => {
                    const active = histFilter === f.key;
                    return (
                      <TouchableOpacity
                        key={f.key}
                        onPress={() => setHistFilter(f.key)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 7,
                          borderRadius: radius.pill,
                          backgroundColor: active ? colors.primarySoft : colors.surface,
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: appFonts.semibold,
                            fontSize: 12,
                            fontWeight: '600',
                            color: active ? colors.primary : colors.textSecondary,
                          }}
                        >
                          {f.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    overflow: 'hidden',
                  }}
                >
                  {histLoading ? (
                    <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: appFonts.medium }]}>
                      Memuat riwayat...
                    </Text>
                  ) : (() => {
                    const visibleHist = histList.filter((h) => {
                      const isAddDebt = (h.notes || '').startsWith('[Tambah Utang]');
                      if (histFilter === 'payment') return !isAddDebt;
                      if (histFilter === 'addDebt') return isAddDebt;
                      return true;
                    });
                    if (visibleHist.length === 0) {
                      return (
                        <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: appFonts.medium }]}>
                          Belum ada riwayat sesuai filter.
                        </Text>
                      );
                    }
                    return visibleHist.map((h, idx) => {
                      const isAddDebt = (h.notes || '').startsWith('[Tambah Utang]');
                      const cleanNote = (h.notes || '').replace(/^\[Tambah Utang\]\s*/i, '') || (isAddDebt ? 'Penambahan utang' : 'Cicilan');
                      const isLast = idx === visibleHist.length - 1;
                      return (
                        <View
                          key={h.id}
                          style={[
                            {
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              paddingHorizontal: 16,
                              paddingVertical: 13,
                              gap: 12,
                            },
                            !isLast && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: colors.divider,
                            },
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                fontFamily: appFonts.semibold,
                                fontSize: 14,
                                fontWeight: '600',
                                color: colors.text,
                                textTransform: 'uppercase',
                                letterSpacing: 0.2,
                              }}
                              numberOfLines={1}
                            >
                              {cleanNote}
                            </Text>
                            <Text
                              style={{
                                fontFamily: appFonts.medium,
                                fontSize: 11,
                                fontWeight: '500',
                                color: colors.textSecondary,
                                marginTop: 2,
                                textTransform: 'uppercase',
                                letterSpacing: 0.3,
                              }}
                              numberOfLines={1}
                            >
                              {isAddDebt ? 'TAMBAH UTANG' : 'PEMBAYARAN'}
                            </Text>
                            <Text
                              style={{
                                fontFamily: appFonts.medium,
                                fontSize: 11,
                                fontWeight: '500',
                                color: colors.textMuted,
                                marginTop: 2,
                                textTransform: 'uppercase',
                                letterSpacing: 0.3,
                              }}
                              numberOfLines={1}
                            >
                              {formatDate(h.payment_date)}
                            </Text>
                          </View>
                          <Text
                            style={{
                              fontFamily: appFonts.bold,
                              fontSize: 14,
                              fontWeight: '700',
                              color: isAddDebt ? colors.dangerText : colors.incomeText,
                              letterSpacing: -0.2,
                            }}
                          >
                            {isAddDebt ? '+' : '-'}
                            {formatRupiah(h.amount, isBalanceHidden)}
                          </Text>
                        </View>
                      );
                    });
                  })()}
                </View>
              </>
            ) : null}

            {mode === 'addObligation' ? (
              <>
                <View style={styles.heroWrap}>
                  <View style={[styles.heroIcon, { backgroundColor: heroMeta.color }]}>
                    <HeroIcon size={26} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                  <TextInput
                    style={[styles.heroNameInput, { color: colors.text }]}
                    placeholder="Nama tagihan / utang..."
                    placeholderTextColor={colors.placeholder}
                    value={oblName}
                    onChangeText={setOblName}
                    textAlign="center"
                  />
                  <View style={styles.heroAmountRow}>
                    <Text style={[styles.heroPrefix, { color: colors.textSecondary }]}>Rp</Text>
                    <TextInput
                      style={[
                        styles.heroAmountInput,
                        {
                          color: colors.text,
                          fontSize: (oblTotal || '0').length > 10 ? 24 : (oblTotal || '0').length > 7 ? 28 : 34,
                          width: Math.max(
                            64,
                            (oblTotal || '0').length *
                              ((oblTotal || '0').length > 10 ? 17 : (oblTotal || '0').length > 7 ? 20 : 24) +
                              32
                          ),
                        },
                      ]}
                      placeholder="0"
                      placeholderTextColor={colors.placeholder}
                      keyboardType="numeric"
                      value={oblTotal}
                      onChangeText={(v) => {
                        LayoutAnimation.configureNext(
                          LayoutAnimation.create(120, LayoutAnimation.Types.easeOut, LayoutAnimation.Properties.opacity)
                        );
                        setOblTotal(formatNumberWithDots(v));
                      }}
                    />
                  </View>
                </View>

                <View
                  style={[
                    styles.segTrack,
                    { backgroundColor: colors.navBg, borderColor: colors.navBorder },
                  ]}
                >
                  {(
                    [
                      { key: 'debt', label: 'Utang' },
                      { key: 'installment', label: 'Cicilan' },
                      { key: 'bill', label: 'Tagihan' },
                      { key: 'receivable', label: 'Piutang' },
                    ] as const
                  ).map((item) => {
                    const active = oblType === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        onPress={() => setOblType(item.key)}
                        style={[
                          styles.segItem,
                          active && {
                            backgroundColor: colors.primarySoft,
                            borderColor: colors.primary,
                            borderWidth: 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segLabel,
                            { color: active ? colors.primary : colors.textSecondary },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <NeoCard
                  bg={colors.navBg}
                  style={[styles.groupCard, { borderColor: colors.navBorder }]}
                >
                  <View style={[styles.groupRow, { borderBottomColor: colors.divider }]}>
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                      Cicilan / Bln
                    </Text>
                    <View style={styles.inlineAmtWrap}>
                      <Text style={[styles.inlinePrefix, { color: colors.textMuted }]}>Rp</Text>
                      <TextInput
                        style={[styles.rowInput, { color: colors.text }]}
                        placeholder="Opsional"
                        placeholderTextColor={colors.placeholder}
                        keyboardType="numeric"
                        value={oblInstallment}
                        onChangeText={(v) => setOblInstallment(formatNumberWithDots(v))}
                        textAlign="right"
                      />
                    </View>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsOblDateOpen(true)}
                    style={[styles.groupRow, { borderBottomColor: colors.divider }]}
                  >
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                      Jatuh Tempo
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text
                        style={{
                          fontFamily: appFonts.semibold,
                          fontSize: 13.5,
                          fontWeight: '600',
                          color: oblDueDate ? colors.text : colors.placeholder,
                        }}
                      >
                        {oblDueDate ? formatDateDDMMYYYY(oblDueDate) : 'Pilih tanggal'}
                      </Text>
                      <ChevronRight size={15} color={colors.textMuted} />
                    </View>
                  </TouchableOpacity>
                  <DatePickerModal
                    visible={isOblDateOpen}
                    value={oblDueDate || getTodayDateStr()}
                    onSelect={(v) => {
                      setOblDueDate(v);
                      setIsOblDateOpen(false);
                    }}
                    onClose={() => setIsOblDateOpen(false)}
                    title="Pilih Jatuh Tempo"
                  />
                  <View style={[styles.groupRow, styles.groupRowLast]}>
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                      Pihak Terkait
                    </Text>
                    <TextInput
                      style={[styles.rowInput, { color: colors.text }]}
                      placeholder="Opsional"
                      placeholderTextColor={colors.placeholder}
                      value={oblEntity}
                      onChangeText={setOblEntity}
                      textAlign="right"
                    />
                  </View>
                </NeoCard>
              </>
            ) : null}

            {mode === 'addGoal' ? (
              <>
                <View style={styles.heroWrap}>
                  <View style={[styles.heroIcon, { backgroundColor: heroMeta.color }]}>
                    <HeroIcon size={26} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                  <TextInput
                    style={[styles.heroNameInput, { color: colors.text }]}
                    placeholder="Nama target tabungan..."
                    placeholderTextColor={colors.placeholder}
                    value={goalName}
                    onChangeText={setGoalName}
                    textAlign="center"
                  />
                  <View style={styles.heroAmountRow}>
                    <Text style={[styles.heroPrefix, { color: colors.textSecondary }]}>Rp</Text>
                    <TextInput
                      style={[styles.heroAmountInput, { color: colors.text }]}
                      placeholder="0"
                      placeholderTextColor={colors.placeholder}
                      keyboardType="numeric"
                      value={goalTarget}
                      onChangeText={(v) => setGoalTarget(formatNumberWithDots(v))}
                    />
                  </View>
                </View>

                <NeoCard
                  bg={colors.navBg}
                  style={[styles.groupCard, { borderColor: colors.navBorder }]}
                >
                  <View style={[styles.groupRow, { borderBottomColor: colors.divider }]}>
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                      Saldo Awal
                    </Text>
                    <View style={styles.inlineAmtWrap}>
                      <Text style={[styles.inlinePrefix, { color: colors.textMuted }]}>Rp</Text>
                      <TextInput
                        style={[styles.rowInput, { color: colors.text }]}
                        placeholder="0"
                        placeholderTextColor={colors.placeholder}
                        keyboardType="numeric"
                        value={goalCurrent}
                        onChangeText={(v) => setGoalCurrent(formatNumberWithDots(v))}
                        textAlign="right"
                      />
                    </View>
                  </View>
                  <View style={[styles.groupRow, styles.groupRowLast]}>
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                      Tanggal Target
                    </Text>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>
                      <DatePickerField label="" value={goalDate} onChange={setGoalDate} />
                    </View>
                  </View>
                </NeoCard>
              </>
            ) : null}

            {mode === 'payObligation' ? (
              <>
                <View style={styles.heroWrap}>
                  <View style={[styles.heroIcon, { backgroundColor: heroMeta.color }]}>
                    <HeroIcon size={26} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                  <Text style={[styles.heroStaticTitle, { color: colors.textSecondary }]}>
                    {obligation?.name || 'Bayar Tagihan'}
                  </Text>
                  <View style={styles.heroAmountRow}>
                    <Text style={[styles.heroPrefix, { color: colors.textSecondary }]}>Rp</Text>
                    <TextInput
                      style={[
                        styles.heroAmountInput,
                        {
                          color: colors.text,
                          fontSize: (payAmount || '0').length > 10 ? 24 : (payAmount || '0').length > 7 ? 28 : 34,
                          width: Math.max(
                            64,
                            (payAmount || '0').length *
                              ((payAmount || '0').length > 10 ? 17 : (payAmount || '0').length > 7 ? 20 : 24) +
                              32
                          ),
                        },
                      ]}
                      placeholder="0"
                      placeholderTextColor={colors.placeholder}
                      keyboardType="numeric"
                      value={payAmount}
                      onChangeText={(v) => {
                        LayoutAnimation.configureNext(
                          LayoutAnimation.create(120, LayoutAnimation.Types.easeOut, LayoutAnimation.Properties.opacity)
                        );
                        setPayAmount(formatNumberWithDots(v));
                      }}
                    />
                  </View>
                </View>

                <NeoCard
                  bg={colors.navBg}
                  style={[styles.groupCard, { borderColor: colors.navBorder }]}
                >
                  {/* Row 1: Rekening */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsPayAccOpen((p) => !p)}
                    style={[styles.groupRow, { borderBottomColor: colors.divider }]}
                  >
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Dompet</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'flex-end' }}>
                      <Text style={{ fontFamily: appFonts.semibold, fontSize: 13.5, fontWeight: '600', color: colors.text }} numberOfLines={1}>
                        {(() => {
                          const selected = filteredAccounts.find((a) => a.id === payAccId);
                          return selected
                            ? `${selected.name} (${formatRupiah(selected.current_balance, isBalanceHidden)})`
                            : 'Pilih dompet';
                        })()}
                      </Text>
                      <ChevronRight
                        size={15}
                        color={colors.textMuted}
                        style={{ transform: [{ rotate: isPayAccOpen ? '90deg' : '0deg' }] }}
                      />
                    </View>
                  </TouchableOpacity>

                  {isPayAccOpen ? (
                    <View
                      style={{
                        backgroundColor: colors.surfaceSubtle,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.divider,
                      }}
                    >
                      {filteredAccounts.map((acc) => {
                        const active = payAccId === acc.id;
                        return (
                          <TouchableOpacity
                            key={acc.id}
                            onPress={() => {
                              setPayAccId(acc.id);
                              setIsPayAccOpen(false);
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              paddingHorizontal: 16,
                              paddingVertical: 12,
                              backgroundColor: active ? colors.primarySoft : 'transparent',
                            }}
                          >
                            <Text
                              style={{
                                fontFamily: active ? appFonts.semibold : appFonts.medium,
                                fontSize: 13.5,
                                color: active ? colors.primary : colors.text,
                                flex: 1,
                                paddingRight: 8,
                              }}
                              numberOfLines={1}
                            >
                              {acc.name} ({formatRupiah(acc.current_balance, isBalanceHidden)})
                            </Text>
                            {active ? <Check size={15} color={colors.primary} strokeWidth={2.5} /> : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}

                  {/* Row 2: Tanggal */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsPayDateOpen(true)}
                    style={[styles.groupRow, { borderBottomColor: colors.divider }]}
                  >
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Tanggal</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontFamily: appFonts.semibold, fontSize: 13.5, fontWeight: '600', color: colors.text }}>
                        {formatDateDDMMYYYY(payDate)}
                      </Text>
                      <ChevronRight size={15} color={colors.textMuted} />
                    </View>
                  </TouchableOpacity>
                  <DatePickerModal
                    visible={isPayDateOpen}
                    value={payDate}
                    onSelect={(v) => {
                      setPayDate(v);
                      setIsPayDateOpen(false);
                    }}
                    onClose={() => setIsPayDateOpen(false)}
                  />

                  {/* Row 3: Catatan */}
                  <View style={[styles.groupRow, styles.groupRowLast]}>
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Catatan</Text>
                    <TextInput
                      style={[styles.rowInput, { color: colors.text }]}
                      placeholder="Opsional"
                      placeholderTextColor={colors.placeholder}
                      value={payNotes}
                      onChangeText={setPayNotes}
                      textAlign="right"
                    />
                  </View>
                </NeoCard>
              </>
            ) : null}

            {mode === 'addDebt' ? (
              <>
                <View style={styles.heroWrap}>
                  <View style={[styles.heroIcon, { backgroundColor: heroMeta.color }]}>
                    <HeroIcon size={26} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                  <Text style={[styles.heroStaticTitle, { color: colors.textSecondary }]}>
                    {obligation?.name || 'Tambah Utang'}
                  </Text>
                  <View style={styles.heroAmountRow}>
                    <Text style={[styles.heroPrefix, { color: colors.textSecondary }]}>Rp</Text>
                    <TextInput
                      style={[
                        styles.heroAmountInput,
                        {
                          color: colors.text,
                          fontSize: (addDebtAmt || '0').length > 10 ? 24 : (addDebtAmt || '0').length > 7 ? 28 : 34,
                          width: Math.max(
                            64,
                            (addDebtAmt || '0').length *
                              ((addDebtAmt || '0').length > 10 ? 17 : (addDebtAmt || '0').length > 7 ? 20 : 24) +
                              32
                          ),
                        },
                      ]}
                      placeholder="0"
                      placeholderTextColor={colors.placeholder}
                      keyboardType="numeric"
                      value={addDebtAmt}
                      onChangeText={(v) => {
                        LayoutAnimation.configureNext(
                          LayoutAnimation.create(120, LayoutAnimation.Types.easeOut, LayoutAnimation.Properties.opacity)
                        );
                        setAddDebtAmt(formatNumberWithDots(v));
                      }}
                    />
                  </View>
                </View>

                <NeoCard
                  bg={colors.navBg}
                  style={[styles.groupCard, { borderColor: colors.navBorder }]}
                >
                  {/* Row 1: Rekening (inline expandable list like Edit Transaksi) */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsDebtAccOpen((p) => !p)}
                    style={[styles.groupRow, { borderBottomColor: colors.divider }]}
                  >
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Rekening</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'flex-end' }}>
                      <Text style={{ fontFamily: appFonts.semibold, fontSize: 13.5, fontWeight: '600', color: colors.text }} numberOfLines={1}>
                        {addDebtAccId
                          ? filteredAccounts.find((a) => a.id === addDebtAccId)?.name || 'Hanya catat saldo'
                          : 'Hanya catat saldo'}
                      </Text>
                      <ChevronRight
                        size={15}
                        color={colors.textMuted}
                        style={{ transform: [{ rotate: isDebtAccOpen ? '90deg' : '0deg' }] }}
                      />
                    </View>
                  </TouchableOpacity>

                  {isDebtAccOpen ? (
                    <View
                      style={{
                        backgroundColor: colors.surfaceSubtle,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.divider,
                      }}
                    >
                      {[
                        { id: '', name: 'Hanya catat saldo utang' },
                        ...filteredAccounts.map((a) => ({ id: a.id, name: a.name })),
                      ].map((opt) => {
                        const active = addDebtAccId === opt.id;
                        return (
                          <TouchableOpacity
                            key={opt.id || 'none'}
                            onPress={() => {
                              setAddDebtAccId(opt.id);
                              setIsDebtAccOpen(false);
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              paddingHorizontal: 16,
                              paddingVertical: 12,
                              backgroundColor: active ? colors.primarySoft : 'transparent',
                            }}
                          >
                            <Text
                              style={{
                                fontFamily: active ? appFonts.semibold : appFonts.medium,
                                fontSize: 13.5,
                                color: active ? colors.primary : colors.text,
                              }}
                            >
                              {opt.name}
                            </Text>
                            {active ? <Check size={15} color={colors.primary} strokeWidth={2.5} /> : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}

                  {/* Row 2: Tanggal (clean inline value like Edit Transaksi) */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsDebtDateOpen(true)}
                    style={[styles.groupRow, { borderBottomColor: colors.divider }]}
                  >
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Tanggal</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontFamily: appFonts.semibold, fontSize: 13.5, fontWeight: '600', color: colors.text }}>
                        {formatDateDDMMYYYY(addDebtDate)}
                      </Text>
                      <ChevronRight size={15} color={colors.textMuted} />
                    </View>
                  </TouchableOpacity>
                  <DatePickerModal
                    visible={isDebtDateOpen}
                    value={addDebtDate}
                    onSelect={(v) => {
                      setAddDebtDate(v);
                      setIsDebtDateOpen(false);
                    }}
                    onClose={() => setIsDebtDateOpen(false)}
                  />

                  {/* Row 3: Cicilan / Bulan (Opsional) */}
                  <View style={[styles.groupRow, { borderBottomColor: colors.divider }]}>
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Cicilan / Bln</Text>
                    <View style={styles.inlineAmtWrap}>
                      <Text style={[styles.inlinePrefix, { color: colors.textMuted }]}>Rp</Text>
                      <TextInput
                        style={[styles.rowInput, { color: colors.text }]}
                        placeholder="Opsional"
                        placeholderTextColor={colors.placeholder}
                        keyboardType="numeric"
                        value={addDebtInstallment}
                        onChangeText={(v) => setAddDebtInstallment(formatNumberWithDots(v))}
                        textAlign="right"
                      />
                    </View>
                  </View>

                  {/* Row 4: Keterangan */}
                  <View style={[styles.groupRow, styles.groupRowLast]}>
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Keterangan</Text>
                    <TextInput
                      style={[styles.rowInput, { color: colors.text }]}
                      placeholder="Opsional"
                      placeholderTextColor={colors.placeholder}
                      value={addDebtNotes}
                      onChangeText={setAddDebtNotes}
                      textAlign="right"
                    />
                  </View>
                </NeoCard>
              </>
            ) : null}

            {mode === 'goalDeposit' || mode === 'goalWithdraw' ? (
              <>
                <View style={styles.heroWrap}>
                  <View style={[styles.heroIcon, { backgroundColor: heroMeta.color }]}>
                    <HeroIcon size={26} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                  <Text style={[styles.heroStaticTitle, { color: colors.textSecondary }]}>
                    {goal?.name || (mode === 'goalDeposit' ? 'Setor Tabungan' : 'Tarik Tabungan')}
                  </Text>
                  <View style={styles.heroAmountRow}>
                    <Text style={[styles.heroPrefix, { color: colors.textSecondary }]}>Rp</Text>
                    <TextInput
                      style={[styles.heroAmountInput, { color: colors.text }]}
                      placeholder="0"
                      placeholderTextColor={colors.placeholder}
                      keyboardType="numeric"
                      value={goalMutAmt}
                      onChangeText={(v) => setGoalMutAmt(formatNumberWithDots(v))}
                    />
                  </View>
                </View>

                <NeoCard
                  bg={colors.navBg}
                  style={[styles.groupCard, { borderColor: colors.navBorder }]}
                >
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsGoalAccOpen((p) => !p)}
                    style={[styles.groupRow, { borderBottomColor: colors.divider }]}
                  >
                    <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                      {mode === 'goalDeposit' ? 'Dari Rekening' : 'Ke Rekening'}
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        flex: 1,
                        justifyContent: 'flex-end',
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: appFonts.medium,
                          fontSize: 13,
                          fontWeight: '500',
                          color: goalMutAccId ? colors.text : colors.placeholder,
                          textAlign: 'right',
                          flexShrink: 1,
                        }}
                        numberOfLines={1}
                      >
                        {(() => {
                          const sel = filteredAccounts.find((a) => a.id === goalMutAccId);
                          return sel
                            ? `${sel.name} (${formatRupiah(Number(sel.current_balance || 0), isBalanceHidden)})`
                            : 'Pilih rekening...';
                        })()}
                      </Text>
                      <ChevronRight
                        size={15}
                        color={colors.textMuted}
                        strokeWidth={2.2}
                        style={{ transform: [{ rotate: isGoalAccOpen ? '90deg' : '0deg' }] }}
                      />
                    </View>
                  </TouchableOpacity>

                  {isGoalAccOpen ? (
                    <View
                      style={{
                        backgroundColor: colors.surfaceSubtle,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.divider,
                        paddingVertical: 4,
                      }}
                    >
                      <TextInput
                        placeholder="Cari rekening..."
                        placeholderTextColor={colors.placeholder}
                        value={goalAccQuery}
                        onChangeText={setGoalAccQuery}
                        style={{
                          fontFamily: appFonts.medium,
                          fontSize: 13,
                          color: colors.text,
                          borderBottomColor: colors.divider,
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          paddingHorizontal: 18,
                          paddingVertical: 10,
                        }}
                      />
                      {filteredAccounts
                        .filter((a) => a.name.toLowerCase().includes(goalAccQuery.trim().toLowerCase()))
                        .map((a) => {
                          const active = goalMutAccId === a.id;
                          return (
                            <TouchableOpacity
                              key={a.id}
                              onPress={() => {
                                setGoalMutAccId(a.id);
                                setIsGoalAccOpen(false);
                                setGoalAccQuery('');
                              }}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                paddingHorizontal: 18,
                                paddingVertical: 10,
                                backgroundColor: active ? colors.primarySoft : 'transparent',
                              }}
                            >
                              <Text
                                style={{
                                  fontFamily: appFonts.medium,
                                  fontSize: 13,
                                  fontWeight: '500',
                                  color: colors.text,
                                }}
                                numberOfLines={1}
                              >
                                {a.name} ({formatRupiah(Number(a.current_balance || 0), isBalanceHidden)})
                              </Text>
                              {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                            </TouchableOpacity>
                          );
                        })}
                    </View>
                  ) : null}

                  <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
                    <Text
                      style={{
                        fontFamily: appFonts.medium,
                        fontSize: 11,
                        fontWeight: '500',
                        color: colors.textMuted,
                      }}
                    >
                      Mutasi tabungan dicatat sebagai Transfer agar tidak memengaruhi Total Pengeluaran/Pemasukan.
                    </Text>
                  </View>
                </NeoCard>
              </>
            ) : null}
          </ScrollView>

          {isFormMode ? (
            <View
              style={[
                styles.bottomBar,
                {
                  paddingBottom: Math.max(insets.bottom, 12),
                  backgroundColor: theme.isDark
                    ? 'rgba(18, 19, 24, 0.92)'
                    : 'rgba(238, 242, 248, 0.92)',
                  borderTopColor: colors.border,
                },
              ]}
            >
              <NeoButton
                title="Batal"
                variant="secondary"
                onPress={() => navigation.goBack()}
                style={{ flex: 1, borderRadius: radius.pill }}
              />
              <NeoButton
                title={
                  mode === 'addObligation'
                    ? 'Simpan Tagihan'
                    : mode === 'addGoal'
                    ? 'Simpan Target'
                    : mode === 'payObligation'
                    ? 'Konfirmasi Bayar'
                    : mode === 'addDebt'
                    ? 'Simpan Tambahan'
                    : mode === 'goalDeposit'
                    ? 'Simpan Setoran'
                    : 'Tarik Dana'
                }
                variant="primary"
                onPress={
                  mode === 'addObligation'
                    ? handleCreateObligation
                    : mode === 'addGoal'
                    ? handleCreateGoal
                    : mode === 'payObligation'
                    ? handlePaySubmit
                    : mode === 'addDebt'
                    ? handleAddDebtSubmit
                    : mode === 'goalDeposit'
                    ? handleDepositGoal
                    : handleWithdrawGoal
                }
                loading={saving}
                style={{ flex: 1.4, borderRadius: radius.pill }}
              />
            </View>
          ) : null}
        </KeyboardAvoidingView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 16 },
  heroWrap: {
    alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 8,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroNameInput: {
    fontFamily: appFonts.semibold,
    fontSize: 16,
    width: '90%',
    paddingVertical: 4,
    marginBottom: 6,
  },
  heroStaticTitle: {
    fontFamily: appFonts.semibold,
    fontSize: 15,
    marginBottom: 6,
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPrefix: {
    fontFamily: appFonts.bold,
    fontSize: 22,
    marginRight: 2,
  },
  heroAmountInput: {
    fontFamily: appFonts.extrabold,
    fontSize: 36,
    textAlign: 'center',
    minWidth: 64,
    paddingHorizontal: 2,
    paddingVertical: 4,
    textAlignVertical: 'center',
  },
  segTrack: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 4,
    marginBottom: 16,
  },
  segItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  segLabel: {
    fontFamily: appFonts.bold,
    fontSize: 12,
  },
  groupCard: {
    padding: 0,
    overflow: 'hidden',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  groupRowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 13,
    minWidth: 96,
  },
  rowInput: {
    flex: 1,
    fontFamily: appFonts.semibold,
    fontSize: 13,
    paddingVertical: 0,
  },
  inlineAmtWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  inlinePrefix: {
    fontFamily: appFonts.semibold,
    fontSize: 13,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  emptyText: {
    fontFamily: appFonts.medium,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    padding: 16,
  },
  histRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
});
