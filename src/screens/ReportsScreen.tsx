import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate, formatRupiah, getCurrentMonthKey } from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import {
  BlurTargetView,
  GlassBackdrop,
  GlassBlurView,
  NeoBadge,
  NeoCard,
  ProgressiveEdgeBlur,
} from '../components/ui/NeoUI';

export const ReportsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { filteredTransactions, isBalanceHidden, refresh, refreshing } = useAppData();
  const { theme, getBlurTarget, registerBlurTarget } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const setBlurRef = useCallback(
    (node: React.ComponentRef<typeof View> | null) => registerBlurTarget('Reports', node),
    [registerBlurTarget]
  );
  const blurTargetRef = getBlurTarget('Reports');
  const topHeaderHeight = insets.top + 118;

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
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <BlurTargetView ref={setBlurRef} style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <GlassBackdrop />
          <ScrollView
            style={styles.container}
            contentContainerStyle={{
              padding: 16,
              paddingTop: topHeaderHeight + 16,
              paddingBottom: 32,
              gap: 12,
            }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
            }
          >
            {/* Summary Grid */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <NeoCard style={{ flex: 1 }}>
          <Text style={[styles.kicker, { color: colors.textMuted }]}>TOTAL PEMASUKAN</Text>
          <Text
            style={[styles.bigVal, { color: colors.incomeText }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatRupiah(totalIncome, isBalanceHidden)}
          </Text>
        </NeoCard>
        <NeoCard style={{ flex: 1 }}>
          <Text style={[styles.kicker, { color: colors.textMuted }]}>TOTAL PENGELUARAN</Text>
          <Text
            style={[styles.bigVal, { color: colors.expenseText }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatRupiah(totalExpense, isBalanceHidden)}
          </Text>
        </NeoCard>
      </View>

      <NeoCard>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.kicker, { color: colors.textMuted }]}>
              NET SAVINGS (ARUS KAS BERSIH)
            </Text>
            <Text
              style={[
                styles.bigVal,
                { color: netSavings >= 0 ? colors.incomeText : colors.dangerText },
              ]}
            >
              {netSavings >= 0 ? '+' : ''}
              {formatRupiah(netSavings, isBalanceHidden)}
            </Text>
          </View>
          <NeoBadge
            label={`Rasio: ${savingsRate}%`}
            bg={savingsRate >= 20 ? colors.incomeSoft : colors.warningSoft}
            color={savingsRate >= 20 ? colors.incomeText : colors.warningText}
          />
        </View>
      </NeoCard>

      {/* Expense by Category */}
      <NeoCard>
        <View style={[styles.sectionHeader, { borderBottomColor: colors.divider }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            PENGELUARAN PER KATEGORI
          </Text>
          <NeoBadge
            label={`${categoryList.length} Kategori`}
            bg={colors.surfaceSubtle}
            color={colors.textSecondary}
          />
        </View>
        {categoryList.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Belum ada pengeluaran pada periode ini.
          </Text>
        ) : (
          <View style={{ gap: 12, marginTop: 12 }}>
            {categoryList.map(([name, val]) => {
              const pct = totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0;
              return (
                <View key={name} style={{ gap: 5 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontFamily: appFonts.semibold, fontSize: 12, fontWeight: '600', color: colors.text }}>
                      {name} ({pct}%)
                    </Text>
                    <Text style={{ fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700', color: colors.text }}>
                      {formatRupiah(val, isBalanceHidden)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.track,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <View
                      style={[styles.fill, { width: `${pct}%`, backgroundColor: colors.primary }]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </NeoCard>

      {/* Expense by Account */}
      <NeoCard>
        <View style={[styles.sectionHeader, { borderBottomColor: colors.divider }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>BEBAN PER REKENING</Text>
          <NeoBadge label="Arus Keluar" bg={colors.expenseSoft} color={colors.expenseText} />
        </View>
        {accountList.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Belum ada mutasi rekening pada periode ini.
          </Text>
        ) : (
          <View style={{ gap: 12, marginTop: 12 }}>
            {accountList.map(([name, val]) => {
              const pct = totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0;
              return (
                <View key={name} style={{ gap: 5 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontFamily: appFonts.semibold, fontSize: 12, fontWeight: '600', color: colors.text }}>
                      {name} ({pct}%)
                    </Text>
                    <Text style={{ fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700', color: colors.expenseText }}>
                      {formatRupiah(val, isBalanceHidden)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.track,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <View
                      style={[styles.fill, { width: `${pct}%`, backgroundColor: colors.expense }]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </NeoCard>

      {/* Laporan Penyesuaian Saldo (Adjustment) */}
      <NeoCard>
        <View style={[styles.sectionHeader, { borderBottomColor: colors.divider }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            LAPORAN PENYESUAIAN SALDO
          </Text>
          <NeoBadge
            label={`${adjustmentTxs.length} Catatan`}
            bg={colors.warningSoft}
            color={colors.warningText}
          />
        </View>
        <Text style={{ fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', color: colors.textMuted, marginTop: 8 }}>
          Tidak memengaruhi Total Pemasukan, Pengeluaran, maupun Net Cash Flow.
        </Text>
        {adjustmentTxs.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Belum ada catatan penyesuaian saldo pada periode ini.
          </Text>
        ) : (
          <View style={{ gap: 8, marginTop: 10 }}>
            {adjustmentTxs.map((tx) => {
              const isPlus = tx.tags?.includes('surplus') || tx.description?.includes('(+');
              const isMinus = tx.tags?.includes('defisit') || tx.description?.includes('(-');
              return (
                <View
                  key={tx.id}
                  style={[
                    styles.adjRow,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontFamily: appFonts.semibold, fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
                      {formatDate(tx.date)} • {tx.source_account?.name || '-'}
                    </Text>
                    <Text
                      style={{
                        fontFamily: appFonts.bold,
                        fontSize: 13,
                        fontWeight: '700',
                        color: colors.text,
                        marginTop: 2,
                      }}
                    >
                      {tx.description}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontFamily: appFonts.extrabold,
                      fontSize: 13,
                      fontWeight: '800',
                      color: isPlus
                        ? colors.incomeText
                        : isMinus
                        ? colors.dangerText
                        : colors.warningText,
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
        </View>
      </BlurTargetView>

      {/* Floating Header + Period Switcher with Gradient Fade */}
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
              {navigation.canGoBack() ? (
                <TouchableOpacity
                  onPress={() => navigation.goBack()}
                  hitSlop={8}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceSubtle,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 10,
                  }}
                >
                  <ChevronLeft size={18} color={colors.text} strokeWidth={2.4} />
                </TouchableOpacity>
              ) : null}
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
                  Laporan & Analisis
                </Text>
                <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  Ringkasan pemasukan, pengeluaran & tabungan
                </Text>
              </View>
            </GlassBlurView>
          </View>

          <View
            style={[
              styles.periodRow,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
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
                  style={[
                    styles.periodBtn,
                    active && {
                      backgroundColor: colors.surfaceElevated,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.periodText,
                      { color: active ? colors.text : colors.textSecondary },
                    ]}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  topBarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  headerBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  headerBubbleWrap: {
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
  periodRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  periodBtn: { flex: 1, paddingVertical: 9, borderRadius: radius.sm, alignItems: 'center' },
  periodText: { fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700' },
  kicker: { fontFamily: appFonts.bold, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  bigVal: { fontFamily: appFonts.black, fontSize: 18, fontWeight: '900', marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  sectionTitle: { fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  emptyText: { fontFamily: appFonts.semibold, textAlign: 'center', paddingVertical: 18, fontSize: 12, fontWeight: '600' },
  track: {
    height: 8,
    borderRadius: 99,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 99 },
  adjRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
