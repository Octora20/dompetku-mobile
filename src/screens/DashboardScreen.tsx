import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Pressable,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Eye,
  EyeOff,
  Plus,
  Wallet,
  ArrowDown,
  ArrowUp,
  TrendingUp,
  TrendingDown,
  Activity,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import {
  formatDate,
  formatRupiah,
  formatShortDayMonth,
  getCurrentMonthKey,
  getCurrentMonthLabel,
} from '../lib/formatters';
import { neoColors, neoBoxStyle } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';

export const DashboardScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const {
    filteredAccounts,
    filteredTransactions,
    budgets,
    obligations,
    workspaces,
    selectedWorkspace,
    setSelectedWorkspace,
    isBalanceHidden,
    toggleBalanceHidden,
    openQuickTx,
    refresh,
    refreshing,
  } = useAppData();

  const [wsModalOpen, setWsModalOpen] = useState(false);

  const currentMonthKey = getCurrentMonthKey();
  const currentMonthLabel = getCurrentMonthLabel();

  const monthlyTransactions = filteredTransactions.filter(
    (t) => !t.is_deleted && t.date?.slice(0, 7) === currentMonthKey
  );

  const totalBalance = filteredAccounts.reduce(
    (acc, a) => acc + Number(a.current_balance || 0),
    0
  );
  const incomeTransactions = monthlyTransactions.filter((t) => t.type === 'income');
  const expenseTransactions = monthlyTransactions.filter((t) => t.type === 'expense');

  const incomeTotal = incomeTransactions.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const expenseTotal = expenseTransactions.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const netCashFlow = incomeTotal - expenseTotal;
  const isNetPositive = netCashFlow >= 0;
  const savingsRate = incomeTotal > 0 ? Math.round((netCashFlow / incomeTotal) * 100) : 0;

  const totalBudgetLimit = budgets.reduce((acc, b) => acc + Number(b.amount_limit || 0), 0);
  const sisaPlafon = Math.max(0, totalBudgetLimit - expenseTotal);
  const totalObligations = obligations
    .filter((o) => o.status !== 'paid')
    .reduce((acc, o) => acc + Number(o.remaining_amount || 0), 0);

  // Last 7 days cash flow chart
  const today = new Date();
  const last7Days: { key: string; label: string; income: number; expense: number }[] = [];
  const dayMap: Record<string, { income: number; expense: number }> = {};

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    dayMap[key] = { income: 0, expense: 0 };
    last7Days.push({
      key,
      label: formatShortDayMonth(key),
      income: 0,
      expense: 0,
    });
  }

  filteredTransactions.forEach((tx) => {
    const k = tx.date?.slice(0, 10);
    if (k && dayMap[k]) {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'income') dayMap[k].income += amt;
      else if (tx.type === 'expense') dayMap[k].expense += amt;
    }
  });

  const maxChartVal = Math.max(
    1,
    ...last7Days.map((d) => Math.max(dayMap[d.key].income, dayMap[d.key].expense))
  );

  const wsOptions = [
    { value: 'all', label: 'Semua Workspace' },
    { value: 'personal', label: 'Keuangan Pribadi' },
    { value: 'business', label: 'Keuangan Usaha' },
    { value: 'shared', label: 'Dompet Bersama' },
    ...workspaces
      .filter(
        (w) =>
          !['personal', 'business', 'shared', 'all'].includes(w.id) &&
          !['Keuangan Pribadi', 'Keuangan Usaha'].includes(w.name)
      )
      .map((w) => ({ value: w.id, label: w.name })),
  ];

  const currentWsLabel =
    wsOptions.find((w) => w.value === selectedWorkspace)?.label || 'Semua Workspace';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Text style={styles.logoLetter}>D</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>DompetKu</Text>
            <TouchableOpacity
              onPress={() => setWsModalOpen((p) => !p)}
              style={styles.wsBtn}
            >
              <Text style={styles.wsText} numberOfLines={1}>
                {currentWsLabel}
              </Text>
              {wsModalOpen ? (
                <ChevronUp size={12} color={neoColors.black} strokeWidth={3} />
              ) : (
                <ChevronDown size={12} color={neoColors.black} strokeWidth={3} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity onPress={toggleBalanceHidden} style={styles.eyeBtn}>
            {isBalanceHidden ? (
              <EyeOff size={16} color={neoColors.black} strokeWidth={2.5} />
            ) : (
              <Eye size={16} color={neoColors.black} strokeWidth={2.5} />
            )}
          </TouchableOpacity>
          <NeoButton
            title="Catat"
            variant="yellow"
            compact
            icon={<Plus size={14} color={neoColors.black} strokeWidth={3} />}
            onPress={openQuickTx}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        {/* Month Banner */}
        <View style={styles.monthBanner}>
          <Text style={styles.monthBannerLabel}>RINGKASAN BULAN BERJALAN: </Text>
          <View style={styles.monthPill}>
            <Text style={styles.monthPillText}>{currentMonthLabel.toUpperCase()}</Text>
          </View>
        </View>

        {/* 2x2 KPI Grid */}
        <View style={styles.kpiGrid}>
          <NeoCard style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>TOTAL SALDO KAS & BANK</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: neoColors.yellowSoft }]}>
                <Wallet size={14} color={neoColors.black} strokeWidth={2.5} />
              </View>
            </View>
            <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatRupiah(totalBalance, isBalanceHidden)}
            </Text>
            <NeoBadge
              label={`${filteredAccounts.length} Rekening Aktif`}
              bg={neoColors.emeraldBg}
              style={{ alignSelf: 'flex-start', marginTop: 8 }}
            />
          </NeoCard>

          <NeoCard style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>PEMASUKAN BULAN INI</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: neoColors.emeraldBg }]}>
                <ArrowDown size={14} color={neoColors.black} strokeWidth={2.5} />
              </View>
            </View>
            <Text
              style={[styles.kpiValue, { color: neoColors.emerald }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatRupiah(incomeTotal, isBalanceHidden)}
            </Text>
            <Text style={styles.kpiSub}>
              {incomeTransactions.length} transaksi masuk
            </Text>
          </NeoCard>

          <NeoCard style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>PENGELUARAN BULAN INI</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: neoColors.roseBg }]}>
                <ArrowUp size={14} color={neoColors.black} strokeWidth={2.5} />
              </View>
            </View>
            <Text
              style={[styles.kpiValue, { color: neoColors.rose }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatRupiah(expenseTotal, isBalanceHidden)}
            </Text>
            <Text style={styles.kpiSub}>
              {expenseTransactions.length} transaksi keluar
            </Text>
          </NeoCard>

          <NeoCard style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>NET CASH FLOW</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: neoColors.indigoBg }]}>
                {isNetPositive ? (
                  <TrendingUp size={14} color={neoColors.black} strokeWidth={2.5} />
                ) : (
                  <TrendingDown size={14} color={neoColors.black} strokeWidth={2.5} />
                )}
              </View>
            </View>
            <Text
              style={[
                styles.kpiValue,
                { color: isNetPositive ? neoColors.emerald : neoColors.rose },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {isNetPositive ? '+' : ''}
              {formatRupiah(netCashFlow, isBalanceHidden)}
            </Text>
            <View style={styles.savingsRow}>
              <Text style={styles.kpiSub}>Rasio Simpanan:</Text>
              <NeoBadge
                label={`${savingsRate}%`}
                bg={savingsRate >= 20 ? neoColors.emeraldBg : neoColors.yellowSoft}
              />
            </View>
          </NeoCard>
        </View>

        {/* 7-Day Cash Flow Bar Chart */}
        <NeoCard style={{ marginTop: 14 }}>
          <View style={styles.sectionHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Activity size={16} color={neoColors.black} strokeWidth={2.5} />
              <Text style={styles.sectionTitle}>Arus Kas 7 Hari Terakhir</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <NeoBadge label="Masuk" bg={neoColors.emeraldBg} />
              <NeoBadge label="Keluar" bg={neoColors.roseBg} />
            </View>
          </View>

          <View style={styles.chartWrap}>
            {last7Days.map((day) => {
              const inc = dayMap[day.key].income;
              const exp = dayMap[day.key].expense;
              const incH = inc > 0 ? Math.max(8, Math.round((inc / maxChartVal) * 90)) : 2;
              const expH = exp > 0 ? Math.max(8, Math.round((exp / maxChartVal) * 90)) : 2;
              return (
                <View key={day.key} style={styles.barGroup}>
                  <View style={styles.barsRow}>
                    <View
                      style={[
                        styles.bar,
                        { height: incH, backgroundColor: '#10B981' },
                      ]}
                    />
                    <View
                      style={[
                        styles.bar,
                        { height: expH, backgroundColor: '#F43F5E' },
                      ]}
                    />
                  </View>
                  <Text style={styles.barLabel}>{day.label}</Text>
                </View>
              );
            })}
          </View>
        </NeoCard>

        {/* Status Kesehatan Kas */}
        <NeoCard bg={neoColors.amberSoft} style={{ marginTop: 14 }}>
          <Text style={styles.healthKicker}>STATUS KESEHATAN KAS</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <View
              style={[
                styles.healthDot,
                { backgroundColor: isNetPositive ? '#34D399' : '#F43F5E' },
              ]}
            />
            <Text style={styles.healthTitle}>
              {isNetPositive ? 'Surplus Finansial' : 'Defisit Pengeluaran'}
            </Text>
          </View>
          <Text style={styles.healthDesc}>
            {isNetPositive
              ? 'Arus kas Anda bertumbuh sehat dengan penerimaan lebih tinggi dibanding beban.'
              : 'Pengeluaran melebihi pemasukan. Evaluasi pos biaya non-esensial Anda.'}
          </Text>
          <View style={styles.healthStats}>
            <View style={styles.healthRow}>
              <Text style={styles.healthKey}>Plafon Anggaran:</Text>
              <Text style={styles.healthVal}>{formatRupiah(totalBudgetLimit, isBalanceHidden)}</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={styles.healthKey}>Sisa Plafon:</Text>
              <Text style={styles.healthVal}>{formatRupiah(sisaPlafon, isBalanceHidden)}</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={styles.healthKey}>Kewajiban Belum Lunas:</Text>
              <Text style={[styles.healthVal, { color: neoColors.rose }]}>
                {formatRupiah(totalObligations, isBalanceHidden)}
              </Text>
            </View>
          </View>
        </NeoCard>

        {/* Transaksi Terbaru */}
        <NeoCard style={{ marginTop: 14, padding: 0, overflow: 'hidden' }}>
          <View style={styles.recentHeader}>
            <View>
              <Text style={styles.sectionTitle}>Transaksi Terbaru</Text>
              <Text style={styles.recentSub}>5 mutasi terakhir tersimpan</Text>
            </View>
            <NeoButton
              title="Lihat Semua"
              variant="secondary"
              compact
              onPress={() => navigation.navigate('Transaksi')}
            />
          </View>

          {filteredTransactions.length === 0 ? (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: neoColors.muted }}>
                Belum ada transaksi tersimpan.
              </Text>
            </View>
          ) : (
            filteredTransactions.slice(0, 5).map((tx, idx) => {
              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              const isAdjustment = tx.type === 'adjustment';
              const isAdjPlus =
                isAdjustment && (tx.tags?.includes('surplus') || tx.description?.includes('(+'));
              const isAdjMinus =
                isAdjustment && (tx.tags?.includes('defisit') || tx.description?.includes('(-'));

              const amtColor = isIncome
                ? neoColors.emerald
                : isTransfer
                ? neoColors.indigo
                : isAdjustment
                ? neoColors.amberText
                : neoColors.rose;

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
                <View
                  key={tx.id}
                  style={[
                    styles.txRow,
                    idx > 0 && { borderTopWidth: 1.5, borderTopColor: '#EAE8DE' },
                  ]}
                >
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.txDesc} numberOfLines={1}>
                      {tx.description}
                    </Text>
                    <Text style={styles.txMeta}>
                      {formatDate(tx.date)} • {tx.source_account?.name || '-'} •{' '}
                      {isAdjustment ? 'Penyesuaian' : tx.category?.name || 'Umum'}
                    </Text>
                  </View>
                  <Text style={[styles.txAmt, { color: amtColor }]}>
                    {sign}
                    {formatRupiah(tx.amount, isBalanceHidden)}
                  </Text>
                </View>
              );
            })
          )}
        </NeoCard>
      </ScrollView>

      {/* Top-anchored Workspace Dropdown */}
      {wsModalOpen ? (
        <View style={styles.wsDropdownPortal} pointerEvents="box-none">
          <Pressable
            style={styles.wsBackdrop}
            onPress={() => setWsModalOpen(false)}
          />
          <View style={styles.wsDropdownCard}>
            <ScrollView style={{ maxHeight: 260 }} keyboardShouldPersistTaps="handled">
              {wsOptions.map((opt, idx) => {
                const active = opt.value === selectedWorkspace;
                return (
                  <Pressable
                    key={opt.value}
                    unstable_pressDelay={0}
                    onPress={() => {
                      setSelectedWorkspace(opt.value);
                      setWsModalOpen(false);
                    }}
                    style={[
                      styles.wsOption,
                      active && { backgroundColor: neoColors.yellowSoft },
                      idx === wsOptions.length - 1 && { borderBottomWidth: 0 },
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '800', color: neoColors.black }}>
                      {opt.label}
                    </Text>
                    {active ? <Check size={16} color={neoColors.black} strokeWidth={3} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: neoColors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: neoColors.card,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: neoColors.yellow,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    fontSize: 17,
    fontWeight: '900',
    color: neoColors.black,
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: neoColors.black,
  },
  wsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  wsText: {
    fontSize: 11,
    fontWeight: '700',
    color: neoColors.muted,
    maxWidth: 140,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyeBtn: {
    ...neoBoxStyle,
    width: 36,
    height: 36,
    padding: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
  },
  monthBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: neoColors.amberSoft,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderColor: neoColors.black,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 14,
    gap: 4,
  },
  monthBannerLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: neoColors.black,
  },
  monthPill: {
    backgroundColor: neoColors.yellow,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  monthPillText: {
    fontSize: 11,
    fontWeight: '900',
    color: neoColors.black,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.4%',
    padding: 12,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 6,
  },
  kpiLabel: {
    flex: 1,
    fontSize: 10,
    fontWeight: '900',
    color: '#334155',
  },
  kpiIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontSize: 17,
    fontWeight: '900',
    color: neoColors.black,
  },
  kpiSub: {
    fontSize: 10,
    fontWeight: '700',
    color: neoColors.muted,
    marginTop: 6,
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: neoColors.black,
  },
  chartWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 126,
    paddingTop: 14,
  },
  barGroup: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 92,
  },
  bar: {
    width: 10,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderWidth: 1.5,
    borderColor: neoColors.black,
  },
  barLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: neoColors.black,
    marginTop: 5,
  },
  healthKicker: {
    fontSize: 10,
    fontWeight: '900',
    color: '#334155',
    letterSpacing: 0.5,
  },
  healthDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: neoColors.black,
  },
  healthTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: neoColors.black,
  },
  healthDesc: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
    marginTop: 4,
    lineHeight: 16,
  },
  healthStats: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0,0,0,0.15)',
    gap: 6,
  },
  healthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  healthKey: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  healthVal: {
    fontSize: 11,
    fontWeight: '900',
    color: neoColors.black,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: neoColors.amberSoft,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  recentSub: {
    fontSize: 11,
    fontWeight: '600',
    color: neoColors.muted,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  txDesc: {
    fontSize: 13,
    fontWeight: '800',
    color: neoColors.black,
  },
  txMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: neoColors.muted,
    marginTop: 2,
  },
  txAmt: {
    fontSize: 13,
    fontWeight: '900',
  },
  wsDropdownPortal: {
    position: 'absolute',
    top: 64,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  wsBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  wsDropdownCard: {
    marginHorizontal: 14,
    marginTop: 4,
    width: 240,
    backgroundColor: neoColors.card,
    borderRadius: 12,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 4,
    borderColor: neoColors.black,
    overflow: 'hidden',
  },
  wsOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
});
