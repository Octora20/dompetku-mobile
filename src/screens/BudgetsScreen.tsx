import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { AppAlert } from '../context/DialogContext';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Edit3, Trash2 } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import {
  calculatePercentage,
  formatRupiah,
  getCurrentMonthKey,
} from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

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
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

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
    AppAlert.alert('Hapus Anggaran', 'Hapus batas anggaran kategori ini?', [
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
          if (error) AppAlert.alert('Gagal', error.message);
          else await refresh();
        },
      },
    ]);
  }

  return (
    <ScreenHeaderShell
      blurKey="Budgets"
      title="Anggaran Bulanan"
      subtitle="Atur batas pengeluaran per kategori"
    >
      {(contentTopPadding) => (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: contentTopPadding, paddingBottom: 32, gap: 12 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
          }
        >
        <NeoButton
          title="Setel Anggaran Baru"
          variant="primary"
          icon={<Plus size={15} color="#FFF" strokeWidth={2.6} />}
          onPress={() => navigation.navigate('ModuleForm', { mode: 'budget' })}
          style={{ borderRadius: radius.pill }}
        />

        {budgets.length === 0 ? (
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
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
                  <Text style={[styles.title, { color: colors.text }]}>
                    {b.category?.name || 'Kategori'}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate('ModuleForm', { mode: 'budget', budget: b })
                      }
                      style={[
                        styles.iconBtn,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Edit3 size={13} color={colors.text} strokeWidth={2.2} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDelete(b.id)}
                      style={[
                        styles.iconBtn,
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

                <View
                  style={[
                    styles.track,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderWidth: 0,
                      height: 6,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${Math.min(pct, 100)}%`,
                        backgroundColor: isOver ? colors.danger : colors.primary,
                      },
                    ]}
                  />
                </View>

                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>
                    Terpakai:{' '}
                    <Text
                      style={{
                        fontFamily: appFonts.bold,
                        color: isOver ? colors.dangerText : colors.text,
                        fontWeight: '700',
                      }}
                    >
                      {formatRupiah(used, isBalanceHidden)}
                    </Text>
                  </Text>
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>
                    Batas:{' '}
                    <Text style={{ fontFamily: appFonts.bold, color: colors.text, fontWeight: '700' }}>
                      {formatRupiah(b.amount_limit, isBalanceHidden)}
                    </Text>
                  </Text>
                </View>
              </NeoCard>
            );
          })
        )}
      </ScrollView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: appFonts.bold, fontSize: 15, fontWeight: '700' },
  meta: { fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500' },
  iconBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
  },
  track: {
    height: 8,
    borderRadius: 99,
    borderWidth: 1,
    marginTop: 12,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 99 },
});
