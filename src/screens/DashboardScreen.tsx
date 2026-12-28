import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  View,
  Text,
  Modal,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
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
  Calendar,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import {
  formatDate,
  formatRupiah,
  formatShortDayMonth,
  getCurrentMonthKey,
  getCurrentMonthLabel,
} from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import {
  BlurTargetView,
  GlassBackdrop,
  GlassBlurView,
  NeoBadge,
  NeoButton,
  NeoCard,
  ProgressiveEdgeBlur,
} from '../components/ui/NeoUI';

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
  const { theme, getBlurTarget, registerBlurTarget } = useTheme();
  const { t } = useLanguage();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const setBlurRef = useCallback(
    (node: React.ComponentRef<typeof View> | null) => registerBlurTarget('Beranda', node),
    [registerBlurTarget]
  );
  const blurTargetRef = getBlurTarget('Beranda');
  const topBarHeight = insets.top + 58;

  const [wsModalOpen, setWsModalOpen] = useState(false);
  const [wsMounted, setWsMounted] = useState(false);
  const wsAnim = useRef(new Animated.Value(0)).current;

  const [monthModalOpen, setMonthModalOpen] = useState(false);
  const [selectedMonthKey, setSelectedMonthKey] = useState(getCurrentMonthKey());
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear());

  const monthNamesShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthNamesFull = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  const monthOptions = Array.from({ length: 12 }, (_, idx) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - idx);
    const y = d.getFullYear();
    const m = d.getMonth();
    const key = `${y}-${String(m + 1).padStart(2, '0')}`;
    return {
      key,
      label: `${monthNamesFull[m]} ${y}`,
      short: `${monthNamesShort[m]} ${String(y).slice(2)}`,
    };
  });

  useEffect(() => {
    if (wsModalOpen) {
      setWsMounted(true);
      Animated.spring(wsAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 13,
        stiffness: 240,
        mass: 0.65,
      }).start();
    } else {
      Animated.timing(wsAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setWsMounted(false);
      });
    }
  }, [wsModalOpen, wsAnim]);

  const currentMonthKey = selectedMonthKey;
  const selectedMonthOpt = monthOptions.find((m) => m.key === selectedMonthKey);
  const currentMonthLabel = selectedMonthOpt?.label || getCurrentMonthLabel();
  const shortMonthLabel =
    selectedMonthOpt?.short || `${currentMonthLabel.slice(0, 3)} ${currentMonthKey.slice(2, 4)}`;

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
    { value: 'all', label: t('wsAll') },
    { value: 'personal', label: t('wsPersonal') },
    { value: 'business', label: t('wsBusiness') },
    { value: 'shared', label: t('wsShared') },
    ...workspaces
      .filter(
        (w) =>
          !['personal', 'business', 'shared', 'all'].includes(w.id) &&
          !['Keuangan Pribadi', 'Keuangan Usaha'].includes(w.name)
      )
      .map((w) => ({ value: w.id, label: w.name })),
  ];

  const currentWsLabel =
    wsOptions.find((w) => w.value === selectedWorkspace)?.label || t('wsAll');

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <BlurTargetView ref={setBlurRef} style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          {/* <GlassBackdrop /> */}
          <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: topBarHeight + 16 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              progressViewOffset={topBarHeight}
            />
          }
        >
        {/* Hero Balance Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroLabelRow}>
            <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>
              {t('totalBalance')}
            </Text>
            <TouchableOpacity onPress={toggleBalanceHidden} hitSlop={8}>
              {isBalanceHidden ? (
                <EyeOff size={16} color={colors.textSecondary} strokeWidth={2.2} />
              ) : (
                <Eye size={16} color={colors.textSecondary} strokeWidth={2.2} />
              )}
            </TouchableOpacity>
          </View>
          <Text
            style={[styles.heroAmount, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatRupiah(totalBalance, isBalanceHidden)}
          </Text>
          <Text style={[styles.heroMeta, { color: colors.textMuted, marginTop: 4 }]}>
            {filteredAccounts.length} {t('activeAccounts')}
          </Text>
        </View>

        {/* Unified Cash Flow Summary Card (Pemasukan + Pengeluaran + Net Cash Flow) */}
        <NeoCard style={{ padding: 0, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1, padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <View style={[styles.circleIcon, { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.income }]}>
                  <ArrowDown size={13} color="#FFFFFF" strokeWidth={2.6} />
                </View>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>{t('income')}</Text>
              </View>
              <Text
                style={[styles.kpiValue, { color: colors.text, fontSize: 17 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatRupiah(incomeTotal, isBalanceHidden)}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted, marginTop: 2 }]}>
                {incomeTransactions.length} {t('txIn')}
              </Text>
            </View>

            <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.divider }} />

            <View style={{ flex: 1, padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <View style={[styles.circleIcon, { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.expense }]}>
                  <ArrowUp size={13} color="#FFFFFF" strokeWidth={2.6} />
                </View>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>{t('expense')}</Text>
              </View>
              <Text
                style={[styles.kpiValue, { color: colors.text, fontSize: 17 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatRupiah(expenseTotal, isBalanceHidden)}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted, marginTop: 2 }]}>
                {expenseTransactions.length} {t('txOut')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.netRow,
              {
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.divider,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View
                style={[
                  styles.netIconBox,
                  {
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    backgroundColor: isNetPositive ? colors.incomeSoft : colors.dangerSoft,
                  },
                ]}
              >
                {isNetPositive ? (
                  <TrendingUp size={16} color={colors.income} strokeWidth={2.4} />
                ) : (
                  <TrendingDown size={16} color={colors.danger} strokeWidth={2.4} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.netLabel, { color: colors.textSecondary }]}>
                  Net Cash Flow
                </Text>
                <Text
                  style={[
                    styles.netValue,
                    { color: isNetPositive ? colors.incomeText : colors.dangerText, fontSize: 15 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {isNetPositive ? '+' : ''}
                  {formatRupiah(netCashFlow, isBalanceHidden)}
                </Text>
              </View>
            </View>
            <NeoBadge
              label={`${t('savings')} ${savingsRate}%`}
              bg={savingsRate >= 20 ? colors.incomeSoft : colors.warningSoft}
              color={savingsRate >= 20 ? colors.incomeText : colors.warningText}
            />
          </View>
        </NeoCard>

        {/* 7-Day Cash Flow Bar Chart */}
        <NeoCard style={{ marginTop: 12 }}>
          <View style={[styles.sectionHeader, { borderBottomColor: colors.divider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Activity size={16} color={colors.primary} strokeWidth={2.3} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t('cashFlow7Days')}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <NeoBadge label={t('inLabel')} bg={colors.incomeSoft} color={colors.incomeText} />
              <NeoBadge label={t('outLabel')} bg={colors.expenseSoft} color={colors.expenseText} />
            </View>
          </View>

          <View style={styles.chartWrap}>
            {last7Days.map((day) => {
              const inc = dayMap[day.key].income;
              const exp = dayMap[day.key].expense;
              const incH = inc > 0 ? Math.max(8, Math.round((inc / maxChartVal) * 88)) : 3;
              const expH = exp > 0 ? Math.max(8, Math.round((exp / maxChartVal) * 88)) : 3;
              return (
                <View key={day.key} style={styles.barGroup}>
                  <View style={styles.barsRow}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: incH,
                          backgroundColor: colors.income,
                          opacity: inc > 0 ? 1 : 0.25,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.bar,
                        {
                          height: expH,
                          backgroundColor: colors.expense,
                          opacity: exp > 0 ? 1 : 0.25,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, { color: colors.textMuted }]}>{day.label}</Text>
                </View>
              );
            })}
          </View>
        </NeoCard>

        {/* Status Kesehatan Kas */}
        <NeoCard style={{ marginTop: 12 }}>
          <Text style={[styles.healthKicker, { color: colors.textMuted }]}>
            {t('cashHealth')}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <View
              style={[
                styles.healthDot,
                { backgroundColor: isNetPositive ? colors.income : colors.danger },
              ]}
            />
            <Text style={[styles.healthTitle, { color: colors.text }]}>
              {isNetPositive ? t('surplusTitle') : t('deficitTitle')}
            </Text>
          </View>
          <Text style={[styles.healthDesc, { color: colors.textSecondary }]}>
            {isNetPositive ? t('surplusDesc') : t('deficitDesc')}
          </Text>
          <View style={[styles.healthStats, { borderTopColor: colors.divider }]}>
            <View style={styles.healthRow}>
              <Text style={[styles.healthKey, { color: colors.textSecondary }]}>
                {t('budgetLimit')}
              </Text>
              <Text style={[styles.healthVal, { color: colors.text }]}>
                {formatRupiah(totalBudgetLimit, isBalanceHidden)}
              </Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={[styles.healthKey, { color: colors.textSecondary }]}>
                {t('remainingBudget')}
              </Text>
              <Text style={[styles.healthVal, { color: colors.text }]}>
                {formatRupiah(sisaPlafon, isBalanceHidden)}
              </Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={[styles.healthKey, { color: colors.textSecondary }]}>
                {t('unpaidObligations')}
              </Text>
              <Text style={[styles.healthVal, { color: colors.dangerText }]}>
                {formatRupiah(totalObligations, isBalanceHidden)}
              </Text>
            </View>
          </View>
        </NeoCard>

        {/* Transaksi Terbaru */}
        <NeoCard style={{ marginTop: 12, padding: 0, overflow: 'hidden' }}>
          <View style={[styles.recentHeader, { borderBottomColor: colors.divider }]}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('recentTitle')}</Text>
              <Text style={[styles.recentSub, { color: colors.textMuted }]}>
                {t('recentSub')}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Transaksi')}>
              <Text style={[styles.seeAllText, { color: colors.textSecondary }]}>
                {t('seeAll')}
              </Text>
            </TouchableOpacity>
          </View>

          {filteredTransactions.length === 0 ? (
            <View style={{ padding: 28, alignItems: 'center' }}>
              <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
                {t('noTxYet')}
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
                ? colors.incomeText
                : isTransfer
                ? colors.primary
                : isAdjustment
                ? colors.warningText
                : colors.text;

              const dotBg = isIncome
                ? colors.incomeSoft
                : isTransfer
                ? colors.primarySoft
                : isAdjustment
                ? colors.warningSoft
                : colors.orangeSoft;

              const dotFg = isIncome
                ? colors.income
                : isTransfer
                ? colors.primary
                : isAdjustment
                ? colors.warning
                : colors.orange;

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
                    idx > 0 && { borderTopWidth: 1, borderTopColor: colors.divider },
                  ]}
                >
                  <View style={[styles.txAvatar, { backgroundColor: dotBg }]}>
                    <Wallet size={16} color={dotFg} strokeWidth={2.2} />
                  </View>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={[styles.txDesc, { color: colors.text }]} numberOfLines={1}>
                      {tx.description}
                    </Text>
                    <Text style={[styles.txMeta, { color: colors.textMuted }]} numberOfLines={1}>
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
        </View>
      </BlurTargetView>

      {/* Floating Top App Bar with Progressive Blur & Gradient Fade */}
      <View
        pointerEvents="box-none"
        style={[styles.topBarOverlay, { paddingTop: insets.top }]}
      >
        <ProgressiveEdgeBlur
          position="top"
          height={topBarHeight + 68}
          blurTarget={blurTargetRef}
        />
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={[styles.logoBox, { backgroundColor: colors.orange }]}>
              <Text style={styles.logoLetter}>D</Text>
            </View>
            <TouchableOpacity
              onPress={() => setWsModalOpen((p) => !p)}
              style={[
                styles.wsPillWrap,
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
                style={styles.wsPill}
              >
                <Text style={[styles.wsText, { color: colors.text }]} numberOfLines={1}>
                  {currentWsLabel}
                </Text>
                {wsModalOpen ? (
                  <ChevronUp size={13} color={colors.textSecondary} strokeWidth={2.5} />
                ) : (
                  <ChevronDown size={13} color={colors.textSecondary} strokeWidth={2.5} />
                )}
              </GlassBlurView>
            </TouchableOpacity>
          </View>

          <View style={styles.topActions}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                setWsModalOpen(false);
                setMonthModalOpen((p) => !p);
              }}
              style={[
                styles.monthChipWrap,
                {
                  borderColor: monthModalOpen ? colors.primary : colors.navBorder,
                  ...theme.cardShadow,
                },
              ]}
            >
              <GlassBlurView
                blurTarget={blurTargetRef}
                borderRadius={radius.pill}
                overlayColor={colors.navBg}
                style={styles.monthChip}
              >
                <Calendar size={12} color={monthModalOpen ? colors.primary : colors.textSecondary} strokeWidth={2.2} />
                <Text style={[styles.monthChipText, { color: monthModalOpen ? colors.primary : colors.text }]}>
                  {shortMonthLabel}
                </Text>
                {monthModalOpen ? (
                  <ChevronUp size={12} color={colors.primary} strokeWidth={2.5} />
                ) : (
                  <ChevronDown size={12} color={colors.textSecondary} strokeWidth={2.5} />
                )}
              </GlassBlurView>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Month Picker Modal (matching DatePickerModal style) */}
      <Modal
        visible={monthModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthModalOpen(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.55)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
          onPress={() => setMonthModalOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 340,
              backgroundColor: theme.isDark ? '#181A20' : '#FFFFFF',
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.navBorder,
              padding: 16,
              ...theme.cardShadow,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <Text
                style={{
                  fontFamily: appFonts.extrabold,
                  fontSize: 15,
                  fontWeight: '800',
                  color: colors.text,
                }}
              >
                {t('pickMonth')}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setPickerYear((y) => y - 1)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: colors.surfaceSubtle,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontFamily: appFonts.bold, fontSize: 15, color: colors.text }}>‹</Text>
                </TouchableOpacity>
                <Text style={{ fontFamily: appFonts.bold, fontSize: 14, color: colors.text, minWidth: 42, textAlign: 'center' }}>
                  {pickerYear}
                </Text>
                <TouchableOpacity
                  onPress={() => setPickerYear((y) => y + 1)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: colors.surfaceSubtle,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontFamily: appFonts.bold, fontSize: 15, color: colors.text }}>›</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {monthNamesShort.map((mName, idx) => {
                const key = `${pickerYear}-${String(idx + 1).padStart(2, '0')}`;
                const active = key === selectedMonthKey;
                return (
                  <TouchableOpacity
                    key={key}
                    activeOpacity={0.75}
                    onPress={() => {
                      setSelectedMonthKey(key);
                      setMonthModalOpen(false);
                    }}
                    style={{
                      width: '31%',
                      paddingVertical: 11,
                      borderRadius: radius.md,
                      borderWidth: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: active ? appFonts.bold : appFonts.medium,
                        fontSize: 13,
                        color: active ? colors.primary : colors.text,
                      }}
                    >
                      {mName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <NeoButton
                title={t('thisMonth')}
                variant="secondary"
                compact
                onPress={() => {
                  const now = new Date();
                  setPickerYear(now.getFullYear());
                  setSelectedMonthKey(getCurrentMonthKey());
                  setMonthModalOpen(false);
                }}
                style={{ flex: 1, borderRadius: radius.pill }}
              />
              <NeoButton
                title={t('close')}
                variant="primary"
                compact
                onPress={() => setMonthModalOpen(false)}
                style={{ flex: 1, borderRadius: radius.pill }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Top-anchored Workspace Dropdown */}
      {wsMounted ? (
        <View
          style={[styles.wsDropdownPortal, { top: topBarHeight + 4 }]}
          pointerEvents="box-none"
        >
          <Pressable
            style={styles.wsBackdrop}
            onPress={() => setWsModalOpen(false)}
          />
          <Animated.View
            style={[
              styles.wsDropdownCard,
              {
                borderColor: colors.navBorder,
                ...theme.cardShadow,
                opacity: wsAnim,
                transform: [
                  {
                    translateY: wsAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-14, 0],
                    }),
                  },
                  {
                    scale: wsAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.78, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <GlassBlurView
              blurTarget={blurTargetRef}
              borderRadius={radius.lg}
              overlayColor={colors.navBg}
            >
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
                        { borderBottomColor: colors.divider },
                        active && { backgroundColor: colors.primarySoft },
                        idx === wsOptions.length - 1 && { borderBottomWidth: 0 },
                      ]}
                    >
                      <Text
                        style={{
                          fontFamily: appFonts.semibold,
                          fontSize: 13,
                          fontWeight: '600',
                          color: active ? colors.primary : colors.text,
                        }}
                      >
                        {opt.label}
                      </Text>
                      {active ? <Check size={16} color={colors.primary} strokeWidth={2.8} /> : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </GlassBlurView>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    fontFamily: appFonts.extrabold,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  wsPillWrap: {
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
    flexShrink: 1,
  },
  wsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  wsText: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthChipWrap: {
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  monthChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  monthChipText: {
    fontFamily: appFonts.semibold,
    fontSize: 11,
    fontWeight: '600',
  },
  iconCircleWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  iconCircleBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 112,
  },
  heroSection: {
    paddingVertical: 12,
    marginBottom: 8,
  },
  heroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroLabel: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
  },
  heroAmount: {
    fontFamily: appFonts.black,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginTop: 6,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroMeta: {
    fontFamily: appFonts.medium,
    fontSize: 12,
    fontWeight: '500',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 12,
  },
  kpiHalfCard: {
    flex: 1,
    padding: 16,
  },
  circleIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  kpiValue: {
    fontFamily: appFonts.extrabold,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  kpiLabel: {
    fontFamily: appFonts.medium,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 3,
  },
  kpiSub: {
    fontFamily: appFonts.regular,
    fontSize: 11,
    fontWeight: '400',
    marginTop: 2,
  },
  netRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  netIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  netLabel: {
    fontFamily: appFonts.medium,
    fontSize: 11,
    fontWeight: '500',
  },
  netValue: {
    fontFamily: appFonts.extrabold,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontFamily: appFonts.bold,
    fontSize: 15,
    fontWeight: '700',
  },
  chartWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 124,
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
    gap: 4,
    height: 90,
  },
  bar: {
    width: 9,
    borderRadius: 5,
  },
  barLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 6,
  },
  healthKicker: {
    fontFamily: appFonts.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  healthDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  healthTitle: {
    fontFamily: appFonts.bold,
    fontSize: 15,
    fontWeight: '700',
  },
  healthDesc: {
    fontFamily: appFonts.regular,
    fontSize: 12,
    fontWeight: '400',
    marginTop: 5,
    lineHeight: 18,
  },
  healthStats: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 7,
  },
  healthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  healthKey: {
    fontFamily: appFonts.medium,
    fontSize: 12,
    fontWeight: '500',
  },
  healthVal: {
    fontFamily: appFonts.bold,
    fontSize: 12,
    fontWeight: '700',
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  recentSub: {
    fontFamily: appFonts.regular,
    fontSize: 11,
    fontWeight: '400',
    marginTop: 2,
  },
  seeAllText: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  txAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txDesc: {
    fontFamily: appFonts.semibold,
    fontSize: 14,
    fontWeight: '600',
  },
  txMeta: {
    fontFamily: appFonts.regular,
    fontSize: 11,
    fontWeight: '400',
    marginTop: 2,
  },
  txAmt: {
    fontFamily: appFonts.bold,
    fontSize: 14,
    fontWeight: '700',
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
  },
  wsDropdownCard: {
    marginHorizontal: 16,
    marginTop: 4,
    width: 240,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  wsOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
});
