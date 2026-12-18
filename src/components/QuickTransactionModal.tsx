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
import { X, AlertCircle } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { AccountingEngine } from '../lib/accounting';
import {
  formatNumberWithDots,
  formatRupiah,
  getTodayDateStr,
  parseRawNumber,
} from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoButton, NeoInput, NeoPickerField } from './ui/NeoUI';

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
      animationType="none"
      onRequestClose={closeQuickTx}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.dialog}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Catat Transaksi</Text>
            <TouchableOpacity onPress={closeQuickTx} style={styles.closeBtn}>
              <X size={16} color={neoColors.black} strokeWidth={3} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ maxHeight: 540 }}
            contentContainerStyle={{ padding: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            {errorMsg ? (
              <View style={styles.errorBox}>
                <AlertCircle size={15} color="#881337" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Segmented Type Selector */}
            <View style={styles.segmentWrap}>
              {(['expense', 'income', 'transfer'] as const).map((t) => {
                const active = type === t;
                const activeBg =
                  t === 'expense'
                    ? neoColors.roseBg
                    : t === 'income'
                    ? neoColors.emeraldBg
                    : neoColors.yellow;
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
                        borderWidth: 2,
                        borderColor: neoColors.black,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        active && { fontWeight: '900', color: neoColors.black },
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

            <NeoInput
              label="Tanggal (YYYY-MM-DD)"
              placeholder="2026-12-12"
              value={date}
              onChangeText={setDate}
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

            <View style={styles.footerRow}>
              <NeoButton
                title="Batal"
                variant="secondary"
                onPress={closeQuickTx}
                style={{ flex: 1 }}
              />
              <NeoButton
                title="Simpan Transaksi"
                variant="yellow"
                onPress={handleSubmit}
                loading={loading}
                style={{ flex: 1.4 }}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    padding: 14,
  },
  dialog: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderRightWidth: 6,
    borderColor: neoColors.black,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: neoColors.amberSoft,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '900',
    textTransform: 'uppercase',
    color: neoColors.black,
  },
  closeBtn: {
    padding: 5,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    backgroundColor: neoColors.roseBg,
    borderWidth: 2,
    borderColor: neoColors.black,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: '#881337',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: neoColors.bg,
    borderWidth: 2,
    borderColor: neoColors.black,
    borderRadius: 12,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: neoColors.muted,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: neoColors.black,
    marginTop: 4,
  },
});
