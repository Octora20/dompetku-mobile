import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
  LayoutAnimation,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, ChevronRight, Check, Trash2, Edit3 } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { AccountingEngine } from '../lib/accounting';
import { supabase } from '../lib/supabase';
import { Transaction } from '../types/database';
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

export const EditTransactionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const tx: Transaction | undefined = route.params?.tx;

  const { session, filteredAccounts, categories, isBalanceHidden, refresh } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const [editDesc, setEditDesc] = useState(tx?.description || '');
  const [editAmount, setEditAmount] = useState(
    tx ? formatNumberWithDots(tx.amount) : ''
  );
  const [editDate, setEditDate] = useState(
    tx?.date ? tx.date.slice(0, 10) : getTodayDateStr()
  );
  const [editCatId, setEditCatId] = useState(tx?.category_id || '');
  const [editAccId, setEditAccId] = useState(tx?.source_account_id || '');
  const [editMerchant, setEditMerchant] = useState(tx?.merchant_recipient || '');
  const [editNotes, setEditNotes] = useState(tx?.notes || '');
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [openPicker, setOpenPicker] = useState<'category' | 'account' | null>(null);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const txType = tx?.type || 'expense';
  const heroColor =
    txType === 'income'
      ? colors.income
      : txType === 'transfer'
      ? colors.primary
      : txType === 'adjustment'
      ? colors.warning
      : colors.orange;
  const signPrefix =
    txType === 'income'
      ? '+Rp'
      : txType === 'transfer' || txType === 'adjustment'
      ? 'Rp'
      : '-Rp';
  const typeLabel =
    txType === 'income'
      ? 'Pemasukan'
      : txType === 'transfer'
      ? 'Transfer'
      : txType === 'adjustment'
      ? 'Penyesuaian Saldo'
      : 'Pengeluaran';

  const filteredCategories = categories.filter((c) => c.type === txType);
  const selectedCat = filteredCategories.find((c) => c.id === editCatId);
  const selectedAcc = filteredAccounts.find((a) => a.id === editAccId);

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
      setIsEditing(true);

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
        setEditAmount(formatNumberWithDots(String(res.data.amount)));
      }
      if (res.data.description) {
        setEditDesc(res.data.description);
      }
      if (res.data.date && /^\d{4}-\d{2}-\d{2}$/.test(res.data.date)) {
        setEditDate(res.data.date);
      }
      if (res.data.category) {
        const matched = filteredCategories.find(
          (c) => c.name.toLowerCase() === res.data!.category!.toLowerCase()
        );
        if (matched) {
          setEditCatId(matched.id);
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

  function handleDelete() {
    if (!tx || !session?.user?.id) return;
    Alert.alert(
      'Hapus Transaksi',
      'Apakah Anda yakin ingin memindahkan transaksi ini ke tempat sampah?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            const res = await AccountingEngine.deleteTransaction(tx.id, session.user.id);
            setSaving(false);
            if (!res.success) {
              Alert.alert('Gagal', res.message);
            } else {
              navigation.goBack();
              refresh();
            }
          },
        },
      ]
    );
  }

  async function handleSaveEdit() {
    if (!tx || !session?.user?.id) return;
    const amt = parseRawNumber(editAmount);
    if (!editDesc.trim() || amt <= 0) {
      Alert.alert('Validasi', 'Deskripsi dan nominal harus valid.');
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from('transactions')
      .update({
        description: editDesc.trim(),
        amount: amt,
        date: editDate || getTodayDateStr(),
        category_id: editCatId || null,
        merchant_recipient: editMerchant.trim() || null,
        notes: editNotes.trim() || null,
        source_account_id: editAccId || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', tx.id)
      .eq('user_id', session.user.id);
    setSaving(false);

    if (error) {
      Alert.alert('Gagal', error.message);
    } else {
      navigation.goBack();
      refresh();
    }
  }

  return (
    <ScreenHeaderShell
      blurKey="EditTransaction"
      title={isEditing ? 'Edit Transaksi' : 'Detail Transaksi'}
      subtitle="Rincian nominal, kategori & rekening"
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
        {/* Hero Section */}
        <View style={styles.heroWrap}>
          <View style={[styles.heroIconCircle, { backgroundColor: heroColor }]}>
            {getCategoryIconComponent(selectedCat?.icon || tx?.category?.icon, 24, '#FFFFFF')}
          </View>

          {isEditing ? (
            <TextInput
              placeholder="Deskripsi transaksi..."
              placeholderTextColor={colors.textMuted}
              value={editDesc}
              onChangeText={setEditDesc}
              style={[styles.heroDescInput, { color: colors.textSecondary }]}
            />
          ) : (
            <Text style={[styles.heroDescInput, { color: colors.textSecondary }]}>
              {editDesc || '-'}
            </Text>
          )}

          <View style={styles.heroAmountRow}>
            <Text style={[styles.heroSign, { color: colors.textSecondary }]}>{signPrefix}</Text>
            {isEditing ? (
              <TextInput
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.placeholder}
                value={editAmount}
                onChangeText={(v) => {
                  LayoutAnimation.configureNext(
                    LayoutAnimation.create(120, LayoutAnimation.Types.easeOut, LayoutAnimation.Properties.opacity)
                  );
                  setEditAmount(formatNumberWithDots(v));
                }}
                style={[
                  styles.heroAmountInput,
                  {
                    color: colors.text,
                    fontSize: (editAmount || '0').length > 10 ? 24 : (editAmount || '0').length > 7 ? 28 : 34,
                    width: Math.max(
                      64,
                      (editAmount || '0').length *
                        ((editAmount || '0').length > 10 ? 17 : (editAmount || '0').length > 7 ? 20 : 24) +
                        32
                    ),
                  },
                ]}
              />
            ) : (
              <Text style={[styles.heroAmountInput, { color: colors.text }]}>
                {editAmount || '0'}
              </Text>
            )}
          </View>

          <NeoBadge
            label={typeLabel}
            bg={colors.navBg}
            color={colors.textSecondary}
          />
        </View>

        {/* iOS Grouped List Card */}
        <NeoCard bg={colors.navBg} style={{ borderColor: colors.navBorder, padding: 0, overflow: 'hidden' }}>
          {txType !== 'transfer' && txType !== 'adjustment' ? (
            <>
              <TouchableOpacity
                disabled={!isEditing}
                onPress={() => setOpenPicker(openPicker === 'category' ? null : 'category')}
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
                    {selectedCat ? selectedCat.name : 'Tanpa Kategori'}
                  </Text>
                  {isEditing ? (
                    <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
                  ) : null}
                </View>
              </TouchableOpacity>
              {openPicker === 'category' ? (
                <View style={[styles.inlineList, { backgroundColor: colors.surfaceSubtle, borderBottomColor: colors.divider }]}>
                  <TouchableOpacity
                    onPress={() => {
                      setEditCatId('');
                      setOpenPicker(null);
                    }}
                    style={[styles.inlineOption, !editCatId && { backgroundColor: colors.primarySoft }]}
                  >
                    <Text style={[styles.inlineOptionText, { color: colors.text }]}>Tanpa Kategori</Text>
                    {!editCatId ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                  </TouchableOpacity>
                  {filteredCategories.map((c) => {
                    const active = c.id === editCatId;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        onPress={() => {
                          setEditCatId(c.id);
                          setOpenPicker(null);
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
            </>
          ) : null}

          <TouchableOpacity
            disabled={!isEditing}
            onPress={() => setOpenPicker(openPicker === 'account' ? null : 'account')}
            style={[styles.groupRow, { borderBottomColor: colors.divider }]}
          >
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Dompet</Text>
            <View style={styles.pickerRight}>
              <Text
                numberOfLines={1}
                style={[
                  styles.pickerVal,
                  { color: selectedAcc ? colors.text : colors.placeholder },
                ]}
              >
                {selectedAcc
                  ? `${selectedAcc.name} (${formatRupiah(Number(selectedAcc.current_balance || 0), isBalanceHidden)})`
                  : 'Pilih rekening...'}
              </Text>
              {isEditing ? (
                <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
              ) : null}
            </View>
          </TouchableOpacity>
          {openPicker === 'account' ? (
            <View style={[styles.inlineList, { backgroundColor: colors.surfaceSubtle, borderBottomColor: colors.divider }]}>
              {filteredAccounts.map((a) => {
                const active = a.id === editAccId;
                return (
                  <TouchableOpacity
                    key={a.id}
                    onPress={() => {
                      setEditAccId(a.id);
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

          <TouchableOpacity
            disabled={!isEditing}
            onPress={() => setDatePickerOpen(true)}
            style={[styles.groupRow, { borderBottomColor: colors.divider }]}
          >
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Tanggal</Text>
            <View style={styles.pickerRight}>
              <Text style={[styles.pickerVal, { color: colors.text }]}>{formatDateDDMMYYYY(editDate)}</Text>
              {isEditing ? (
                <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
              ) : null}
            </View>
          </TouchableOpacity>
          <DatePickerModal
            visible={datePickerOpen}
            value={editDate}
            onSelect={setEditDate}
            onClose={() => setDatePickerOpen(false)}
            title="Pilih Tanggal"
          />

          {/* Toko / Pihak */}
          <View style={[styles.groupRow, { borderBottomColor: colors.divider }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Toko / Pihak</Text>
            {isEditing ? (
              <TextInput
                placeholder="Opsional"
                placeholderTextColor={colors.placeholder}
                value={editMerchant}
                onChangeText={setEditMerchant}
                style={[styles.rowInput, { color: colors.text }]}
              />
            ) : (
              <Text
                numberOfLines={1}
                style={[styles.rowInput, { color: editMerchant ? colors.text : colors.placeholder }]}
              >
                {editMerchant || '-'}
              </Text>
            )}
          </View>

          {/* Catatan */}
          <View style={[styles.groupRow, { borderBottomWidth: 0 }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Catatan</Text>
            {isEditing ? (
              <TextInput
                placeholder="Catatan tambahan..."
                placeholderTextColor={colors.placeholder}
                value={editNotes}
                onChangeText={setEditNotes}
                style={[styles.rowInput, { color: colors.text }]}
              />
            ) : (
              <Text
                numberOfLines={2}
                style={[styles.rowInput, { color: editNotes ? colors.text : colors.placeholder }]}
              >
                {editNotes || '-'}
              </Text>
            )}
          </View>
        </NeoCard>

        {/* Upload Struk (AI Scan) */}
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

        {isEditing ? (
          <View style={[styles.footerRow, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <NeoButton
              title="Batal"
              variant="secondary"
              onPress={() => {
                setIsEditing(false);
                setOpenPicker(null);
              }}
              disabled={saving}
              style={{ flex: 1, borderRadius: radius.pill }}
            />
            <NeoButton
              title="Simpan"
              variant="primary"
              onPress={handleSaveEdit}
              loading={saving}
              style={{ flex: 1.4, borderRadius: radius.pill }}
            />
          </View>
        ) : (
          <View style={[styles.footerRow, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <NeoButton
              title="Hapus"
              variant="danger"
              icon={<Trash2 size={15} color={colors.dangerText} strokeWidth={2.2} />}
              onPress={handleDelete}
              disabled={saving}
              style={{ flex: 1, borderRadius: radius.pill }}
            />
            <NeoButton
              title="Edit"
              variant="primary"
              icon={<Edit3 size={15} color="#FFFFFF" strokeWidth={2.2} />}
              onPress={() => setIsEditing(true)}
              style={{ flex: 1.4, borderRadius: radius.pill }}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 16, paddingBottom: 16 },
  heroWrap: {
    alignItems: 'center',
    marginBottom: 22,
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
  receiptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  receiptIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptTitle: { fontFamily: appFonts.bold, fontSize: 13, fontWeight: '700' },
  receiptSub: { fontFamily: appFonts.regular, fontSize: 11, fontWeight: '400', marginTop: 1 },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
});
