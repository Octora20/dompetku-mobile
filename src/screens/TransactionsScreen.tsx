import React, { useMemo, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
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
import { AccountingEngine } from '../lib/accounting';
import { Transaction } from '../types/database';
import {
  formatDate,
  formatRupiah,
  getCurrentMonthKey,
  getTodayDateStr,
} from '../lib/formatters';
import { neoColors, neoBoxStyle } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.headerBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Manajemen Transaksi</Text>
          <Text style={styles.headerSub}>Riwayat mutasi kas masuk & keluar</Text>
        </View>
        <NeoButton
          title="Tambah"
          variant="primary"
          compact
          icon={<Plus size={14} color="#FFF" strokeWidth={3} />}
          onPress={openQuickTx}
        />
      </View>

      {/* Search + Collapsible Filter */}
      <View style={styles.toolbarWrap}>
        <NeoCard style={{ padding: 12 }}>
          <View style={styles.searchRow}>
            <View style={styles.searchInputWrap}>
              <Search size={15} color={neoColors.black} strokeWidth={2.5} />
              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="Cari transaksi..."
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
              />
              {searchTerm ? (
                <TouchableOpacity onPress={() => setSearchTerm('')}>
                  <X size={14} color={neoColors.muted} strokeWidth={2.5} />
                </TouchableOpacity>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={() => setIsFilterOpen((p) => !p)}
              style={[
                styles.filterToggleBtn,
                (isFilterOpen || activeFilterCount > 0) && { backgroundColor: neoColors.yellow },
              ]}
            >
              <SlidersHorizontal size={14} color={neoColors.black} strokeWidth={2.5} />
              <Text style={styles.filterToggleText}>Filter</Text>
              {activeFilterCount > 0 ? (
                <View style={styles.countCircle}>
                  <Text style={styles.countCircleText}>{activeFilterCount}</Text>
                </View>
              ) : null}
              {isFilterOpen ? (
                <ChevronUp size={13} color={neoColors.black} strokeWidth={3} />
              ) : (
                <ChevronDown size={13} color={neoColors.black} strokeWidth={3} />
              )}
            </TouchableOpacity>
          </View>

          {isFilterOpen ? (
            <View style={styles.filterBody}>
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
                          active && { backgroundColor: neoColors.yellow },
                        ]}
                      >
                        <Text style={styles.presetText}>{p.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          ) : null}

          {/* Summary Strip */}
          <View style={styles.summaryStrip}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={styles.summaryMeta}>Menampilkan</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{filtered.length}</Text>
              </View>
              <Text style={styles.summaryMeta}>transaksi</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <NeoBadge
                label={`+${formatRupiah(totalIncome, isBalanceHidden)}`}
                bg={neoColors.emeraldBg}
                color="#065F46"
              />
              <NeoBadge
                label={`-${formatRupiah(totalExpense, isBalanceHidden)}`}
                bg={neoColors.roseBg}
                color="#881337"
              />
            </View>
          </View>
        </NeoCard>
      </View>

      {/* Transactions List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 28, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListEmptyComponent={
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: neoColors.muted }}>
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
            ? '#047857'
            : isTransfer
            ? '#4338CA'
            : isAdjustment
            ? neoColors.amberText
            : '#BE123C';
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
            <NeoCard style={{ padding: 13 }}>
              <View style={styles.cardTopRow}>
                <View style={styles.datePill}>
                  <Text style={styles.datePillText}>{formatDate(tx.date)}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => handleOpenEdit(tx)}
                    style={styles.iconActionBtn}
                  >
                    <Edit3 size={13} color={neoColors.black} strokeWidth={2.5} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDelete(tx.id)}
                    style={[styles.iconActionBtn, { backgroundColor: neoColors.roseBg }]}
                  >
                    <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.cardMidRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.txTitle}>{tx.description}</Text>
                  {tx.merchant_recipient ? (
                    <Text style={styles.txMerchant}>{tx.merchant_recipient}</Text>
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
                  bg={isAdjustment ? neoColors.amberBg : '#F1F5F9'}
                  icon={
                    isAdjustment ? (
                      <SlidersHorizontal size={11} color={neoColors.black} strokeWidth={2.5} />
                    ) : (
                      getCategoryIconComponent(tx.category?.icon, 11)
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
                  bg={neoColors.amberSoft}
                />
              </View>
            </NeoCard>
          );
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: neoColors.bg },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: neoColors.card,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  headerTitle: { fontSize: 17, fontWeight: '900', color: neoColors.black },
  headerSub: { fontSize: 11, fontWeight: '600', color: neoColors.muted },
  toolbarWrap: { padding: 14, paddingBottom: 10 },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchInputWrap: {
    ...neoBoxStyle,
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, fontWeight: '700', color: neoColors.black },
  filterToggleBtn: {
    ...neoBoxStyle,
    height: 40,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  filterToggleText: { fontSize: 12, fontWeight: '900', color: neoColors.black },
  countCircle: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countCircleText: { fontSize: 10, fontWeight: '900', color: '#FFF' },
  filterBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0,0,0,0.12)',
  },
  dateRow: { flexDirection: 'row', gap: 8 },
  presetPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  presetText: { fontSize: 11, fontWeight: '800', color: neoColors.black },
  summaryStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0,0,0,0.1)',
    gap: 8,
  },
  summaryMeta: { fontSize: 11, fontWeight: '700', color: neoColors.muted },
  countBadge: {
    backgroundColor: neoColors.yellow,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  countBadgeText: { fontSize: 11, fontWeight: '900', color: neoColors.black },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  datePill: {
    backgroundColor: neoColors.yellowSoft,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  datePillText: { fontSize: 11, fontWeight: '900', color: neoColors.black },
  iconActionBtn: {
    padding: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  cardMidRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  txTitle: { fontSize: 14, fontWeight: '900', color: neoColors.black },
  txMerchant: { fontSize: 11, fontWeight: '600', color: neoColors.muted, marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '900' },
  cardBottomRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    padding: 16,
  },
  editDialog: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderRightWidth: 6,
    borderColor: neoColors.black,
    overflow: 'hidden',
    maxHeight: '88%',
  },
  editHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: neoColors.amberSoft,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  editTitle: { fontSize: 14, fontWeight: '900', textTransform: 'uppercase', color: neoColors.black },
  closeBtn: {
    padding: 5,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
});
