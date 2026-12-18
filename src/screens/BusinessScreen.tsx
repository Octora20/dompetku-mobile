import React from 'react';
import { View, Text, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { formatDate, formatRupiah } from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';

export const BusinessScreen: React.FC = () => {
  const {
    transactions,
    workspaces,
    isBalanceHidden,
    openQuickTx,
    refresh,
    refreshing,
  } = useAppData();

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
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 12 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <NeoCard bg="#ECFDF5" style={{ flex: 1 }}>
          <Text style={styles.kicker}>PENDAPATAN</Text>
          <Text style={[styles.bigVal, { color: neoColors.emerald }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatRupiah(revenue, isBalanceHidden)}
          </Text>
        </NeoCard>
        <NeoCard bg="#FFF1F2" style={{ flex: 1 }}>
          <Text style={styles.kicker}>BIAYA OPEX</Text>
          <Text style={[styles.bigVal, { color: neoColors.rose }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatRupiah(opex, isBalanceHidden)}
          </Text>
        </NeoCard>
      </View>

      <NeoCard bg={neoColors.amberSoft}>
        <Text style={styles.kicker}>LABA BERSIH (NET PROFIT)</Text>
        <Text
          style={[
            styles.bigVal,
            { color: netProfit >= 0 ? neoColors.indigo : neoColors.rose, fontSize: 20 },
          ]}
        >
          {netProfit >= 0 ? '+' : ''}
          {formatRupiah(netProfit, isBalanceHidden)}
        </Text>
      </NeoCard>

      <NeoButton
        title="Tambah Mutasi Usaha"
        variant="primary"
        icon={<Plus size={15} color="#FFF" strokeWidth={3} />}
        onPress={openQuickTx}
      />

      <NeoCard style={{ padding: 0, overflow: 'hidden' }}>
        <View style={styles.ledgerHeader}>
          <Text style={{ fontSize: 13, fontWeight: '900', color: neoColors.black }}>
            RIWAYAT MUTASI USAHA
          </Text>
          <NeoBadge label={`${businessTxs.length} Trx`} bg="#FFF" />
        </View>
        {businessTxs.length === 0 ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: neoColors.muted, textAlign: 'center' }}>
              Belum ada mutasi usaha terpisah. Pilih workspace Usaha atau sertakan kata kunci usaha/klien/stok.
            </Text>
          </View>
        ) : (
          businessTxs.map((tx, idx) => (
            <View
              key={tx.id}
              style={[
                styles.txRow,
                idx > 0 && { borderTopWidth: 1.5, borderTopColor: '#EAE8DE' },
              ]}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: neoColors.black }}>
                  {tx.description}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '600', color: neoColors.muted, marginTop: 2 }}>
                  {formatDate(tx.date)} • {tx.source_account?.name || '-'}
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '900',
                  color: tx.type === 'income' ? neoColors.emerald : neoColors.rose,
                }}
              >
                {tx.type === 'income' ? '+' : '-'}
                {formatRupiah(tx.amount, isBalanceHidden)}
              </Text>
            </View>
          ))
        )}
      </NeoCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: neoColors.bg },
  kicker: { fontSize: 10, fontWeight: '900', color: '#334155' },
  bigVal: { fontSize: 17, fontWeight: '900', marginTop: 4 },
  ledgerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    backgroundColor: neoColors.yellowSoft,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
});
