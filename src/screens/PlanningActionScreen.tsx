import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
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
  const [saving, setSaving] = useState(false);

  // Add Obligation
  const [oblName, setOblName] = useState('');
  const [oblType, setOblType] = useState<'bill' | 'debt' | 'installment' | 'receivable'>('debt');
  const [oblTotal, setOblTotal] = useState('');
  const [oblInstallment, setOblInstallment] = useState('');
  const [oblDueDate, setOblDueDate] = useState('');
  const [oblEntity, setOblEntity] = useState('');

  // Pay Obligation
  const [payAmount, setPayAmount] = useState(
    obligation ? formatNumberWithDots(obligation.remaining_amount) : ''
  );
  const [payAccId, setPayAccId] = useState(filteredAccounts[0]?.id || '');
  const [payDate, setPayDate] = useState(getTodayDateStr());
  const [payNotes, setPayNotes] = useState('');

  // Add Debt
  const [addDebtAmt, setAddDebtAmt] = useState('');
  const [addDebtAccId, setAddDebtAccId] = useState('');
  const [addDebtDate, setAddDebtDate] = useState(getTodayDateStr());
  const [addDebtNotes, setAddDebtNotes] = useState('');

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
      Alert.alert('Validasi', 'Nama tagihan / utang wajib diisi.');
      return;
    }
    const total = parseRawNumber(oblTotal);
    if (total <= 0) {
      Alert.alert('Validasi', 'Nominal harus lebih dari Rp0.');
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
    if (error) Alert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  async function handlePaySubmit() {
    if (!obligation || !session?.user?.id) return;
    const val = parseRawNumber(payAmount);
    if (val <= 0 || val > Number(obligation.remaining_amount)) {
      Alert.alert('Validasi', 'Nominal pembayaran tidak valid atau melebihi sisa tagihan.');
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
      Alert.alert('Gagal', oblErr.message);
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
      Alert.alert('Validasi', 'Nominal tambahan utang harus lebih dari Rp0.');
      return;
    }
    setSaving(true);
    const newTotal = Number(obligation.total_amount) + val;
    const newRemaining = Number(obligation.remaining_amount) + val;

    const { error } = await supabase
      .from('obligations')
      .update({
        total_amount: newTotal,
        remaining_amount: newRemaining,
        status: 'unpaid',
        updated_at: new Date().toISOString(),
      })
      .eq('id', obligation.id)
      .eq('user_id', session.user.id);

    if (error) {
      setSaving(false);
      Alert.alert('Gagal', error.message);
      return;
    }

    if (addDebtAccId) {
      const isReceivable = obligation.type === 'receivable';
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: isReceivable ? 'expense' : 'income',
        amount: Math.round(val),
        source_account_id: addDebtAccId,
        description: addDebtNotes.trim() || `Tambah Utang: ${obligation.name}`,
        date: addDebtDate || getTodayDateStr(),
        merchant_recipient: obligation.related_entity || null,
      });
    }

    setSaving(false);
    navigation.goBack();
    refresh();
  }

  async function handleCreateGoal() {
    if (!session?.user?.id || !goalName.trim()) {
      Alert.alert('Validasi', 'Nama target tabungan wajib diisi.');
      return;
    }
    const target = parseRawNumber(goalTarget);
    const curr = parseRawNumber(goalCurrent);
    if (target <= 0) {
      Alert.alert('Validasi', 'Target dana harus lebih dari Rp0.');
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
    if (error) Alert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  async function handleDepositGoal() {
    if (!goal || !session?.user?.id) return;
    const depVal = parseRawNumber(goalMutAmt);
    if (depVal <= 0) {
      Alert.alert('Validasi', 'Nominal setoran harus lebih dari Rp0.');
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
    if (error) Alert.alert('Gagal', error.message);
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
      Alert.alert('Validasi', 'Nominal penarikan melebihi saldo tabungan atau tidak valid.');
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
    if (error) Alert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.bg }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <NeoCard>
          {mode === 'addObligation' ? (
            <>
              <NeoInput label="Nama Tagihan / Utang" placeholder="Contoh: Cicilan HP / Utang Teman" value={oblName} onChangeText={setOblName} />
              <NeoPickerField
                label="Jenis"
                value={oblType}
                onSelect={(v) => setOblType(v as any)}
                options={[
                  { value: 'debt', label: 'Utang' },
                  { value: 'installment', label: 'Cicilan' },
                  { value: 'bill', label: 'Tagihan Rutin' },
                  { value: 'receivable', label: 'Piutang (Uang Dipinjam Orang)' },
                ]}
              />
              <NeoInput label="Total Nominal (Rp)" prefix="Rp" keyboardType="numeric" value={oblTotal} onChangeText={(v) => setOblTotal(formatNumberWithDots(v))} />
              <NeoInput label="Cicilan per Bulan (Opsional)" prefix="Rp" keyboardType="numeric" value={oblInstallment} onChangeText={(v) => setOblInstallment(formatNumberWithDots(v))} />
              <NeoInput label="Jatuh Tempo (YYYY-MM-DD)" placeholder="2026-12-25" value={oblDueDate} onChangeText={setOblDueDate} />
              <NeoInput label="Pihak Terkait (Opsional)" placeholder="Nama orang / bank" value={oblEntity} onChangeText={setOblEntity} />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Simpan" variant="yellow" onPress={handleCreateObligation} loading={saving} style={{ flex: 1.3 }} />
              </View>
            </>
          ) : null}

          {mode === 'payObligation' ? (
            <>
              <NeoInput label="Nominal Pembayaran (Rp)" prefix="Rp" keyboardType="numeric" value={payAmount} onChangeText={(v) => setPayAmount(formatNumberWithDots(v))} />
              <NeoPickerField
                label="Rekening Sumber"
                value={payAccId}
                onSelect={setPayAccId}
                options={filteredAccounts.map((a) => ({ value: a.id, label: a.name, subtitle: formatRupiah(a.current_balance, isBalanceHidden) }))}
              />
              <NeoInput label="Tanggal Bayar (YYYY-MM-DD)" value={payDate} onChangeText={setPayDate} />
              <NeoInput label="Catatan (Opsional)" value={payNotes} onChangeText={setPayNotes} />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Konfirmasi Bayar" variant="yellow" onPress={handlePaySubmit} loading={saving} style={{ flex: 1.4 }} />
              </View>
            </>
          ) : null}

          {mode === 'addDebt' ? (
            <>
              <NeoInput label="Nominal Tambahan (Rp)" prefix="Rp" keyboardType="numeric" value={addDebtAmt} onChangeText={(v) => setAddDebtAmt(formatNumberWithDots(v))} />
              <NeoPickerField
                label="Masuk ke Rekening (Opsional)"
                value={addDebtAccId}
                onSelect={setAddDebtAccId}
                options={[
                  { value: '', label: 'Hanya catat saldo utang' },
                  ...filteredAccounts.map((a) => ({ value: a.id, label: a.name })),
                ]}
              />
              <NeoInput label="Tanggal (YYYY-MM-DD)" value={addDebtDate} onChangeText={setAddDebtDate} />
              <NeoInput label="Keperluan / Keterangan" value={addDebtNotes} onChangeText={setAddDebtNotes} />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Simpan Tambahan" variant="yellow" onPress={handleAddDebtSubmit} loading={saving} style={{ flex: 1.4 }} />
              </View>
            </>
          ) : null}

          {mode === 'history' ? (
            histLoading ? (
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>Memuat riwayat...</Text>
            ) : histList.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Belum ada riwayat pembayaran.
              </Text>
            ) : (
              histList.map((h) => (
                <View
                  key={h.id}
                  style={[styles.histRow, { borderBottomColor: colors.divider }]}
                >
                  <View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text }}>
                      {formatDate(h.payment_date)}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: '500', color: colors.textMuted }}>
                      {h.notes || 'Cicilan'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: colors.incomeText }}>
                    {formatRupiah(h.amount, isBalanceHidden)}
                  </Text>
                </View>
              ))
            )
          ) : null}

          {mode === 'addGoal' ? (
            <>
              <NeoInput label="Nama Target" placeholder="Contoh: Dana Darurat / Nikah" value={goalName} onChangeText={setGoalName} />
              <NeoInput label="Target Dana (Rp)" prefix="Rp" keyboardType="numeric" value={goalTarget} onChangeText={(v) => setGoalTarget(formatNumberWithDots(v))} />
              <NeoInput label="Saldo Awal (Rp)" prefix="Rp" keyboardType="numeric" value={goalCurrent} onChangeText={(v) => setGoalCurrent(formatNumberWithDots(v))} />
              <NeoInput label="Tanggal Target (YYYY-MM-DD)" placeholder="2027-09-30" value={goalDate} onChangeText={setGoalDate} />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Buat Target" variant="yellow" onPress={handleCreateGoal} loading={saving} style={{ flex: 1.3 }} />
              </View>
            </>
          ) : null}

          {mode === 'goalDeposit' || mode === 'goalWithdraw' ? (
            <>
              <NeoInput
                label="Nominal (Rp)"
                prefix="Rp"
                keyboardType="numeric"
                value={goalMutAmt}
                onChangeText={(v) => setGoalMutAmt(formatNumberWithDots(v))}
              />
              <NeoPickerField
                label={mode === 'goalDeposit' ? 'Ambil dari Rekening' : 'Masukkan ke Rekening'}
                value={goalMutAccId}
                onSelect={setGoalMutAccId}
                options={filteredAccounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                  subtitle: formatRupiah(a.current_balance, isBalanceHidden),
                }))}
              />
              <Text style={{ fontSize: 11, fontWeight: '500', color: colors.textMuted, marginBottom: 12 }}>
                Mutasi tabungan dicatat sebagai Transfer agar tidak memengaruhi Total Pengeluaran/Pemasukan.
              </Text>
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton
                  title={mode === 'goalDeposit' ? 'Simpan Setoran' : 'Tarik Dana'}
                  variant="primary"
                  onPress={mode === 'goalDeposit' ? handleDepositGoal : handleWithdrawGoal}
                  loading={saving}
                  style={{ flex: 1.4 }}
                />
              </View>
            </>
          ) : null}
        </NeoCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 36 },
  footerRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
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
