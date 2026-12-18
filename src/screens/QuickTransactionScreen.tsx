import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AlertCircle } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { AccountingEngine } from '../lib/accounting';
import {
  formatNumberWithDots,
  formatRupiah,
  getTodayDateStr,
  parseRawNumber,
} from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoButton, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const QuickTransactionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const {
    session,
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
    if (filteredAccounts.length > 0 && !sourceAccountId) {
      setSourceAccountId(filteredAccounts[0].id);
    }
    setDate(getTodayDateStr());
    setErrorMsg('');
  }, [filteredAccounts, sourceAccountId]);

  const filteredCategories = categories.filter((c) =>
    type === 'income' ? c.type === 'income' : c.type === 'expense'
  );

  const accountOptions = filteredAccounts.map((a) => ({
    value: a.id,
    label: `${a.name} (${formatRupiah(Number(a.current_balance || 0), isBalanceHidden)})`,
  }));

  const categoryOptions = filteredCategories.map((c) => ({
    value: c.id,
    label: c.name,
    icon: getCategoryIconComponent(c.icon, 14),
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
      navigation.goBack();
      refresh();
    } else {
      setErrorMsg(res.message);
    }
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
          {errorMsg ? (
            <View style={styles.errorBox}>
              <AlertCircle size={15} color="#881337" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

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
              onPress={() => navigation.goBack()}
              style={{ flex: 1 }}
            />
            <NeoButton
              title="Simpan Transaksi"
              variant="yellow"
              loading={loading}
              onPress={handleSubmit}
              style={{ flex: 1.5 }}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: neoColors.bg,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
  },
  card: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 4,
    borderColor: neoColors.black,
    padding: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: neoColors.roseBg,
    borderWidth: 2,
    borderColor: neoColors.black,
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
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: neoColors.black,
    padding: 4,
    marginBottom: 14,
    gap: 4,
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
    marginTop: 6,
  },
});
