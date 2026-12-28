import React from 'react';
import { View, Text, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate, formatRupiah } from '../lib/formatters';
import { appFonts } from '../theme/glass';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

export const BusinessScreen: React.FC = () => {
  const {
    transactions,
    workspaces,
    isBalanceHidden,
    openQuickTx,
    refresh,
    refreshing,
  } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const businessWsIds = workspaces.filter((w) => w.type === 'business').map((w) => w.id);

  const businessTxs = transactions.filter(
    (t) =>
      !t.is_deleted &&
      (t.workspace_id === 'business' ||
        (t.workspace_id && businessWsIds.includes(t.workspace_id)) ||
        t.description.toLowerCase().includes('usaha') ||
        t.description.toLowerCase().includes('klien') ||
        t.description.toLowerCase().includes('stok'))
  );

  const revenue = businessTxs
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const opex = businessTxs
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const netProfit = revenue - opex;

  return (
    <ScreenHeaderShell
      blurKey="Business"
      title="Keuangan Usaha"
      subtitle="Pantau pendapatan, biaya & laba bersih"
    >
      {(contentTopPadding) => (
        <ScrollView
          style={styles.container}
          contentContainerStyle={{ padding: 16, paddingTop: contentTopPadding, paddingBottom: 32, gap: 12 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
          }
        >
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <NeoCard style={{ flex: 1 }}>
          <Text style={[styles.kicker, { color: colors.textMuted }]}>PENDAPATAN</Text>
          <Text
            style={[styles.bigVal, { color: colors.incomeText }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatRupiah(revenue, isBalanceHidden)}
          </Text>
        </NeoCard>
        <NeoCard style={{ flex: 1 }}>
          <Text style={[styles.kicker, { color: colors.textMuted }]}>BIAYA OPEX</Text>
          <Text
            style={[styles.bigVal, { color: colors.expenseText }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatRupiah(opex, isBalanceHidden)}
          </Text>
        </NeoCard>
      </View>

      <NeoCard>
        <Text style={[styles.kicker, { color: colors.textMuted }]}>
          LABA BERSIH (NET PROFIT)
        </Text>
        <Text
          style={[
            styles.bigVal,
            {
              color: netProfit >= 0 ? colors.incomeText : colors.dangerText,
              fontSize: 22,
            },
          ]}
        >
          {netProfit >= 0 ? '+' : ''}
          {formatRupiah(netProfit, isBalanceHidden)}
        </Text>
      </NeoCard>

      <NeoButton
        title="Tambah Mutasi Usaha"
        variant="primary"
        icon={<Plus size={15} color="#FFF" strokeWidth={2.6} />}
        onPress={openQuickTx}
      />

      <NeoCard style={{ padding: 0, overflow: 'hidden' }}>
        <View style={[styles.ledgerHeader, { borderBottomColor: colors.divider }]}>
          <Text style={{ fontFamily: appFonts.bold, fontSize: 13, fontWeight: '700', color: colors.text }}>
            RIWAYAT MUTASI USAHA
          </Text>
          <NeoBadge
            label={`${businessTxs.length} Trx`}
            bg={colors.surfaceSubtle}
            color={colors.textSecondary}
          />
        </View>
        {businessTxs.length === 0 ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <Text
              style={{
                fontFamily: appFonts.medium,
                fontSize: 12,
                fontWeight: '500',
                color: colors.textMuted,
                textAlign: 'center',
              }}
            >
              Belum ada mutasi usaha terpisah. Pilih workspace Usaha atau sertakan kata kunci usaha/klien/stok.
            </Text>
          </View>
        ) : (
          businessTxs.map((tx, idx) => (
            <View
              key={tx.id}
              style={[
                styles.txRow,
                idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
              ]}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text
                  style={{
                    fontFamily: appFonts.semibold,
                    fontSize: 13.5,
                    fontWeight: '600',
                    color: colors.text,
                    textTransform: 'uppercase',
                    letterSpacing: 0.2,
                  }}
                  numberOfLines={1}
                >
                  {tx.description}
                </Text>
                <Text
                  style={{
                    fontFamily: appFonts.medium,
                    fontSize: 11,
                    fontWeight: '500',
                    color: colors.textMuted,
                    marginTop: 2,
                    textTransform: 'uppercase',
                    letterSpacing: 0.3,
                  }}
                  numberOfLines={1}
                >
                  {formatDate(tx.date)} • {tx.source_account?.name || '-'}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: appFonts.bold,
                  fontSize: 13.5,
                  fontWeight: '700',
                  letterSpacing: -0.2,
                  color: tx.type === 'income' ? colors.incomeText : colors.expenseText,
                }}
                numberOfLines={1}
              >
                {tx.type === 'income' ? '+' : '-'}
                {formatRupiah(tx.amount, isBalanceHidden)}
              </Text>
            </View>
          ))
        )}
      </NeoCard>
    </ScrollView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  kicker: { fontFamily: appFonts.bold, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  bigVal: { fontFamily: appFonts.black, fontSize: 18, fontWeight: '900', marginTop: 4 },
  ledgerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
