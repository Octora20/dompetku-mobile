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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUpRight, ArrowDownRight, HelpCircle, Eye } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { AccountingEngine, ReconciliationReason } from '../lib/accounting';
import { Account } from '../types/database';
import {
  formatNumberWithDots,
  formatRupiah,
  getTodayDateStr,
  parseRawNumber,
} from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { DatePickerField } from '../components/DatePickerField';
import { NeoButton, NeoCard, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const ReconcileAccountScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const reconcileAcc: Account | undefined = route.params?.account;

  const { session, filteredAccounts, categories, isBalanceHidden, refresh } =
    useAppData();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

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
    <ScreenHeaderShell
      blurKey="ReconcileAccount"
      title="Rekonsiliasi Saldo"
      subtitle="Sesuaikan saldo tercatat dengan saldo nyata"
    >
      {(contentTopPadding) => (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}
        >
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingTop: contentTopPadding }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
        <NeoCard>
          <Text style={[styles.subHeader, { color: colors.textSecondary }]}>
            {reconcileAcc?.name} • {reconcileAcc?.bank_name}
          </Text>

          {reconcileErr ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.danger,
                },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.dangerText }]}>{reconcileErr}</Text>
            </View>
          ) : null}

          <View
            style={[
              styles.recordedBox,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '500', color: colors.textSecondary }}>
              Saldo Tercatat Saat Ini:
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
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
                    ? colors.incomeSoft
                    : diff < 0
                    ? colors.dangerSoft
                    : colors.primarySoft,
                borderColor:
                  diff === 0
                    ? colors.income
                    : diff < 0
                    ? colors.danger
                    : colors.primary,
              },
            ]}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.text }}>
              Selisih (Nyata − Tercatat)
            </Text>
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>
              {diff === 0
                ? 'Rp0 (Sesuai)'
                : `${diff > 0 ? '+' : '-'}${formatRupiah(Math.abs(diff))}`}
            </Text>
          </View>

          {hasDiff ? (
            <View style={{ marginTop: 14 }}>
              <Text style={[styles.sectionSubLabel, { color: colors.textMuted }]}>
                PENYEBAB SELISIH SALDO
              </Text>
              {(
                [
                  {
                    key: 'forgotten_expense',
                    title: '1. Pengeluaran terlupakan',
                    desc: 'Dicatat sebagai Expense. Memengaruhi Total Pengeluaran, Net Cash Flow & saldo.',
                    bg: colors.dangerSoft,
                    border: colors.danger,
                    icon: <ArrowUpRight size={14} color={colors.dangerText} strokeWidth={2.6} />,
                  },
                  {
                    key: 'forgotten_income',
                    title: '2. Pemasukan terlupakan',
                    desc: 'Dicatat sebagai Income. Memengaruhi Total Pemasukan, Net Cash Flow & saldo.',
                    bg: colors.incomeSoft,
                    border: colors.income,
                    icon: <ArrowDownRight size={14} color={colors.incomeText} strokeWidth={2.6} />,
                  },
                  {
                    key: 'unknown_adjustment',
                    title: '3. Selisih tidak diketahui',
                    desc: 'Dicatat sebagai Adjustment. Tidak memengaruhi Cash Flow, tetap ubah Total Saldo.',
                    bg: colors.warningSoft,
                    border: colors.warning,
                    icon: <HelpCircle size={14} color={colors.warningText} strokeWidth={2.4} />,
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
                    style={[
                      styles.reasonCard,
                      {
                        backgroundColor: selected ? opt.bg : colors.surfaceSubtle,
                        borderColor: selected ? opt.border : colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.reasonIcon,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      {opt.icon}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reasonTitle, { color: colors.text }]}>
                        {opt.title}
                      </Text>
                      <Text style={[styles.reasonDesc, { color: colors.textSecondary }]}>
                        {opt.desc}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              {isExpOrInc ? (
                <View
                  style={[
                    styles.detailBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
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
                          icon: getCategoryIconComponent(c.icon, 14, colors.text),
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
                  <DatePickerField
                    label="Tanggal Transaksi Sebenarnya"
                    value={txDate}
                    onChange={setTxDate}
                    placeholder="dd-mm-yyyy"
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
                <View
                  style={[
                    styles.detailBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <DatePickerField
                    label="Tanggal Penyesuaian"
                    value={txDate}
                    onChange={setTxDate}
                    placeholder="dd-mm-yyyy"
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

              <View
                style={[
                  styles.previewBox,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                  },
                ]}
              >
                <View style={styles.previewHeader}>
                  <Eye size={13} color={colors.primary} strokeWidth={2.4} />
                  <Text style={[styles.previewTitle, { color: colors.primary }]}>
                    PREVIEW DAMPAK REKONSILIASI
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewKey, { color: colors.textSecondary }]}>
                    Tipe Pencatatan:
                  </Text>
                  <Text style={[styles.previewVal, { color: colors.text }]}>
                    {reason === 'forgotten_expense'
                      ? 'Expense'
                      : reason === 'forgotten_income'
                      ? 'Income'
                      : 'Adjustment'}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewKey, { color: colors.textSecondary }]}>
                    Saldo {targetAcc?.name}:
                  </Text>
                  <Text style={[styles.previewVal, { color: colors.text }]}>
                    {formatRupiah(Number(targetAcc?.current_balance || 0))} →{' '}
                    {formatRupiah(projectedBal)}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewKey, { color: colors.textSecondary }]}>
                    Net Cash Flow:
                  </Text>
                  <Text style={[styles.previewVal, { color: colors.text }]}>
                    {reason === 'forgotten_income'
                      ? `+${formatRupiah(parsedTxAmt)}`
                      : reason === 'forgotten_expense'
                      ? `-${formatRupiah(parsedTxAmt)}`
                      : 'Tidak terpengaruh'}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewKey, { color: colors.textSecondary }]}>
                    Total Saldo Kas:
                  </Text>
                  <Text style={[styles.previewVal, { color: colors.text }]}>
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
              variant="primary"
              onPress={handleSubmitReconcile}
              loading={saving}
              style={{ flex: 1.3 }}
            />
          </View>
        </NeoCard>
      </ScrollView>
    </KeyboardAvoidingView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 36 },
  subHeader: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  errorBox: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: { fontFamily: appFonts.semibold, fontSize: 12, fontWeight: '600' },
  recordedBox: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diffBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  sectionSubLabel: {
    fontFamily: appFonts.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  reasonCard: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  reasonIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonTitle: { fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700' },
  reasonDesc: { fontFamily: appFonts.regular, fontSize: 11, fontWeight: '400', marginTop: 2 },
  detailBox: {
    marginTop: 6,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  previewBox: {
    marginTop: 12,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  previewTitle: { fontFamily: appFonts.bold, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  previewKey: { fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500' },
  previewVal: { fontFamily: appFonts.bold, fontSize: 11, fontWeight: '700' },
  footerRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
});
