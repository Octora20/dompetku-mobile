import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ArrowUpRight, ArrowDownRight, HelpCircle, Eye } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { AccountingEngine, ReconciliationReason } from '../lib/accounting';
import { Account } from '../types/database';
import {
  formatNumberWithDots,
  formatRupiah,
  getTodayDateStr,
  parseRawNumber,
} from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoButton, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const ReconcileAccountScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const reconcileAcc: Account | undefined = route.params?.account;

  const { session, filteredAccounts, categories, isBalanceHidden, refresh } =
    useAppData();

  const [actualBalanceInput, setActualBalanceInput] = useState(
    reconcileAcc ? formatNumberWithDots(reconcileAcc.current_balance) : '0'
  );
  const [reason, setReason] = useState<ReconciliationReason>('unknown_adjustment');
  const [reasonManual, setReasonManual] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [txAccountId, setTxAccountId] = useState(reconcileAcc?.id || '');
  const [txAmount, setTxAmount] = useState('');
  const [txAmountManual, setTxAmountManual] = useState(false);
  const [txDate, setTxDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');
  const [reconcileErr, setReconcileErr] = useState('');
  const [saving, setSaving] = useState(false);

  function handleActualChange(raw: string) {
    const formatted = formatNumberWithDots(raw);
    setActualBalanceInput(formatted);
    if (!reconcileAcc) return;
    const parsed = parseRawNumber(formatted);
    const diff = parsed - Number(reconcileAcc.current_balance || 0);
    if (!reasonManual) {
      if (diff < 0) setReason('forgotten_expense');
      else if (diff > 0) setReason('forgotten_income');
      else setReason('unknown_adjustment');
    }
    if (!txAmountManual) {
      setTxAmount(diff !== 0 ? formatNumberWithDots(Math.abs(diff)) : '');
    }
  }

  async function handleSubmitReconcile() {
    if (!reconcileAcc || !session?.user?.id) return;
    const parsedActual = parseRawNumber(actualBalanceInput);
    const parsedTxAmount = parseRawNumber(txAmount);
    const recorded = Number(reconcileAcc.current_balance || 0);
    const diff = parsedActual - recorded;

    if (diff === 0 && reason === 'unknown_adjustment') {
      navigation.goBack();
      return;
    }

    if (
      (reason === 'forgotten_expense' || reason === 'forgotten_income') &&
      parsedTxAmount <= 0
    ) {
      setReconcileErr('Nominal transaksi harus lebih besar dari Rp0.');
      return;
    }

    setSaving(true);
    setReconcileErr('');
    const res = await AccountingEngine.reconcileAccount({
      userId: session.user.id,
      accountId: reconcileAcc.id,
      actualBalance: parsedActual,
      recordedBalance: recorded,
      reason,
      categoryId: categoryId || undefined,
      transactionAccountId: txAccountId || reconcileAcc.id,
      transactionAmount: parsedTxAmount,
      transactionDate: txDate || getTodayDateStr(),
      description: notes,
      notes,
    });
    setSaving(false);

    if (res.success) {
      navigation.goBack();
      refresh();
    } else {
      setReconcileErr(res.message);
    }
  }

  const recordedBal = Number(reconcileAcc?.current_balance || 0);
  const parsedActual = parseRawNumber(actualBalanceInput);
  const diff = parsedActual - recordedBal;
  const hasDiff = diff !== 0;
  const isExpOrInc = reason === 'forgotten_expense' || reason === 'forgotten_income';
  const targetAcc =
    filteredAccounts.find((a) => a.id === txAccountId) || reconcileAcc;
  const parsedTxAmt = parseRawNumber(txAmount);

  let projectedBal = Number(targetAcc?.current_balance || 0);
  let balDelta = 0;
  if (reason === 'forgotten_expense') {
    balDelta = -parsedTxAmt;
    projectedBal -= parsedTxAmt;
  } else if (reason === 'forgotten_income') {
    balDelta = parsedTxAmt;
    projectedBal += parsedTxAmt;
  } else {
    balDelta = diff;
    projectedBal += diff;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.subHeader}>
            {reconcileAcc?.name} • {reconcileAcc?.bank_name}
          </Text>

          {reconcileErr ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{reconcileErr}</Text>
            </View>
          ) : null}

          <View style={styles.recordedBox}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>
              Saldo Tercatat Saat Ini:
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '900', color: neoColors.black }}>
              {formatRupiah(recordedBal)}
            </Text>
          </View>

          <NeoInput
            label="Saldo Nyata Sebenarnya (Rp)"
            prefix="Rp"
            keyboardType="numeric"
            value={actualBalanceInput}
            onChangeText={handleActualChange}
          />

          <View
            style={[
              styles.diffBanner,
              {
                backgroundColor:
                  diff === 0
                    ? neoColors.emeraldBg
                    : diff < 0
                    ? neoColors.roseBg
                    : neoColors.skyBg,
              },
            ]}
          >
            <Text style={{ fontSize: 11, fontWeight: '900', color: neoColors.black }}>
              Selisih (Nyata − Tercatat)
            </Text>
            <Text style={{ fontSize: 13, fontWeight: '900', color: neoColors.black }}>
              {diff === 0
                ? 'Rp0 (Sesuai)'
                : `${diff > 0 ? '+' : '-'}${formatRupiah(Math.abs(diff))}`}
            </Text>
          </View>

          {hasDiff ? (
            <View style={{ marginTop: 12 }}>
              <Text style={styles.sectionSubLabel}>PENYEBAB SELISIH SALDO</Text>
              {(
                [
                  {
                    key: 'forgotten_expense',
                    title: '1. Pengeluaran terlupakan',
                    desc: 'Dicatat sebagai Expense. Memengaruhi Total Pengeluaran, Net Cash Flow & saldo.',
                    bg: neoColors.roseBg,
                    icon: <ArrowUpRight size={14} color="#BE123C" strokeWidth={3} />,
                  },
                  {
                    key: 'forgotten_income',
                    title: '2. Pemasukan terlupakan',
                    desc: 'Dicatat sebagai Income. Memengaruhi Total Pemasukan, Net Cash Flow & saldo.',
                    bg: neoColors.emeraldBg,
                    icon: <ArrowDownRight size={14} color="#047857" strokeWidth={3} />,
                  },
                  {
                    key: 'unknown_adjustment',
                    title: '3. Selisih tidak diketahui',
                    desc: 'Dicatat sebagai Adjustment. Tidak memengaruhi Cash Flow, tetap ubah Total Saldo.',
                    bg: neoColors.amberBg,
                    icon: <HelpCircle size={14} color={neoColors.amberText} strokeWidth={2.5} />,
                  },
                ] as const
              ).map((opt) => {
                const selected = reason === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => {
                      setReason(opt.key);
                      setReasonManual(true);
                      setCategoryId('');
                      setReconcileErr('');
                    }}
                    style={[styles.reasonCard, selected && { backgroundColor: opt.bg }]}
                  >
                    <View style={styles.reasonIcon}>{opt.icon}</View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.reasonTitle}>{opt.title}</Text>
                      <Text style={styles.reasonDesc}>{opt.desc}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              {isExpOrInc ? (
                <View style={styles.detailBox}>
                  <NeoPickerField
                    label={`Kategori (${
                      reason === 'forgotten_expense' ? 'Pengeluaran' : 'Pemasukan'
                    })`}
                    value={categoryId}
                    onSelect={setCategoryId}
                    searchable
                    placeholder="Pilih kategori (opsional)..."
                    options={[
                      { value: '', label: 'Tanpa Kategori / Umum' },
                      ...categories
                        .filter((c) =>
                          reason === 'forgotten_expense'
                            ? c.type === 'expense'
                            : c.type === 'income'
                        )
                        .map((c) => ({
                          value: c.id,
                          label: c.name,
                          icon: getCategoryIconComponent(c.icon, 14),
                        })),
                    ]}
                  />
                  <NeoPickerField
                    label="Rekening"
                    value={txAccountId}
                    onSelect={setTxAccountId}
                    options={filteredAccounts.map((a) => ({
                      value: a.id,
                      label: a.name,
                      subtitle: formatRupiah(a.current_balance, isBalanceHidden),
                    }))}
                  />
                  <NeoInput
                    label="Nominal Transaksi (Rp)"
                    prefix="Rp"
                    keyboardType="numeric"
                    value={txAmount}
                    onChangeText={(v) => {
                      setTxAmountManual(true);
                      setTxAmount(formatNumberWithDots(v));
                    }}
                  />
                  <NeoInput
                    label="Tanggal Transaksi Sebenarnya"
                    value={txDate}
                    onChangeText={setTxDate}
                    placeholder="YYYY-MM-DD"
                  />
                  <NeoInput
                    label="Deskripsi / Catatan"
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Contoh: Lupa catat beli kopi / cashback"
                    containerStyle={{ marginBottom: 0 }}
                  />
                </View>
              ) : (
                <View style={styles.detailBox}>
                  <NeoInput
                    label="Tanggal Penyesuaian"
                    value={txDate}
                    onChangeText={setTxDate}
                    placeholder="YYYY-MM-DD"
                  />
                  <NeoInput
                    label="Catatan Penyesuaian"
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Contoh: Selisih kas fisik / biaya admin"
                    containerStyle={{ marginBottom: 0 }}
                  />
                </View>
              )}

              <View style={styles.previewBox}>
                <View style={styles.previewHeader}>
                  <Eye size={13} color={neoColors.black} strokeWidth={2.5} />
                  <Text style={styles.previewTitle}>PREVIEW DAMPAK REKONSILIASI</Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={styles.previewKey}>Tipe Pencatatan:</Text>
                  <Text style={styles.previewVal}>
                    {reason === 'forgotten_expense'
                      ? 'Expense'
                      : reason === 'forgotten_income'
                      ? 'Income'
                      : 'Adjustment'}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={styles.previewKey}>Saldo {targetAcc?.name}:</Text>
                  <Text style={styles.previewVal}>
                    {formatRupiah(Number(targetAcc?.current_balance || 0))} →{' '}
                    {formatRupiah(projectedBal)}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={styles.previewKey}>Net Cash Flow:</Text>
                  <Text style={styles.previewVal}>
                    {reason === 'forgotten_income'
                      ? `+${formatRupiah(parsedTxAmt)}`
                      : reason === 'forgotten_expense'
                      ? `-${formatRupiah(parsedTxAmt)}`
                      : 'Tidak terpengaruh'}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={styles.previewKey}>Total Saldo Kas:</Text>
                  <Text style={styles.previewVal}>
                    {balDelta >= 0 ? '+' : '-'}
                    {formatRupiah(Math.abs(balDelta))}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          <View style={styles.footerRow}>
            <NeoButton
              title="Batal"
              variant="secondary"
              onPress={() => navigation.goBack()}
              style={{ flex: 1 }}
            />
            <NeoButton
              title={!hasDiff && reason === 'unknown_adjustment' ? 'Tutup' : 'Simpan'}
              variant="yellow"
              onPress={handleSubmitReconcile}
              loading={saving}
              style={{ flex: 1.3 }}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: neoColors.bg },
  scrollContent: { padding: 16, paddingBottom: 36 },
  card: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 4,
    borderColor: neoColors.black,
    padding: 16,
  },
  subHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: neoColors.muted,
    marginBottom: 12,
  },
  errorBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: neoColors.roseBg,
    borderWidth: 2,
    borderColor: neoColors.black,
    marginBottom: 10,
  },
  errorText: { fontSize: 12, fontWeight: '800', color: '#881337' },
  recordedBox: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: neoColors.black,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diffBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: neoColors.black,
  },
  sectionSubLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: neoColors.muted,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  reasonCard: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  reasonIcon: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonTitle: { fontSize: 12, fontWeight: '900', color: neoColors.black },
  reasonDesc: { fontSize: 10, fontWeight: '600', color: '#334155', marginTop: 2 },
  detailBox: {
    marginTop: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: neoColors.black,
  },
  previewBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: neoColors.amberSoft,
    borderWidth: 2,
    borderColor: neoColors.black,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  previewTitle: { fontSize: 10, fontWeight: '900', color: neoColors.black },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  previewKey: { fontSize: 11, fontWeight: '700', color: '#334155' },
  previewVal: { fontSize: 11, fontWeight: '900', color: neoColors.black },
  footerRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
});
