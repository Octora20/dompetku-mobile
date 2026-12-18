import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  Plus,
  Minus,
  History,
  Trash2,
  Coins,
  Check,
  Calendar,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { supabase } from '../lib/supabase';
import { Obligation, SavingsGoal } from '../types/database';
import {
  calculatePercentage,
  formatDate,
  formatRupiah,
} from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';

export const PlanningScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const {
    session,
    obligations,
    goals,
    isBalanceHidden,
    refresh,
    refreshing,
  } = useAppData();

  const [tab, setTab] = useState<'obligations' | 'goals'>('obligations');

  const activeObligations = obligations.filter(
    (o) => o.status !== 'paid' && Number(o.remaining_amount) > 0
  );
  const totalDebt = activeObligations
    .filter((o) => o.type !== 'receivable')
    .reduce((s, o) => s + Number(o.remaining_amount || 0), 0);
  const totalMonthly = activeObligations
    .filter((o) => o.type !== 'receivable')
    .reduce((s, o) => s + Number(o.installment_amount || 0), 0);
  const totalReceivable = activeObligations
    .filter((o) => o.type === 'receivable')
    .reduce((s, o) => s + Number(o.remaining_amount || 0), 0);

  function deleteObligation(obl: Obligation) {
    if (!session?.user?.id) return;
    Alert.alert('Hapus Tagihan', `Hapus "${obl.name}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('obligations')
            .delete()
            .eq('id', obl.id)
            .eq('user_id', session.user.id);
          if (error) Alert.alert('Gagal', error.message);
          else await refresh();
        },
      },
    ]);
  }

  async function handleDeletePlaceholder() {}

  function deleteGoal(goal: SavingsGoal) {
    if (!session?.user?.id) return;
    Alert.alert('Hapus Target', `Hapus target tabungan "${goal.name}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('savings_goals')
            .delete()
            .eq('id', goal.id)
            .eq('user_id', session.user.id);
          if (error) Alert.alert('Gagal', error.message);
          else await refresh();
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header + Segmented Switcher */}
      <View style={styles.headerBar}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.headerTitle}>Perencanaan Keuangan</Text>
            <Text style={styles.headerSub}>Kelola tagihan, utang & target tabungan</Text>
          </View>
          <NeoButton
            title={tab === 'obligations' ? 'Tagihan' : 'Target'}
            variant="yellow"
            compact
            icon={<Plus size={14} color={neoColors.black} strokeWidth={3} />}
            onPress={() =>
              navigation.navigate('PlanningAction', {
                mode: tab === 'obligations' ? 'addObligation' : 'addGoal',
              })
            }
          />
        </View>

        <View style={styles.segmentRow}>
          <TouchableOpacity
            onPress={() => setTab('obligations')}
            style={[styles.segBtn, tab === 'obligations' && styles.segActive]}
          >
            <Text style={styles.segText}>Tagihan & Utang</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('goals')}
            style={[styles.segBtn, tab === 'goals' && styles.segActive]}
          >
            <Text style={styles.segText}>Target Tabungan</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        {tab === 'obligations' ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <NeoCard style={{ flex: 1, padding: 10 }}>
                <Text style={styles.miniKicker}>SISA UTANG</Text>
                <Text style={[styles.miniVal, { color: neoColors.rose }]} numberOfLines={1} adjustsFontSizeToFit>
                  {formatRupiah(totalDebt, isBalanceHidden)}
                </Text>
              </NeoCard>
              <NeoCard style={{ flex: 1, padding: 10 }}>
                <Text style={styles.miniKicker}>CICILAN/BLN</Text>
                <Text style={[styles.miniVal, { color: neoColors.indigo }]} numberOfLines={1} adjustsFontSizeToFit>
                  {formatRupiah(totalMonthly, isBalanceHidden)}
                </Text>
              </NeoCard>
              <NeoCard style={{ flex: 1, padding: 10 }}>
                <Text style={styles.miniKicker}>PIUTANG</Text>
                <Text style={[styles.miniVal, { color: neoColors.emerald }]} numberOfLines={1} adjustsFontSizeToFit>
                  {formatRupiah(totalReceivable, isBalanceHidden)}
                </Text>
              </NeoCard>
            </View>

            {obligations.length === 0 ? (
              <NeoCard style={{ padding: 28, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: neoColors.muted }}>
                  Belum ada tagihan atau utang tercatat.
                </Text>
              </NeoCard>
            ) : (
              obligations.map((obl) => {
                const total = Number(obl.total_amount) || 0;
                const rem = Number(obl.remaining_amount) || 0;
                const paid = Math.max(0, total - rem);
                const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 100;
                const isPaid = obl.status === 'paid' || rem === 0;

                return (
                  <NeoCard key={obl.id}>
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{obl.name}</Text>
                        {obl.related_entity ? (
                          <Text style={styles.cardSub}>{obl.related_entity}</Text>
                        ) : null}
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <NeoBadge
                          label={
                            isPaid
                              ? 'Lunas'
                              : obl.type === 'installment'
                              ? 'Cicilan'
                              : obl.type === 'debt'
                              ? 'Utang'
                              : obl.type === 'receivable'
                              ? 'Piutang'
                              : 'Tagihan'
                          }
                          bg={isPaid ? neoColors.emeraldBg : neoColors.yellowSoft}
                        />
                        <TouchableOpacity
                          onPress={() => deleteObligation(obl)}
                          style={[styles.iconBtn, { backgroundColor: neoColors.roseBg }]}
                        >
                          <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={{ marginTop: 10 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: neoColors.muted }}>
                          Terbayar: <Text style={{ color: neoColors.black, fontWeight: '900' }}>{formatRupiah(paid, isBalanceHidden)}</Text>
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: '900', color: neoColors.black }}>{pct}%</Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${pct}%`, backgroundColor: isPaid ? '#34D399' : neoColors.yellow },
                          ]}
                        />
                      </View>
                    </View>

                    <View style={styles.oblFooter}>
                      <View>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: neoColors.muted }}>SISA TAGIHAN</Text>
                        <Text style={{ fontSize: 15, fontWeight: '900', color: neoColors.black }}>
                          {formatRupiah(rem, isBalanceHidden)}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TouchableOpacity
                          onPress={() =>
                            navigation.navigate('PlanningAction', {
                              mode: 'history',
                              obligation: obl,
                            })
                          }
                          style={styles.miniActionBtn}
                        >
                          <History size={12} color={neoColors.black} strokeWidth={2.5} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() =>
                            navigation.navigate('PlanningAction', {
                              mode: 'addDebt',
                              obligation: obl,
                            })
                          }
                          style={[styles.miniActionBtn, { backgroundColor: neoColors.amberBg }]}
                        >
                          <Plus size={12} color={neoColors.black} strokeWidth={3} />
                        </TouchableOpacity>
                        {!isPaid ? (
                          <NeoButton
                            title={obl.installment_amount > 0 ? 'Cicil' : 'Bayar'}
                            variant="yellow"
                            compact
                            icon={<Coins size={12} color={neoColors.black} strokeWidth={2.5} />}
                            onPress={() =>
                              navigation.navigate('PlanningAction', {
                                mode: 'payObligation',
                                obligation: obl,
                              })
                            }
                          />
                        ) : (
                          <NeoBadge
                            label="Lunas"
                            bg={neoColors.emeraldBg}
                            icon={<Check size={11} color="#065F46" strokeWidth={3} />}
                          />
                        )}
                      </View>
                    </View>
                  </NeoCard>
                );
              })
            )}
          </>
        ) : (
          <>
            {goals.length === 0 ? (
              <NeoCard style={{ padding: 28, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: neoColors.muted }}>
                  Belum ada target tabungan yang dibuat.
                </Text>
              </NeoCard>
            ) : (
              goals.map((g) => {
                const curr = Number(g.current_amount || 0);
                const target = Number(g.target_amount || 0);
                const pct = calculatePercentage(curr, target);
                const isDone = curr >= target;

                return (
                  <NeoCard key={g.id}>
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{g.name}</Text>
                        {g.target_date ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                            <Calendar size={11} color={neoColors.muted} strokeWidth={2.5} />
                            <Text style={styles.cardSub}>Target: {formatDate(g.target_date)}</Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <NeoBadge
                          label={isDone ? 'Tercapai' : `${pct}%`}
                          bg={isDone ? neoColors.emeraldBg : neoColors.skyBg}
                        />
                        <TouchableOpacity
                          onPress={() => deleteGoal(g)}
                          style={[styles.iconBtn, { backgroundColor: neoColors.roseBg }]}
                        >
                          <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={[styles.progressTrack, { marginTop: 10 }]}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${Math.min(pct, 100)}%`, backgroundColor: isDone ? '#34D399' : neoColors.yellow },
                        ]}
                      />
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: neoColors.muted }}>
                        Terkumpul: <Text style={{ color: neoColors.black, fontWeight: '900' }}>{formatRupiah(curr, isBalanceHidden)}</Text>
                      </Text>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: neoColors.muted }}>
                        Target: <Text style={{ color: neoColors.black, fontWeight: '900' }}>{formatRupiah(target, isBalanceHidden)}</Text>
                      </Text>
                    </View>

                    <View style={styles.goalActions}>
                      {curr > 0 ? (
                        <NeoButton
                          title="Tarik"
                          variant="danger"
                          compact
                          icon={<Minus size={12} color="#881337" strokeWidth={3} />}
                          onPress={() =>
                            navigation.navigate('PlanningAction', {
                              mode: 'goalWithdraw',
                              goal: g,
                            })
                          }
                          style={{ flex: 1 }}
                        />
                      ) : null}
                      <NeoButton
                        title="Nabung"
                        variant="yellow"
                        compact
                        icon={<Plus size={12} color={neoColors.black} strokeWidth={3} />}
                        onPress={() =>
                          navigation.navigate('PlanningAction', {
                            mode: 'goalDeposit',
                            goal: g,
                          })
                        }
                        style={{ flex: 1 }}
                      />
                    </View>
                  </NeoCard>
                );
              })
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: neoColors.bg },
  headerBar: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: neoColors.card,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
    gap: 10,
  },
  headerTitle: { fontSize: 17, fontWeight: '900', color: neoColors.black },
  headerSub: { fontSize: 11, fontWeight: '600', color: neoColors.muted },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: neoColors.bg,
    borderWidth: 2,
    borderColor: neoColors.black,
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 7, alignItems: 'center' },
  segActive: {
    backgroundColor: neoColors.yellow,
    borderWidth: 1.5,
    borderColor: neoColors.black,
  },
  segText: { fontSize: 12, fontWeight: '900', color: neoColors.black },
  miniKicker: { fontSize: 9, fontWeight: '900', color: neoColors.muted },
  miniVal: { fontSize: 13, fontWeight: '900', marginTop: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '900', color: neoColors.black },
  cardSub: { fontSize: 11, fontWeight: '700', color: neoColors.muted },
  iconBtn: {
    padding: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  progressTrack: {
    height: 12,
    backgroundColor: neoColors.card,
    borderRadius: 99,
    borderWidth: 2,
    borderColor: neoColors.black,
    padding: 1.5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
    borderWidth: 1,
    borderColor: neoColors.black,
  },
  oblFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0,0,0,0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniActionBtn: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  goalActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'center', padding: 14 },
  dialog: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderRightWidth: 6,
    borderColor: neoColors.black,
    overflow: 'hidden',
    maxHeight: '88%',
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
  dialogTitle: { fontSize: 13, fontWeight: '900', textTransform: 'uppercase', color: neoColors.black, flex: 1 },
  closeBtn: { padding: 5, borderRadius: 8, borderWidth: 2, borderColor: neoColors.black, backgroundColor: neoColors.card },
  histRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
});
