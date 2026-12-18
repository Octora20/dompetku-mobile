import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  Search,
  SlidersHorizontal,
  Plus,
  Edit3,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { AccountingEngine } from '../lib/accounting';
import { Transaction } from '../types/database';
import {
  formatDate,
  formatRupiah,
  getCurrentMonthKey,
  getTodayDateStr,
} from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import {
  BlurTargetView,
  GlassBackdrop,
  GlassBlurView,
  NeoBadge,
  NeoButton,
  NeoCard,
  NeoInput,
  NeoPickerField,
  ProgressiveEdgeBlur,
} from '../components/ui/NeoUI';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const TransactionsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const {
    session,
    filteredTransactions,
    filteredAccounts,
    isBalanceHidden,
    openQuickTx,
    refresh,
    refreshing,
  } = useAppData();
  const { theme, getBlurTarget, registerBlurTarget } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const setBlurRef = useCallback(
    (node: React.ComponentRef<typeof View> | null) => registerBlurTarget('Transaksi', node),
    [registerBlurTarget]
  );
  const blurTargetRef = getBlurTarget('Transaksi');
  const topHeaderHeight = insets.top + 66;

  const [searchTerm, setSearchTerm] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activePreset, setActivePreset] = useState<'all' | 'today' | 'this_month' | 'last_month'>('all');

  const activeFilterCount =
    (typeFilter !== 'all' ? 1 : 0) +
    (accountFilter !== 'all' ? 1 : 0) +
    (startDate || endDate ? 1 : 0);

  function applyPreset(preset: 'all' | 'today' | 'this_month' | 'last_month') {
    setActivePreset(preset);
    const now = new Date();
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      const t = getTodayDateStr();
      setStartDate(t);
      setEndDate(t);
    } else if (preset === 'this_month') {
      const y = now.getFullYear();
      const m = now.getMonth();
      const lastDay = new Date(y, m + 1, 0).getDate();
      const mk = getCurrentMonthKey();
      setStartDate(`${mk}-01`);
      setEndDate(`${mk}-${String(lastDay).padStart(2, '0')}`);
    } else if (preset === 'last_month') {
      const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const y = lm.getFullYear();
      const m = String(lm.getMonth() + 1).padStart(2, '0');
      const lastDay = new Date(y, lm.getMonth() + 1, 0).getDate();
      setStartDate(`${y}-${m}-01`);
      setEndDate(`${y}-${m}-${String(lastDay).padStart(2, '0')}`);
    }
  }

  const filtered = useMemo(() => {
    return filteredTransactions
      .filter((t) => {
        if (t.is_deleted) return false;
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (
          accountFilter !== 'all' &&
          t.source_account_id !== accountFilter &&
          t.destination_account_id !== accountFilter
        ) {
          return false;
        }
        const txDate = t.date ? t.date.slice(0, 10) : '';
        if (startDate && txDate < startDate) return false;
        if (endDate && txDate > endDate) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.trim().toLowerCase();
          const m1 = t.description?.toLowerCase().includes(q);
          const m2 = t.merchant_recipient?.toLowerCase().includes(q);
          const m3 = t.category?.name?.toLowerCase().includes(q);
          if (!m1 && !m2 && !m3) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dA = a.date ? a.date.slice(0, 10) : '';
        const dB = b.date ? b.date.slice(0, 10) : '';
        if (dB !== dA) return dB.localeCompare(dA);
        return (b.created_at || '').localeCompare(a.created_at || '');
      });
  }, [filteredTransactions, typeFilter, accountFilter, startDate, endDate, searchTerm]);

  const totalIncome = filtered
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = filtered
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  function handleOpenEdit(tx: Transaction) {
    navigation.navigate('EditTransaction', { tx });
  }

  function handleDelete(txId: string) {
    if (!session?.user?.id) return;
    Alert.alert(
      'Hapus Transaksi',
      'Apakah Anda yakin ingin memindahkan transaksi ini ke tempat sampah?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            const res = await AccountingEngine.deleteTransaction(txId, session.user.id);
            if (!res.success) {
              Alert.alert('Gagal', res.message);
            } else {
              await refresh();
            }
          },
        },
      ]
    );
  }

  const searchToolbar = (
    <View style={styles.toolbarWrap}>
      <NeoCard style={{ padding: 12 }}>
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchInputWrap,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Search size={15} color={colors.textSecondary} strokeWidth={2.2} />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="Cari transaksi..."
              placeholderTextColor={colors.placeholder}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searchTerm ? (
              <TouchableOpacity onPress={() => setSearchTerm('')}>
                <X size={14} color={colors.textMuted} strokeWidth={2.2} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            onPress={() => setIsFilterOpen((p) => !p)}
            style={[
              styles.filterToggleBtn,
              {
                backgroundColor:
                  isFilterOpen || activeFilterCount > 0
                    ? colors.primarySoft
                    : colors.surfaceSubtle,
                borderColor:
                  isFilterOpen || activeFilterCount > 0 ? colors.primary : colors.border,
              },
            ]}
          >
            <SlidersHorizontal
              size={14}
              color={isFilterOpen || activeFilterCount > 0 ? colors.primary : colors.text}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.filterToggleText,
                { color: isFilterOpen || activeFilterCount > 0 ? colors.primary : colors.text },
              ]}
            >
              Filter
            </Text>
            {activeFilterCount > 0 ? (
              <View style={[styles.countCircle, { backgroundColor: colors.primary }]}>
                <Text style={styles.countCircleText}>{activeFilterCount}</Text>
              </View>
            ) : null}
            {isFilterOpen ? (
              <ChevronUp size={13} color={colors.primary} strokeWidth={2.5} />
            ) : (
              <ChevronDown size={13} color={colors.textSecondary} strokeWidth={2.5} />
            )}
          </TouchableOpacity>
        </View>

        {isFilterOpen ? (
          <View style={[styles.filterBody, { borderTopColor: colors.divider }]}>
            <NeoPickerField
              label="Jenis Transaksi"
              value={typeFilter}
              onSelect={setTypeFilter}
              options={[
                { value: 'all', label: 'Semua Jenis' },
                { value: 'income', label: 'Pemasukan (Masuk)' },
                { value: 'expense', label: 'Pengeluaran (Keluar)' },
                { value: 'transfer', label: 'Transfer Antar Rekening' },
                { value: 'adjustment', label: 'Penyesuaian Saldo (Rekonsiliasi)' },
              ]}
            />

            <NeoPickerField
              label="Sumber Rekening"
              value={accountFilter}
              onSelect={setAccountFilter}
              searchable
              options={[
                { value: 'all', label: 'Semua Rekening' },
                ...filteredAccounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                  subtitle: formatRupiah(a.current_balance, isBalanceHidden),
                })),
              ]}
            />

            <View style={styles.dateRow}>
              <NeoInput
                label="Dari Tanggal"
                placeholder="YYYY-MM-DD"
                value={startDate}
                onChangeText={(v) => {
                  setStartDate(v);
                  setActivePreset('all');
                }}
                containerStyle={{ flex: 1, marginBottom: 8 }}
              />
              <NeoInput
                label="Sampai Tanggal"
                placeholder="YYYY-MM-DD"
                value={endDate}
                onChangeText={(v) => {
                  setEndDate(v);
                  setActivePreset('all');
                }}
                containerStyle={{ flex: 1, marginBottom: 8 }}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'today', label: 'Hari Ini' },
                    { key: 'this_month', label: 'Bulan Ini' },
                    { key: 'last_month', label: 'Bulan Lalu' },
                  ] as const
                ).map((p) => {
                  const active = activePreset === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      onPress={() => applyPreset(p.key)}
                      style={[
                        styles.presetPill,
                        {
                          backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          { color: active ? colors.primary : colors.textSecondary },
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* Summary Strip */}
        <View style={[styles.summaryStrip, { borderTopColor: colors.divider }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[styles.summaryMeta, { color: colors.textMuted }]}>Menampilkan</Text>
            <View style={[styles.countBadge, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.countBadgeText, { color: colors.primary }]}>
                {filtered.length}
              </Text>
            </View>
            <Text style={[styles.summaryMeta, { color: colors.textMuted }]}>transaksi</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <NeoBadge
              label={`+${formatRupiah(totalIncome, isBalanceHidden)}`}
              bg={colors.incomeSoft}
              color={colors.incomeText}
            />
            <NeoBadge
              label={`-${formatRupiah(totalExpense, isBalanceHidden)}`}
              bg={colors.expenseSoft}
              color={colors.expenseText}
            />
          </View>
        </View>
      </NeoCard>
    </View>
  );

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      {/* Transactions List */}
      <BlurTargetView ref={setBlurRef} style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <GlassBackdrop />
          <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={searchToolbar}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: topHeaderHeight + 18,
            paddingBottom: 112,
            gap: 10,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              progressViewOffset={topHeaderHeight}
            />
          }
        ListEmptyComponent={
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
              Tidak ada transaksi yang sesuai filter.
            </Text>
          </NeoCard>
        }
        renderItem={({ item: tx }) => {
          const isIncome = tx.type === 'income';
          const isTransfer = tx.type === 'transfer';
          const isAdjustment = tx.type === 'adjustment';
          const isAdjPlus =
            isAdjustment && (tx.tags?.includes('surplus') || tx.description?.includes('(+'));
          const isAdjMinus =
            isAdjustment && (tx.tags?.includes('defisit') || tx.description?.includes('(-'));

          const amtColor = isIncome
            ? colors.incomeText
            : isTransfer
            ? colors.primary
            : isAdjustment
            ? colors.warningText
            : colors.expenseText;
          const sign = isIncome
            ? '+'
            : isTransfer
            ? '↔ '
            : isAdjustment
            ? isAdjPlus
              ? '+'
              : isAdjMinus
              ? '-'
              : '± '
            : '-';

          return (
            <NeoCard style={{ padding: 14 }}>
              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.datePill,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.datePillText, { color: colors.textSecondary }]}>
                    {formatDate(tx.date)}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => handleOpenEdit(tx)}
                    style={[
                      styles.iconActionBtn,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Edit3 size={13} color={colors.text} strokeWidth={2.2} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDelete(tx.id)}
                    style={[
                      styles.iconActionBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.danger,
                      },
                    ]}
                  >
                    <Trash2 size={13} color={colors.dangerText} strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.cardMidRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={[styles.txTitle, { color: colors.text }]}>{tx.description}</Text>
                  {tx.merchant_recipient ? (
                    <Text style={[styles.txMerchant, { color: colors.textMuted }]}>
                      {tx.merchant_recipient}
                    </Text>
                  ) : null}
                </View>
                <Text style={[styles.txAmount, { color: amtColor }]}>
                  {sign}
                  {formatRupiah(tx.amount, isBalanceHidden)}
                </Text>
              </View>

              <View style={styles.cardBottomRow}>
                <NeoBadge
                  label={isAdjustment ? 'Penyesuaian Saldo' : tx.category?.name || 'Umum'}
                  bg={isAdjustment ? colors.warningSoft : colors.surfaceSubtle}
                  color={isAdjustment ? colors.warningText : colors.textSecondary}
                  icon={
                    isAdjustment ? (
                      <SlidersHorizontal size={11} color={colors.warningText} strokeWidth={2.2} />
                    ) : (
                      getCategoryIconComponent(tx.category?.icon, 11, colors.textSecondary)
                    )
                  }
                />
                <NeoBadge
                  label={
                    isTransfer
                      ? `${tx.source_account?.name || 'Target Tabungan'} → ${
                          tx.destination_account?.name || 'Target Tabungan'
                        }`
                      : tx.source_account?.name || '-'
                  }
                  bg={colors.surfaceSubtle}
                  color={colors.textSecondary}
                />
              </View>
            </NeoCard>
          );
        }}
      />
        </View>
      </BlurTargetView>

      {/* Floating Top Header with Gradient Fade */}
      <View
        pointerEvents="box-none"
        style={[styles.topBarOverlay, { paddingTop: insets.top }]}
      >
        <ProgressiveEdgeBlur
          position="top"
          height={topHeaderHeight + 68}
          blurTarget={blurTargetRef}
        />
        <View style={styles.headerBar}>
          <View
            style={[
              styles.headerBubbleWrap,
              {
                borderColor: colors.navBorder,
                ...theme.cardShadow,
              },
            ]}
          >
            <GlassBlurView
              blurTarget={blurTargetRef}
              borderRadius={radius.pill}
              overlayColor={colors.navBg}
              style={styles.headerBubble}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
                  Manajemen Transaksi
                </Text>
                <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  Riwayat mutasi kas masuk & keluar
                </Text>
              </View>
              <NeoButton
                title="Tambah"
                variant="primary"
                compact
                icon={<Plus size={14} color="#FFF" strokeWidth={2.6} />}
                onPress={openQuickTx}
              />
            </GlassBlurView>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topBarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  headerBubbleWrap: {
    flex: 1,
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 8,
  },
  headerTitle: { fontFamily: appFonts.extrabold, fontSize: 16, fontWeight: '800' },
  headerSub: { fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', marginTop: 1 },
  toolbarWrap: { paddingBottom: 4 },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchInputWrap: {
    flex: 1,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontFamily: appFonts.medium, fontSize: 13, fontWeight: '500' },
  filterToggleBtn: {
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterToggleText: { fontFamily: appFonts.semibold, fontSize: 12, fontWeight: '600' },
  countCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countCircleText: { fontSize: 10, fontWeight: '700', color: '#FFF' },
  filterBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  dateRow: { flexDirection: 'row', gap: 8 },
  presetPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  presetText: { fontFamily: appFonts.semibold, fontSize: 11, fontWeight: '600' },
  summaryStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  summaryMeta: { fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500' },
  countBadge: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  countBadgeText: { fontFamily: appFonts.bold, fontSize: 11, fontWeight: '700' },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  datePill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  datePillText: { fontFamily: appFonts.semibold, fontSize: 11, fontWeight: '600' },
  iconActionBtn: {
    padding: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  cardMidRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  txTitle: { fontFamily: appFonts.bold, fontSize: 14, fontWeight: '700' },
  txMerchant: { fontFamily: appFonts.regular, fontSize: 11, fontWeight: '400', marginTop: 2 },
  txAmount: { fontFamily: appFonts.extrabold, fontSize: 15, fontWeight: '800' },
  cardBottomRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
