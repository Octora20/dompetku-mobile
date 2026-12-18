import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useAppData } from '../context/AppDataContext';
import { formatDate, formatRupiah, getCurrentMonthKey } from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoBadge, NeoCard } from '../components/ui/NeoUI';

export const ReportsScreen: React.FC = () => {
  const { filteredTransactions, isBalanceHidden, refresh, refreshing } = useAppData();
  const [period, setPeriod] = useState<'this_month' | 'last_month' | 'all'>('this_month');

  const now = new Date();
  const thisMonthKey = getCurrentMonthKey();
  const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = `${lm.getFullYear()}-${String(lm.getMonth() + 1).padStart(2, '0')}`;

  const periodTxs = filteredTransactions.filter((t) => {
    if (t.is_deleted) return false;
    const mk = t.date ? t.date.slice(0, 7) : '';
    if (period === 'this_month') return mk === thisMonthKey;
    if (period === 'last_month') return mk === lastMonthKey;
    return true;
  });

  const totalIncome = periodTxs
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = periodTxs
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  const adjustmentTxs = periodTxs.filter((t) => t.type === 'adjustment');

  const byCategory: Record<string, number> = {};
  periodTxs
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      const k = t.category?.name || 'Tanpa Kategori';
      byCategory[k] = (byCategory[k] || 0) + Number(t.amount || 0);
    });
  const categoryList = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  const byAccount: Record<string, number> = {};
  periodTxs
    .filter((t) => t.type === 'expense' && t.source_account)
    .forEach((t) => {
      const k = t.source_account?.name || 'Lainnya';
      byAccount[k] = (byAccount[k] || 0) + Number(t.amount || 0);
    });
  const accountList = Object.entries(byAccount).sort((a, b) => b[1] - a[1]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 12 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      {/* Period Selector */}
      <View style={styles.periodRow}>
        {(
          [
            { key: 'this_month', label: 'Bulan Ini' },
            { key: 'last_month', label: 'Bulan Lalu' },
            { key: 'all', label: 'Semua Waktu' },
          ] as const
        ).map((p) => {
          const active = period === p.key;
          return (
            <TouchableOpacity
              key={p.key}
              onPress={() => setPeriod(p.key)}
              style={[styles.periodBtn, active && styles.periodBtnActive]}
            >
              <Text style={styles.periodText}>{p.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Summary Grid */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <NeoCard style={{ flex: 1 }}>
          <Text style={styles.kicker}>TOTAL PEMASUKAN</Text>
          <Text style={[styles.bigVal, { color: neoColors.emerald }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatRupiah(totalIncome, isBalanceHidden)}
          </Text>
        </NeoCard>
        <NeoCard style={{ flex: 1 }}>
          <Text style={styles.kicker}>TOTAL PENGELUARAN</Text>
          <Text style={[styles.bigVal, { color: neoColors.rose }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatRupiah(totalExpense, isBalanceHidden)}
          </Text>
        </NeoCard>
      </View>

      <NeoCard bg={neoColors.amberSoft}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.kicker}>NET SAVINGS (ARUS KAS BERSIH)</Text>
            <Text
              style={[
                styles.bigVal,
                { color: netSavings >= 0 ? neoColors.emerald : neoColors.rose },
              ]}
            >
              {netSavings >= 0 ? '+' : ''}
              {formatRupiah(netSavings, isBalanceHidden)}
            </Text>
          </View>
          <NeoBadge
            label={`Rasio: ${savingsRate}%`}
            bg={savingsRate >= 20 ? neoColors.emeraldBg : neoColors.yellowSoft}
          />
        </View>
      </NeoCard>

      {/* Expense by Category */}
      <NeoCard>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>PENGELUARAN PER KATEGORI</Text>
          <NeoBadge label={`${categoryList.length} Kategori`} bg="#F1F5F9" />
        </View>
        {categoryList.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada pengeluaran pada periode ini.</Text>
        ) : (
          <View style={{ gap: 10, marginTop: 10 }}>
            {categoryList.map(([name, val]) => {
              const pct = totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0;
              return (
                <View key={name} style={{ gap: 4 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: neoColors.black }}>
                      {name} ({pct}%)
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '900', color: neoColors.black }}>
                      {formatRupiah(val, isBalanceHidden)}
                    </Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${pct}%`, backgroundColor: neoColors.indigo }]} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </NeoCard>

      {/* Expense by Account */}
      <NeoCard>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>BEBAN PER REKENING</Text>
          <NeoBadge label="Arus Keluar" bg={neoColors.roseBg} />
        </View>
        {accountList.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada mutasi rekening pada periode ini.</Text>
        ) : (
          <View style={{ gap: 10, marginTop: 10 }}>
            {accountList.map(([name, val]) => {
              const pct = totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0;
              return (
                <View key={name} style={{ gap: 4 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: neoColors.black }}>
                      {name} ({pct}%)
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '900', color: neoColors.rose }}>
                      {formatRupiah(val, isBalanceHidden)}
                    </Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${pct}%`, backgroundColor: '#F43F5E' }]} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </NeoCard>

      {/* Laporan Penyesuaian Saldo (Adjustment) */}
      <NeoCard>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>LAPORAN PENYESUAIAN SALDO</Text>
          <NeoBadge label={`${adjustmentTxs.length} Catatan`} bg={neoColors.amberBg} />
        </View>
        <Text style={{ fontSize: 11, fontWeight: '600', color: neoColors.muted, marginTop: 6 }}>
          Tidak memengaruhi Total Pemasukan, Pengeluaran, maupun Net Cash Flow.
        </Text>
        {adjustmentTxs.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada catatan penyesuaian saldo pada periode ini.</Text>
        ) : (
          <View style={{ gap: 8, marginTop: 10 }}>
            {adjustmentTxs.map((tx) => {
              const isPlus = tx.tags?.includes('surplus') || tx.description?.includes('(+');
              const isMinus = tx.tags?.includes('defisit') || tx.description?.includes('(-');
              return (
                <View key={tx.id} style={styles.adjRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: neoColors.muted }}>
                      {formatDate(tx.date)} • {tx.source_account?.name || '-'}
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '900', color: neoColors.black, marginTop: 2 }}>
                      {tx.description}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '900',
                      color: isPlus ? neoColors.emerald : isMinus ? neoColors.rose : neoColors.amberText,
                    }}
                  >
                    {isPlus ? '+' : isMinus ? '-' : '± '}
                    {formatRupiah(tx.amount, isBalanceHidden)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </NeoCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: neoColors.bg },
  periodRow: {
    flexDirection: 'row',
    backgroundColor: neoColors.card,
    borderWidth: 2,
    borderColor: neoColors.black,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  periodBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  periodBtnActive: {
    backgroundColor: neoColors.yellow,
    borderWidth: 1.5,
    borderColor: neoColors.black,
  },
  periodText: { fontSize: 12, fontWeight: '900', color: neoColors.black },
  kicker: { fontSize: 10, fontWeight: '900', color: neoColors.muted },
  bigVal: { fontSize: 17, fontWeight: '900', marginTop: 3 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  sectionTitle: { fontSize: 12, fontWeight: '900', color: neoColors.black },
  emptyText: { textAlign: 'center', paddingVertical: 18, fontSize: 12, fontWeight: '700', color: neoColors.muted },
  track: {
    height: 10,
    backgroundColor: neoColors.bg,
    borderRadius: 99,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    overflow: 'hidden',
  },
  fill: { height: '100%' },
  adjRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.amberSoft,
  },
});
