import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Plus, Edit3, Trash2 } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { supabase } from '../lib/supabase';
import {
  calculatePercentage,
  formatRupiah,
  getCurrentMonthKey,
} from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoButton, NeoCard } from '../components/ui/NeoUI';

export const BudgetsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const {
    session,
    budgets,
    filteredTransactions,
    isBalanceHidden,
    refresh,
    refreshing,
  } = useAppData();

  const monthKey = getCurrentMonthKey();

  function getSpentForCategory(catId: string): number {
    return filteredTransactions
      .filter(
        (t) =>
          !t.is_deleted &&
          t.type === 'expense' &&
          t.category_id === catId &&
          t.date?.slice(0, 7) === monthKey
      )
      .reduce((s, t) => s + Number(t.amount || 0), 0);
  }

  function handleDelete(id: string) {
    if (!session?.user?.id) return;
    Alert.alert('Hapus Anggaran', 'Hapus batas anggaran kategori ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('budgets')
            .delete()
            .eq('id', id)
            .eq('user_id', session.user.id);
          if (error) Alert.alert('Gagal', error.message);
          else await refresh();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <NeoButton
          title="Setel Anggaran Baru"
          variant="yellow"
          icon={<Plus size={15} color={neoColors.black} strokeWidth={3} />}
          onPress={() => navigation.navigate('ModuleForm', { mode: 'budget' })}
        />

        {budgets.length === 0 ? (
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: neoColors.muted }}>
              Belum ada anggaran bulanan yang disetel.
            </Text>
          </NeoCard>
        ) : (
          budgets.map((b) => {
            const used = getSpentForCategory(b.category_id);
            const pct = calculatePercentage(used, Number(b.amount_limit));
            const isOver = used > Number(b.amount_limit);
            return (
              <NeoCard key={b.id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.title}>{b.category?.name || 'Kategori'}</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() => navigation.navigate('ModuleForm', { mode: 'budget', budget: b })}
                      style={styles.iconBtn}
                    >
                      <Edit3 size={13} color={neoColors.black} strokeWidth={2.5} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDelete(b.id)}
                      style={[styles.iconBtn, { backgroundColor: neoColors.roseBg }]}
                    >
                      <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${Math.min(pct, 100)}%`,
                        backgroundColor: isOver ? '#F43F5E' : neoColors.yellow,
                      },
                    ]}
                  />
                </View>

                <View style={[styles.rowBetween, { marginTop: 8 }]}>
                  <Text style={styles.meta}>
                    Terpakai:{' '}
                    <Text style={{ color: isOver ? neoColors.rose : neoColors.black, fontWeight: '900' }}>
                      {formatRupiah(used, isBalanceHidden)}
                    </Text>
                  </Text>
                  <Text style={styles.meta}>
                    Batas: <Text style={{ color: neoColors.black, fontWeight: '900' }}>{formatRupiah(b.amount_limit, isBalanceHidden)}</Text>
                  </Text>
                </View>
              </NeoCard>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: neoColors.bg },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '900', color: neoColors.black },
  meta: { fontSize: 11, fontWeight: '700', color: neoColors.muted },
  iconBtn: { padding: 6, borderRadius: 8, borderWidth: 1.5, borderColor: neoColors.black, backgroundColor: neoColors.card },
  track: {
    height: 12,
    backgroundColor: neoColors.card,
    borderRadius: 99,
    borderWidth: 2,
    borderColor: neoColors.black,
    padding: 1.5,
    marginTop: 10,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 99, borderWidth: 1, borderColor: neoColors.black },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'center', padding: 14 },
  dialog: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderRightWidth: 6,
    borderColor: neoColors.black,
    overflow: 'hidden',
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: neoColors.amberSoft,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  dialogTitle: { fontSize: 14, fontWeight: '900', textTransform: 'uppercase', color: neoColors.black },
  closeBtn: { padding: 5, borderRadius: 8, borderWidth: 2, borderColor: neoColors.black, backgroundColor: neoColors.card },
});
