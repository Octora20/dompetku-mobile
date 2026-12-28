import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  LayoutAnimation,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, ChevronRight, Check, Camera, ArrowUpDown } from 'lucide-react-native';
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
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';
import { DatePickerModal, formatDateDDMMYYYY } from '../components/DatePickerField';
import { getCategoryIconComponent } from '../lib/categoryIcons';
import {
  fetchReceiptQuota,
  pickReceiptImage,
  scanReceiptWithAI,
  ReceiptScanQuota,
} from '../lib/receiptScanner';

export const QuickTransactionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const {
    session,
    filteredAccounts,
    categories,
    selectedWorkspace,
    workspaces,
    isBalanceHidden,
    refresh,
  } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const initialType: 'expense' | 'income' | 'transfer' =
    route.params?.initialType === 'transfer' ||
    route.params?.initialType === 'income' ||
    route.params?.initialType === 'expense'
      ? route.params.initialType
      : 'expense';

  const [type, setType] = useState<'expense' | 'income' | 'transfer'>(initialType);
  const [amount, setAmount] = useState('');
  const [adminFee, setAdminFee] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sourceAccountId, setSourceAccountId] = useState(
    route.params?.sourceAccountId || ''
  );
  const [destinationAccountId, setDestinationAccountId] = useState(
    route.params?.destinationAccountId || ''
  );
  const [date, setDate] = useState(getTodayDateStr());
  const [merchantRecipient, setMerchantRecipient] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [openPicker, setOpenPicker] = useState<'source' | 'dest' | 'category' | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const togglePicker = (target: 'source' | 'dest' | 'category') => {
    setPickerQuery('');
    setOpenPicker((prev) => (prev === target ? null : target));
  };

  useEffect(() => {
    if (route.params?.initialType) {
      setType(route.params.initialType);
    }
    if (route.params?.sourceAccountId) {
      setSourceAccountId(route.params.sourceAccountId);
    }
    if (route.params?.destinationAccountId) {
      setDestinationAccountId(route.params.destinationAccountId);
    }
  }, [
    route.params?.initialType,
    route.params?.sourceAccountId,
    route.params?.destinationAccountId,
  ]);

  useEffect(() => {
    if (filteredAccounts.length > 0 && !sourceAccountId) {
      setSourceAccountId(filteredAccounts[0].id);
    }
    setDate(getTodayDateStr());
    setErrorMsg('');
  }, [filteredAccounts, sourceAccountId]);

  const [scanning, setScanning] = useState(false);
  const [scanQuota, setScanQuota] = useState<ReceiptScanQuota | null>(null);

  useEffect(() => {
    if (!session?.user?.id) return;
    fetchReceiptQuota(session.user.id)
      .then(setScanQuota)
      .catch(() => {
        // silent fallback if migration not yet applied
      });
  }, [session?.user?.id]);

  async function runReceiptScan(source: 'camera' | 'gallery') {
    if (scanning) return;
    try {
      const picked = await pickReceiptImage(source);
      if (!picked) return;

      setScanning(true);
      setErrorMsg('');

      const catNames = filteredCategories.map((c) => c.name);
      const res = await scanReceiptWithAI(picked.base64, picked.mimeType, catNames);

      if (res.quota) {
        setScanQuota(res.quota);
      }

      if (!res.success || !res.data) {
        Alert.alert(
          res.code === 'QUOTA_EXCEEDED' ? 'Kuota Scan Habis' : 'Gagal Scan Struk',
          res.error || 'Tidak dapat membaca detail struk. Coba foto yang lebih jelas.'
        );
        return;
      }

      if (res.data.amount && res.data.amount > 0) {
        setAmount(formatNumberWithDots(String(res.data.amount)));
      }
      if (res.data.merchant) {
        setMerchantRecipient(res.data.merchant);
      }
      if (res.data.description) {
        setDescription(res.data.description);
      }
      if (res.data.date && /^\d{4}-\d{2}-\d{2}$/.test(res.data.date)) {
        setDate(res.data.date);
      }
      if (res.data.category) {
        const matched = filteredCategories.find(
          (c) => c.name.toLowerCase() === res.data!.category!.toLowerCase()
        );
        if (matched) {
          setCategoryId(matched.id);
        }
      }
    } catch (err) {
      Alert.alert(
        'Gagal Scan Struk',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat membuka kamera/galeri.'
      );
    } finally {
      setScanning(false);
    }
  }

  function handlePressScan() {
    if (scanning) return;
    Alert.alert('Scan Struk dengan AI', 'Pilih sumber foto struk:', [
      { text: 'Kamera', onPress: () => runReceiptScan('camera') },
      { text: 'Galeri', onPress: () => runReceiptScan('gallery') },
      { text: 'Batal', style: 'cancel' },
    ]);
  }

  const filteredCategories = categories.filter((c) =>
    type === 'income' ? c.type === 'income' : c.type === 'expense'
  );

  const selectedSource = filteredAccounts.find((a) => a.id === sourceAccountId);
  const selectedDest = filteredAccounts.find((a) => a.id === destinationAccountId);
  const selectedCat = filteredCategories.find((c) => c.id === categoryId);

  const heroColor =
    type === 'income' ? colors.income : type === 'transfer' ? colors.primary : colors.orange;
  const signPrefix = type === 'income' ? '+Rp' : type === 'transfer' ? 'Rp' : '-Rp';

  function resolveWorkspaceId(): string | undefined {
    if (selectedWorkspace === 'all') return undefined;
    if (['personal', 'business', 'shared'].includes(selectedWorkspace)) {
      return workspaces.find((w) => w.type === selectedWorkspace)?.id;
    }
    return selectedWorkspace;
  }

  function handleSwapAccounts() {
    if (!sourceAccountId && !destinationAccountId) return;
    LayoutAnimation.configureNext(
      LayoutAnimation.create(120, LayoutAnimation.Types.easeOut, LayoutAnimation.Properties.opacity)
    );
    const prevSource = sourceAccountId;
    setSourceAccountId(destinationAccountId);
    setDestinationAccountId(prevSource);
    setOpenPicker(null);
  }

  async function handleSubmit() {
    if (!session?.user?.id) return;
    setLoading(true);
    setErrorMsg('');

    const parsedAmount = parseRawNumber(amount);
    const parsedAdminFee = type === 'transfer' ? parseRawNumber(adminFee) : 0;
    const autoTransferDesc =
      type === 'transfer'
        ? `Transfer ${selectedSource?.name || 'Asal'} → ${selectedDest?.name || 'Tujuan'}`
        : '';
    const finalDescription = description.trim() || autoTransferDesc;
    const finalDate = date.trim() || getTodayDateStr();
    const workspaceId = resolveWorkspaceId();

    const res = await AccountingEngine.recordTransaction({
      userId: session.user.id,
      workspaceId,
      type,
      amount: parsedAmount,
      categoryId: type !== 'transfer' ? categoryId || undefined : undefined,
      sourceAccountId: sourceAccountId || undefined,
      destinationAccountId: type === 'transfer' ? destinationAccountId || undefined : undefined,
      description: finalDescription,
      merchantRecipient: merchantRecipient.trim() || undefined,
      date: finalDate,
      notes: notes.trim() || undefined,
    });

    if (res.success && type === 'transfer' && parsedAdminFee > 0) {
      const feeRes = await AccountingEngine.recordTransaction({
        userId: session.user.id,
        workspaceId,
        type: 'expense',
        amount: parsedAdminFee,
        sourceAccountId: sourceAccountId || undefined,
        description: `Biaya admin ${finalDescription}`,
        merchantRecipient: merchantRecipient.trim() || undefined,
        date: finalDate,
        notes: 'Biaya admin transfer otomatis',
      });
      if (!feeRes.success) {
        setLoading(false);
        Alert.alert(
          'Transfer Tersimpan',
          `Transfer berhasil, tetapi biaya admin gagal dicatat: ${feeRes.message}`
        );
        navigation.goBack();
        refresh();
        return;
      }
    }

    setLoading(false);
    if (res.success) {
      navigation.goBack();
      refresh();
    } else {
      setErrorMsg(res.message);
    }
  }

  return (
    <ScreenHeaderShell
      blurKey="QuickTransaction"
      title="Catat Transaksi"
      subtitle="Tambah pemasukan, pengeluaran atau transfer"
    >
      {(contentTopPadding) => (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingTop: contentTopPadding },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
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

        {/* Hero Section (Icon Circle + Description + Big Amount + Type Pills) */}
        <View style={styles.heroWrap}>
          <View style={[styles.heroIconCircle, { backgroundColor: heroColor }]}>
            {getCategoryIconComponent(selectedCat?.icon, 24, '#FFFFFF')}
          </View>

          <TextInput
            placeholder={
              type === 'transfer'
                ? `Otomatis: Transfer ${selectedSource?.name || 'Asal'} → ${selectedDest?.name || 'Tujuan'}`
                : 'Deskripsi transaksi...'
            }
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            style={[styles.heroDescInput, { color: colors.textSecondary }]}
          />

          <View style={styles.heroAmountRow}>
            <Text style={[styles.heroSign, { color: colors.textSecondary }]}>{signPrefix}</Text>
            <TextInput
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={colors.placeholder}
              value={amount}
              onChangeText={(val) => {
                LayoutAnimation.configureNext(
                  LayoutAnimation.create(120, LayoutAnimation.Types.easeOut, LayoutAnimation.Properties.opacity)
                );
                setAmount(formatNumberWithDots(val));
              }}
              style={[
                styles.heroAmountInput,
                {
                  color: colors.text,
                  fontSize: (amount || '0').length > 10 ? 24 : (amount || '0').length > 7 ? 28 : 34,
                  width: Math.max(
                    64,
                    (amount || '0').length *
                      ((amount || '0').length > 10 ? 17 : (amount || '0').length > 7 ? 20 : 24) +
                      32
                  ),
                },
              ]}
            />
          </View>

          {type === 'transfer' && selectedSource && Number(selectedSource.current_balance || 0) > 0 ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                const maxBalance = Math.max(0, Math.round(Number(selectedSource.current_balance || 0)));
                const fee = parseRawNumber(adminFee);
                const transferAmount = Math.max(0, maxBalance - fee);
                LayoutAnimation.configureNext(
                  LayoutAnimation.create(120, LayoutAnimation.Types.easeOut, LayoutAnimation.Properties.opacity)
                );
                setAmount(formatNumberWithDots(String(transferAmount)));
              }}
              style={[
                styles.useAllBtn,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primary,
                },
              ]}
            >
              <Text style={[styles.useAllBtnText, { color: colors.primary }]}>
                Semua ({formatRupiah(Number(selectedSource.current_balance || 0), isBalanceHidden)})
              </Text>
            </TouchableOpacity>
          ) : null}

          <View
            style={[
              styles.typePillRow,
              {
                backgroundColor: colors.navBg,
                borderColor: colors.navBorder,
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
              const activeFg =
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
                    setOpenPicker(null);
                  }}
                  style={[
                    styles.typePillBtn,
                    active && {
                      backgroundColor: activeBg,
                      borderWidth: 1,
                      borderColor: activeFg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typePillText,
                      { color: colors.textSecondary },
                      active && { fontFamily: appFonts.bold, fontWeight: '700', color: activeFg },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* iOS Grouped List Card */}
        <NeoCard bg={colors.navBg} style={{ borderColor: colors.navBorder, padding: 0, overflow: 'hidden' }}>
          {/* Rekening Asal/Tujuan untuk Transfer, atau Kategori + Dompet */}
          {type === 'transfer' ? (
            <>
              <TouchableOpacity
                onPress={() => togglePicker('source')}
                style={[styles.groupRow, { borderBottomColor: colors.divider }]}
              >
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Dari Rekening</Text>
                <View style={styles.pickerRight}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pickerVal,
                      { color: selectedSource ? colors.text : colors.placeholder },
                    ]}
                  >
                    {selectedSource
                      ? `${selectedSource.name} (${formatRupiah(Number(selectedSource.current_balance || 0), isBalanceHidden)})`
                      : 'Pilih rekening...'}
                  </Text>
                  <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
                </View>
              </TouchableOpacity>
              {openPicker === 'source' ? (
                <View style={[styles.inlineList, { backgroundColor: colors.surfaceSubtle, borderBottomColor: colors.divider }]}>
                  <TextInput
                    placeholder="Cari rekening..."
                    placeholderTextColor={colors.placeholder}
                    value={pickerQuery}
                    onChangeText={setPickerQuery}
                    style={[styles.pickerSearch, { color: colors.text, borderBottomColor: colors.divider }]}
                  />
                  {filteredAccounts
                    .filter((a) => a.name.toLowerCase().includes(pickerQuery.trim().toLowerCase()))
                    .map((a) => {
                      const active = a.id === sourceAccountId;
                      return (
                        <TouchableOpacity
                          key={a.id}
                          onPress={() => {
                            setSourceAccountId(a.id);
                            setOpenPicker(null);
                            setPickerQuery('');
                          }}
                          style={[styles.inlineOption, active && { backgroundColor: colors.primarySoft }]}
                        >
                          <Text style={[styles.inlineOptionText, { color: colors.text }]}>
                            {a.name} ({formatRupiah(Number(a.current_balance || 0), isBalanceHidden)})
                          </Text>
                          {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                        </TouchableOpacity>
                      );
                    })}
                </View>
              ) : null}

              {/* Swap button untuk mode Transfer */}
              <View
                style={[
                  styles.swapRow,
                  { borderBottomColor: colors.divider, backgroundColor: colors.surfaceSubtle },
                ]}
              >
                <Text style={[styles.swapHint, { color: colors.textMuted }]}>
                  Tukar rekening asal & tujuan
                </Text>
                <TouchableOpacity
                  onPress={handleSwapAccounts}
                  activeOpacity={0.75}
                  style={[
                    styles.swapBtn,
                    { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                  ]}
                >
                  <ArrowUpDown size={13} color={colors.primary} strokeWidth={2.4} />
                  <Text style={[styles.swapBtnText, { color: colors.primary }]}>Swap</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => togglePicker('dest')}
                style={[styles.groupRow, { borderBottomColor: colors.divider }]}
              >
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Ke Rekening</Text>
                <View style={styles.pickerRight}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pickerVal,
                      { color: selectedDest ? colors.text : colors.placeholder },
                    ]}
                  >
                    {selectedDest
                      ? `${selectedDest.name} (${formatRupiah(Number(selectedDest.current_balance || 0), isBalanceHidden)})`
                      : 'Pilih tujuan...'}
                  </Text>
                  <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
                </View>
              </TouchableOpacity>
              {openPicker === 'dest' ? (
                <View style={[styles.inlineList, { backgroundColor: colors.surfaceSubtle, borderBottomColor: colors.divider }]}>
                  <TextInput
                    placeholder="Cari rekening tujuan..."
                    placeholderTextColor={colors.placeholder}
                    value={pickerQuery}
                    onChangeText={setPickerQuery}
                    style={[styles.pickerSearch, { color: colors.text, borderBottomColor: colors.divider }]}
                  />
                  {filteredAccounts
                    .filter((a) => a.id !== sourceAccountId)
                    .filter((a) => a.name.toLowerCase().includes(pickerQuery.trim().toLowerCase()))
                    .map((a) => {
                      const active = a.id === destinationAccountId;
                      return (
                        <TouchableOpacity
                          key={a.id}
                          onPress={() => {
                            setDestinationAccountId(a.id);
                            setOpenPicker(null);
                            setPickerQuery('');
                          }}
                          style={[styles.inlineOption, active && { backgroundColor: colors.primarySoft }]}
                        >
                          <Text style={[styles.inlineOptionText, { color: colors.text }]}>
                            {a.name} ({formatRupiah(Number(a.current_balance || 0), isBalanceHidden)})
                          </Text>
                          {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                        </TouchableOpacity>
                      );
                    })}
                </View>
              ) : null}
            </>
          ) : (
            <>
              <TouchableOpacity
                onPress={() => togglePicker('category')}
                style={[styles.groupRow, { borderBottomColor: colors.divider }]}
              >
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Kategori</Text>
                <View style={styles.pickerRight}>
                  {selectedCat ? (
                    <View style={[styles.miniCircle, { backgroundColor: heroColor }]}>
                      {getCategoryIconComponent(selectedCat.icon, 11, '#FFFFFF')}
                    </View>
                  ) : null}
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pickerVal,
                      { color: selectedCat ? colors.text : colors.placeholder },
                    ]}
                  >
                    {selectedCat ? selectedCat.name : 'Opsional...'}
                  </Text>
                  <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
                </View>
              </TouchableOpacity>
              {openPicker === 'category' ? (
                <View style={[styles.inlineList, { backgroundColor: colors.surfaceSubtle, borderBottomColor: colors.divider }]}>
                  <TextInput
                    placeholder="Cari kategori..."
                    placeholderTextColor={colors.placeholder}
                    value={pickerQuery}
                    onChangeText={setPickerQuery}
                    style={[styles.pickerSearch, { color: colors.text, borderBottomColor: colors.divider }]}
                  />
                  {filteredCategories
                    .filter((c) => c.name.toLowerCase().includes(pickerQuery.trim().toLowerCase()))
                    .map((c) => {
                      const active = c.id === categoryId;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          onPress={() => {
                            setCategoryId(c.id);
                            setOpenPicker(null);
                            setPickerQuery('');
                          }}
                          style={[styles.inlineOption, active && { backgroundColor: colors.primarySoft }]}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            {getCategoryIconComponent(c.icon, 14, colors.text)}
                            <Text style={[styles.inlineOptionText, { color: colors.text }]}>{c.name}</Text>
                          </View>
                          {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                        </TouchableOpacity>
                      );
                    })}
                </View>
              ) : null}

              {/* Rekening */}
              <TouchableOpacity
                onPress={() => setOpenPicker(openPicker === 'source' ? null : 'source')}
                style={[styles.groupRow, { borderBottomColor: colors.divider }]}
              >
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Dompet</Text>
                <View style={styles.pickerRight}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pickerVal,
                      { color: selectedSource ? colors.text : colors.placeholder },
                    ]}
                  >
                    {selectedSource
                      ? `${selectedSource.name} (${formatRupiah(Number(selectedSource.current_balance || 0), isBalanceHidden)})`
                      : 'Pilih rekening...'}
                  </Text>
                  <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
                </View>
              </TouchableOpacity>
              {openPicker === 'source' ? (
                <View style={[styles.inlineList, { backgroundColor: colors.surfaceSubtle, borderBottomColor: colors.divider }]}>
                  {filteredAccounts.map((a) => {
                    const active = a.id === sourceAccountId;
                    return (
                      <TouchableOpacity
                        key={a.id}
                        onPress={() => {
                          setSourceAccountId(a.id);
                          setOpenPicker(null);
                        }}
                        style={[styles.inlineOption, active && { backgroundColor: colors.primarySoft }]}
                      >
                        <Text style={[styles.inlineOptionText, { color: colors.text }]}>
                          {a.name} ({formatRupiah(Number(a.current_balance || 0), isBalanceHidden)})
                        </Text>
                        {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}
            </>
          )}

          {/* Biaya Admin (khusus Transfer) */}
          {type === 'transfer' ? (
            <View style={[styles.groupRow, { borderBottomColor: colors.divider }]}>
              <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Biaya Admin</Text>
              <TextInput
                keyboardType="numeric"
                placeholder="0 (opsional)"
                placeholderTextColor={colors.placeholder}
                value={adminFee}
                onChangeText={(val) => setAdminFee(formatNumberWithDots(val))}
                style={[styles.rowInput, { color: colors.text }]}
              />
            </View>
          ) : null}

          {/* Waktu / Tanggal */}
          <TouchableOpacity
            onPress={() => setDatePickerOpen(true)}
            style={[styles.groupRow, { borderBottomColor: colors.divider }]}
          >
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Tanggal</Text>
            <View style={styles.pickerRight}>
              <Text style={[styles.pickerVal, { color: colors.text }]}>{formatDateDDMMYYYY(date)}</Text>
              <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
            </View>
          </TouchableOpacity>
          <DatePickerModal
            visible={datePickerOpen}
            value={date}
            onSelect={setDate}
            onClose={() => setDatePickerOpen(false)}
            title="Pilih Tanggal"
          />

          {/* Toko / Pihak */}
          <View style={[styles.groupRow, { borderBottomColor: colors.divider }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Toko / Pihak</Text>
            <TextInput
              placeholder="Opsional"
              placeholderTextColor={colors.placeholder}
              value={merchantRecipient}
              onChangeText={setMerchantRecipient}
              style={[styles.rowInput, { color: colors.text }]}
            />
          </View>

          {/* Catatan */}
          <View style={[styles.groupRow, { borderBottomWidth: 0 }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Catatan</Text>
            <TextInput
              placeholder="Catatan tambahan..."
              placeholderTextColor={colors.placeholder}
              value={notes}
              onChangeText={setNotes}
              style={[styles.rowInput, { color: colors.text }]}
            />
          </View>
        </NeoCard>

        {/* Upload Struk (Coming Soon) */}
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={scanning}
          onPress={handlePressScan}
          style={{ marginTop: 12 }}
        >
          <NeoCard
            bg={colors.navBg}
            style={[
              styles.receiptCard,
              { borderColor: colors.navBorder },
            ]}
          >
            <View style={[styles.receiptIconBox, { backgroundColor: colors.surfaceSubtle }]}>
              {scanning ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Camera size={20} color={colors.textSecondary} strokeWidth={2} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.receiptTitle, { color: colors.text }]}>
                {scanning ? 'Memindai Struk...' : 'Foto / Upload Struk'}
              </Text>
              <Text style={[styles.receiptSub, { color: colors.textMuted }]}>
                {scanning
                  ? 'AI sedang membaca detail transaksi'
                  : scanQuota
                    ? `Sisa ${scanQuota.remaining}/${scanQuota.limit} scan bulan ini (${scanQuota.plan === 'pro' ? 'Pro' : 'Free'})`
                    : 'Scan struk untuk isi detail otomatis'}
              </Text>
            </View>
            <NeoBadge
              label={scanning ? 'AI' : scanQuota?.plan === 'pro' ? 'Pro AI' : 'AI Scan'}
              bg={colors.primarySoft}
              color={colors.primary}
            />
          </NeoCard>
        </TouchableOpacity>

        <View style={{ flex: 1 }} />

        <View style={[styles.footerRow, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <NeoButton
            title="Batal"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={{ flex: 1, borderRadius: radius.pill }}
          />
          <NeoButton
            title="Simpan Transaksi"
            variant="primary"
            loading={loading}
            onPress={handleSubmit}
            style={{ flex: 1.5, borderRadius: radius.pill }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 16, paddingBottom: 16 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
  },
  heroWrap: {
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  heroIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  heroDescInput: {
    fontFamily: appFonts.semibold,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    minWidth: 180,
    paddingVertical: 2,
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
  },
  heroSign: {
    fontFamily: appFonts.bold,
    fontSize: 20,
    fontWeight: '700',
  },
  heroAmountInput: {
    fontFamily: appFonts.black,
    fontSize: 34,
    fontWeight: '900',
    textAlign: 'center',
    maxWidth: '78%',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  typePillRow: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginTop: 6,
  },
  typePillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  typePillText: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    minHeight: 50,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 13,
    fontWeight: '600',
    minWidth: 92,
  },
  rowInput: {
    flex: 1,
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'right',
    paddingVertical: 8,
  },
  pickerRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  miniCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerVal: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'right',
    flexShrink: 1,
  },
  inlineList: {
    borderBottomWidth: 1,
    paddingVertical: 4,
  },
  pickerSearch: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  inlineOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  inlineOptionText: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  receiptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderStyle: 'dashed',
  },
  receiptIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptTitle: {
    fontFamily: appFonts.bold,
    fontSize: 13,
    fontWeight: '700',
  },
  receiptSub: {
    fontFamily: appFonts.regular,
    fontSize: 11,
    fontWeight: '400',
    marginTop: 2,
  },
  swapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  swapHint: {
    fontFamily: appFonts.medium,
    fontSize: 11,
    fontWeight: '500',
  },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  swapBtnText: {
    fontFamily: appFonts.bold,
    fontSize: 11,
    fontWeight: '700',
  },
  useAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginTop: 2,
  },
  useAllBtnText: {
    fontFamily: appFonts.bold,
    fontSize: 11,
    fontWeight: '700',
  },
});
