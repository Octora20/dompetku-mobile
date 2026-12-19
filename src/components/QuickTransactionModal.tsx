import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { X, AlertCircle } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { AccountingEngine } from '../lib/accounting';
import {
  formatNumberWithDots,
  formatRupiah,
  getTodayDateStr,
  parseRawNumber,
} from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoButton, NeoInput, NeoPickerField } from './ui/NeoUI';
import { DatePickerField } from './DatePickerField';

export const QuickTransactionModal: React.FC = () => {
  const {
    session,
    quickTxVisible,
    closeQuickTx,
    filteredAccounts,
    categories,
    selectedWorkspace,
    workspaces,
    isBalanceHidden,
    refresh,
  } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;

  const [type, setType] = useState<'expense' | 'income' | 'transfer'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sourceAccountId, setSourceAccountId] = useState('');
  const [destinationAccountId, setDestinationAccountId] = useState('');
  const [date, setDate] = useState(getTodayDateStr());
  const [merchantRecipient, setMerchantRecipient] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (quickTxVisible) {
      setDate(getTodayDateStr());
      setErrorMsg('');
      if (!sourceAccountId && filteredAccounts.length > 0) {
        setSourceAccountId(filteredAccounts[0].id);
      }
    }
  }, [quickTxVisible, filteredAccounts]);

  const filteredCategories = categories.filter((c) => c.type === type);

  const accountOptions = filteredAccounts.map((acc) => ({
    value: acc.id,
    label: acc.name,
    subtitle: `${acc.bank_name} • Saldo: ${formatRupiah(acc.current_balance, isBalanceHidden)}`,
    badge: acc.type.toUpperCase(),
  }));

  const categoryOptions = filteredCategories.map((c) => ({
    value: c.id,
    label: c.name,
  }));

  function resolveWorkspaceId(): string | undefined {
    if (selectedWorkspace === 'all') return undefined;
    if (['personal', 'business', 'shared'].includes(selectedWorkspace)) {
      return workspaces.find((w) => w.type === selectedWorkspace)?.id;
    }
    return selectedWorkspace;
  }

  async function handleSubmit() {
    if (!session?.user?.id) return;
    setLoading(true);
    setErrorMsg('');

    const parsedAmount = parseRawNumber(amount);
    const res = await AccountingEngine.recordTransaction({
      userId: session.user.id,
      workspaceId: resolveWorkspaceId(),
      type,
      amount: parsedAmount,
      categoryId: type !== 'transfer' ? categoryId || undefined : undefined,
      sourceAccountId: sourceAccountId || undefined,
      destinationAccountId: type === 'transfer' ? destinationAccountId || undefined : undefined,
      description: description.trim(),
      merchantRecipient: merchantRecipient.trim() || undefined,
      date: date.trim() || getTodayDateStr(),
      notes: notes.trim() || undefined,
    });

    setLoading(false);
    if (res.success) {
      setAmount('');
      setDescription('');
      setCategoryId('');
      setMerchantRecipient('');
      setNotes('');
      closeQuickTx();
      await refresh();
    } else {
      setErrorMsg(res.message);
    }
  }

  if (!quickTxVisible) return null;

  return (
    <Modal
      visible={quickTxVisible}
      transparent
      animationType="fade"
      onRequestClose={closeQuickTx}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { backgroundColor: colors.modalBackdrop }]}
      >
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: colors.surfaceStrong,
              borderColor: colors.borderStrong,
              ...theme.cardShadow,
            },
          ]}
        >
          <BlurView
            tint={theme.blurTint}
            intensity={theme.navBlurIntensity}
            blurReductionFactor={4}
          >
            <View
              style={[
                styles.header,
                {
                  borderBottomColor: colors.divider,
                  backgroundColor: colors.surfaceSubtle,
                },
              ]}
            >
              <Text style={[styles.headerTitle, { color: colors.text }]}>Catat Transaksi</Text>
              <TouchableOpacity
                onPress={closeQuickTx}
                style={[
                  styles.closeBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <X size={16} color={colors.text} strokeWidth={2.4} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 540 }}
              contentContainerStyle={{ padding: 16 }}
              keyboardShouldPersistTaps="handled"
            >
              {errorMsg ? (
                <View
                  style={[
                    styles.errorBox,
                    {
                      backgroundColor: colors.dangerSoft,
                      borderColor: colors.danger,
                    },
                  ]}
                >
                  <AlertCircle size={15} color={colors.dangerText} />
                  <Text style={[styles.errorText, { color: colors.dangerText }]}>{errorMsg}</Text>
                </View>
              ) : null}

              {/* Segmented Type Selector */}
              <View
                style={[
                  styles.segmentWrap,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                {(['expense', 'income', 'transfer'] as const).map((t) => {
                  const active = type === t;
                  const activeBg =
                    t === 'expense'
                      ? colors.expenseSoft
                      : t === 'income'
                      ? colors.incomeSoft
                      : colors.primarySoft;
                  const activeColor =
                    t === 'expense'
                      ? colors.expenseText
                      : t === 'income'
                      ? colors.incomeText
                      : colors.primary;
                  const label =
                    t === 'expense'
                      ? 'Pengeluaran'
                      : t === 'income'
                      ? 'Pemasukan'
                      : 'Transfer';
                  return (
                    <TouchableOpacity
                      key={t}
                      onPress={() => {
                        setType(t);
                        setCategoryId('');
                      }}
                      style={[
                        styles.segmentBtn,
                        active && {
                          backgroundColor: activeBg,
                          borderWidth: 1,
                          borderColor: activeColor,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          { color: colors.textSecondary },
                          active && { fontWeight: '700', color: activeColor },
                        ]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <NeoInput
                label="Nominal (Rp)"
                prefix="Rp"
                keyboardType="numeric"
                placeholder="0"
                value={amount}
                onChangeText={(val) => setAmount(formatNumberWithDots(val))}
              />

              <DatePickerField
                label="Tanggal"
                value={date}
                onChange={setDate}
              />

              <NeoInput
                label="Deskripsi Transaksi"
                placeholder="Contoh: Belanja Bulanan / Pembayaran Klien"
                value={description}
                onChangeText={setDescription}
              />

              <NeoPickerField
                label={type === 'transfer' ? 'Dari Rekening Asal' : 'Pilih Rekening'}
                value={sourceAccountId}
                options={accountOptions}
                onSelect={setSourceAccountId}
                searchable
                placeholder="Pilih rekening..."
              />

              {type === 'transfer' ? (
                <NeoPickerField
                  label="Ke Rekening Tujuan"
                  value={destinationAccountId}
                  options={accountOptions.filter((a) => a.value !== sourceAccountId)}
                  onSelect={setDestinationAccountId}
                  searchable
                  placeholder="Pilih rekening tujuan..."
                />
              ) : (
                <NeoPickerField
                  label="Kategori"
                  value={categoryId}
                  options={categoryOptions}
                  onSelect={setCategoryId}
                  searchable
                  placeholder="Pilih kategori (opsional)..."
                />
              )}

              <NeoInput
                label="Pihak Terkait / Toko (Opsional)"
                placeholder="Contoh: Alfamart, Gojek, Klien"
                value={merchantRecipient}
                onChangeText={setMerchantRecipient}
              />

              <NeoInput
                label="Catatan (Opsional)"
                placeholder="Catatan tambahan..."
                value={notes}
                onChangeText={setNotes}
              />

              <View style={[styles.footerRow, { borderTopColor: colors.divider }]}>
                <NeoButton
                  title="Batal"
                  variant="secondary"
                  onPress={closeQuickTx}
                  style={{ flex: 1 }}
                />
                <NeoButton
                  title="Simpan Transaksi"
                  variant="primary"
                  onPress={handleSubmit}
                  loading={loading}
                  style={{ flex: 1.4 }}
                />
              </View>
            </ScrollView>
          </BlurView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 14,
  },
  dialog: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontFamily: appFonts.bold,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  closeBtn: {
    padding: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderRadius: radius.md,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
  },
  segmentWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  segmentText: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    marginTop: 4,
  },
});
