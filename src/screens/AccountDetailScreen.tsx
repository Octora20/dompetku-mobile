import React, { useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ArrowLeftRight,
  Edit3,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { Account, Transaction } from '../types/database';
import {
  formatDate,
  formatRupiah,
  getCurrentMonthKey,
  getTodayDateStr,
} from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const AccountDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialAccount: Account = route.params?.account;

  const {
    filteredAccounts,
    filteredTransactions,
    isBalanceHidden,
    refresh,
    refreshing,
  } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;

  const account =
    filteredAccounts.find((a) => a.id === initialAccount?.id) || initialAccount;

  const monthKey = getCurrentMonthKey();

  const monthTransactions = useMemo(() => {
    if (!account?.id) return [];
    return filteredTransactions
      .filter((t) => {
        if (t.is_deleted) return false;
        const usesAccount =
          t.source_account_id === account.id || t.destination_account_id === account.id;
        if (!usesAccount) return false;
        const txDate = t.date ? t.date.slice(0, 10) : '';
        return txDate.startsWith(monthKey);
      })
      .sort((a, b) => {
        const dA = a.date ? a.date.slice(0, 10) : '';
        const dB = b.date ? b.date.slice(0, 10) : '';
        if (dB !== dA) return dB.localeCompare(dA);
        return (b.created_at || '').localeCompare(a.created_at || '');
      });
  }, [filteredTransactions, account?.id, monthKey]);

  const { totalIn, totalOut } = useMemo(() => {
    let incoming = 0;
    let outgoing = 0;
    for (const tx of monthTransactions) {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'income') {
        incoming += amt;
      } else if (tx.type === 'expense') {
        outgoing += amt;
      } else if (tx.type === 'transfer') {
        if (tx.destination_account_id === account?.id) incoming += amt;
        if (tx.source_account_id === account?.id) outgoing += amt;
      }
    }
    return { totalIn: incoming, totalOut: outgoing };
  }, [monthTransactions, account?.id]);

  const todayStr = getTodayDateStr();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

  function handleOpenEditAccount() {
    navigation.navigate('AccountForm', { account });
  }

  function handleOpenTransfer() {
    navigation.navigate('QuickTransaction', {
      initialType: 'transfer',
      sourceAccountId: account.id,
    });
  }

  function handleOpenReconcile() {
    navigation.navigate('ReconcileAccount', { account });
  }

  function handleOpenTx(tx: Transaction) {
    navigation.navigate('EditTransaction', { tx });
  }

  return (
    <ScreenHeaderShell
      blurKey="AccountDetail"
      title={account?.name || 'Detail Rekening'}
      subtitle={account?.bank_name || (account?.type ? account.type.toUpperCase() : 'Rekening')}
    >
      {(contentTopPadding) => (
        <FlatList
          data={monthTransactions}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: contentTopPadding,
            paddingBottom: 40,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              progressViewOffset={contentTopPadding}
            />
          }
          ListHeaderComponent={
            <View style={{ paddingHorizontal: 16, marginBottom: 12, gap: 12 }}>
              <NeoCard bg={colors.navBg} style={{ borderColor: colors.navBorder, padding: 16 }}>
                <Text style={[styles.balanceLabel, { color: colors.textMuted }]}>
                  SALDO TERCATAT
                </Text>
                <Text style={[styles.balanceVal, { color: colors.text }]} numberOfLines={1}>
                  {formatRupiah(Number(account?.current_balance || 0), isBalanceHidden)}
                </Text>

                <View style={[styles.summaryRow, { borderTopColor: colors.divider }]}>
                  <Text style={[styles.summaryMeta, { color: colors.textMuted }]}>
                    Bulan ini ({monthTransactions.length} trx)
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <NeoBadge
                      label={`+${formatRupiah(totalIn, isBalanceHidden)}`}
                      bg={colors.incomeSoft}
                      color={colors.incomeText}
                    />
                    <NeoBadge
                      label={`-${formatRupiah(totalOut, isBalanceHidden)}`}
                      bg={colors.expenseSoft}
                      color={colors.expenseText}
                    />
                  </View>
                </View>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleOpenTransfer}
                    style={[
                      styles.glassActionBtn,
                      {
                        flex: 1,
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.navBorder,
                      },
                    ]}
                  >
                    <ArrowLeftRight size={13} color={colors.text} strokeWidth={2.2} />
                    <Text style={[styles.glassActionText, { color: colors.text }]}>Transfer</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleOpenReconcile}
                    style={[
                      styles.glassActionBtn,
                      {
                        flex: 1.15,
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.navBorder,
                      },
                    ]}
                  >
                    <SlidersHorizontal size={13} color={colors.text} strokeWidth={2.2} />
                    <Text style={[styles.glassActionText, { color: colors.text }]}>Rekonsiliasi</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleOpenEditAccount}
                    style={[
                      styles.glassActionBtn,
                      {
                        flex: 0.9,
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primary,
                      },
                    ]}
                  >
                    <Edit3 size={13} color={colors.primary} strokeWidth={2.2} />
                    <Text style={[styles.glassActionText, { color: colors.primary }]}>Edit</Text>
                  </TouchableOpacity>
                </View>
              </NeoCard>
            </View>
          }
          ListEmptyComponent={
            <View style={{ paddingHorizontal: 16 }}>
              <NeoCard style={{ padding: 28, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
                  Belum ada transaksi bulan ini untuk rekening ini.
                </Text>
              </NeoCard>
            </View>
          }
          renderItem={({ item: tx, index }) => {
            const isIncome = tx.type === 'income';
            const isTransfer = tx.type === 'transfer';
            const isTransferIn = isTransfer && tx.destination_account_id === account?.id;
            const isAdjustment = tx.type === 'adjustment';
            const isAdjPlus =
              isAdjustment && (tx.tags?.includes('surplus') || tx.description?.includes('(+'));
            const isAdjMinus =
              isAdjustment && (tx.tags?.includes('defisit') || tx.description?.includes('(-'));

            const amtColor =
              isIncome || isTransferIn
                ? colors.incomeText
                : isAdjustment
                ? colors.warningText
                : colors.expenseText;
            const sign =
              isIncome || isTransferIn
                ? '+'
                : isAdjustment
                ? isAdjPlus
                  ? '+'
                  : isAdjMinus
                  ? '-'
                  : '±'
                : '-';

            const prevTx = index > 0 ? monthTransactions[index - 1] : null;
            const showDateHeader = !prevTx || prevTx.date !== tx.date;
            const dateLabel =
              tx.date === todayStr
                ? 'Hari Ini'
                : tx.date === yesterdayStr
                ? 'Kemarin'
                : formatDate(tx.date);

            const isFirstItem = index === 0;
            const isLastItem = index === monthTransactions.length - 1;

            return (
              <View
                style={[
                  isFirstItem && {
                    borderTopLeftRadius: radius.lg,
                    borderTopRightRadius: radius.lg,
                    overflow: 'hidden',
                  },
                ]}
              >
                {showDateHeader ? (
                  <View
                    style={[
                      styles.dateBar,
                      { backgroundColor: colors.surfaceSubtle },
                    ]}
                  >
                    <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                      {dateLabel}
                    </Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  activeOpacity={0.65}
                  onPress={() => handleOpenTx(tx)}
                  style={[
                    styles.txRow,
                    {
                      backgroundColor: colors.surface,
                      borderBottomColor: colors.divider,
                      borderBottomWidth: isLastItem ? 0 : StyleSheet.hairlineWidth,
                    },
                  ]}
                >
                  <View style={[styles.iconCircle, { backgroundColor: colors.surfaceSubtle }]}>
                    {isAdjustment ? (
                      <SlidersHorizontal size={16} color={colors.textSecondary} strokeWidth={2.2} />
                    ) : isTransfer ? (
                      <ArrowLeftRight size={16} color={colors.textSecondary} strokeWidth={2.2} />
                    ) : (
                      getCategoryIconComponent(tx.category?.icon, 16, colors.textSecondary)
                    )}
                  </View>

                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={[styles.txTitle, { color: colors.text }]} numberOfLines={1}>
                      {tx.description}
                    </Text>
                    <Text style={[styles.txMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                      {isTransfer
                        ? `${tx.source_account?.name || 'Asal'} → ${tx.destination_account?.name || 'Tujuan'}`
                        : isAdjustment
                        ? 'Penyesuaian Saldo'
                        : tx.category?.name || 'Umum'}
                    </Text>
                  </View>

                  <Text style={[styles.txAmount, { color: amtColor }]} numberOfLines={1}>
                    {sign}
                    {formatRupiah(tx.amount, isBalanceHidden)}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  balanceLabel: {
    fontFamily: appFonts.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  balanceVal: {
    fontFamily: appFonts.black,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 4,
    letterSpacing: -0.5,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  summaryMeta: {
    fontFamily: appFonts.semibold,
    fontSize: 11,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  glassActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  glassActionText: {
    fontFamily: appFonts.bold,
    fontSize: 12,
    fontWeight: '700',
  },
  dateBar: {
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  dateText: {
    fontFamily: appFonts.bold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txTitle: {
    fontFamily: appFonts.semibold,
    fontSize: 13.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  txMeta: {
    fontFamily: appFonts.medium,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  txAmount: {
    fontFamily: appFonts.bold,
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
