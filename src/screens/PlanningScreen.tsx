import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { AppAlert } from '../context/DialogContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  Plus,
  Minus,
  History,
  Trash2,
  Coins,
  Check,
  Calendar,
  ChevronLeft,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { Obligation, SavingsGoal } from '../types/database';
import {
  calculatePercentage,
  formatDate,
  formatRupiah,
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
  const { theme, getBlurTarget, registerBlurTarget } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const setBlurRef = useCallback(
    (node: React.ComponentRef<typeof View> | null) => registerBlurTarget('Rencana', node),
    [registerBlurTarget]
  );
  const blurTargetRef = getBlurTarget('Rencana');
  const topHeaderHeight = insets.top + 118;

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
    AppAlert.alert('Hapus Tagihan', `Hapus "${obl.name}"?`, [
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
          if (error) AppAlert.alert('Gagal', error.message);
          else await refresh();
        },
      },
    ]);
  }

  function deleteGoal(goal: SavingsGoal) {
    if (!session?.user?.id) return;
    AppAlert.alert('Hapus Target', `Hapus target tabungan "${goal.name}"?`, [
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
          if (error) AppAlert.alert('Gagal', error.message);
          else await refresh();
        },
      },
    ]);
  }

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <BlurTargetView ref={setBlurRef} style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <GlassBackdrop />
          <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: topHeaderHeight + 26,
          paddingBottom: 112,
          gap: 14,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            progressViewOffset={topHeaderHeight}
          />
        }
      >
        {tab === 'obligations' ? (
          <>
            <NeoCard style={{ padding: 16, gap: 14 }}>
              <View>
                <Text style={[styles.miniKicker, { color: colors.textMuted }]}>TOTAL SISA UTANG</Text>
                <Text
                  style={{ fontFamily: appFonts.black, fontSize: 26, fontWeight: '900', color: colors.dangerText, marginTop: 2, letterSpacing: -0.5 }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {formatRupiah(totalDebt, isBalanceHidden)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.miniKicker, { color: colors.textMuted }]}>CICILAN / BULAN</Text>
                  <Text
                    style={[styles.miniVal, { color: colors.primary }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatRupiah(totalMonthly, isBalanceHidden)}
                  </Text>
                </View>
                <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.divider }} />
                <View style={{ flex: 1, paddingLeft: 4 }}>
                  <Text style={[styles.miniKicker, { color: colors.textMuted }]}>TOTAL PIUTANG</Text>
                  <Text
                    style={[styles.miniVal, { color: colors.incomeText }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatRupiah(totalReceivable, isBalanceHidden)}
                  </Text>
                </View>
              </View>
            </NeoCard>

            {obligations.length === 0 ? (
              <NeoCard style={{ padding: 28, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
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
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text style={[styles.cardTitle, { color: colors.text, textTransform: 'uppercase', letterSpacing: 0.2 }]} numberOfLines={1}>
                          {obl.name}
                        </Text>
                        <Text style={[styles.cardSub, { color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.3 }]} numberOfLines={1}>
                          {[
                            isPaid
                              ? 'LUNAS'
                              : obl.type === 'installment'
                              ? 'CICILAN'
                              : obl.type === 'debt'
                              ? 'UTANG'
                              : obl.type === 'receivable'
                              ? 'PIUTANG'
                              : 'TAGIHAN',
                            obl.related_entity,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => deleteObligation(obl)}
                        style={{ padding: 6 }}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <Trash2 size={15} color={colors.textMuted} strokeWidth={2} />
                      </TouchableOpacity>
                    </View>

                    <View style={{ marginTop: 12 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Text style={{ fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', color: colors.textSecondary }}>
                          Terbayar:{' '}
                          <Text style={{ fontFamily: appFonts.bold, color: colors.text, fontWeight: '700' }}>
                            {formatRupiah(paid, isBalanceHidden)}
                          </Text>
                        </Text>
                        <Text style={{ fontFamily: appFonts.bold, fontSize: 11, fontWeight: '700', color: colors.text }}>
                          {pct}%
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.progressTrack,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderWidth: 0,
                            height: 6,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${pct}%`,
                              backgroundColor: isPaid ? colors.income : colors.primary,
                            },
                          ]}
                        />
                      </View>
                    </View>

                    <View style={[styles.oblFooter, { borderTopColor: colors.divider }]}>
                      <View>
                        <Text style={[styles.miniKicker, { color: colors.textMuted }]}>
                          SISA TAGIHAN
                        </Text>
                        <Text
                          style={{
                            fontFamily: appFonts.extrabold,
                            fontSize: 16,
                            fontWeight: '800',
                            color: colors.text,
                            marginTop: 2,
                            letterSpacing: -0.2,
                          }}
                        >
                          {formatRupiah(rem, isBalanceHidden)}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <TouchableOpacity
                          onPress={() =>
                            navigation.navigate('PlanningAction', {
                              mode: 'history',
                              obligation: obl,
                            })
                          }
                          style={[
                            styles.miniActionBtn,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <History size={13} color={colors.text} strokeWidth={2.2} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() =>
                            navigation.navigate('PlanningAction', {
                              mode: 'addDebt',
                              obligation: obl,
                            })
                          }
                          style={[
                            styles.miniActionBtn,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Plus size={13} color={colors.text} strokeWidth={2.5} />
                        </TouchableOpacity>
                        {!isPaid ? (
                          <NeoButton
                            title={obl.installment_amount > 0 ? 'Cicil' : 'Bayar'}
                            variant="primary"
                            compact
                            icon={<Coins size={12} color="#FFF" strokeWidth={2.4} />}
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
                            bg={colors.incomeSoft}
                            color={colors.incomeText}
                            icon={<Check size={11} color={colors.incomeText} strokeWidth={2.5} />}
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
                <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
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
                        <Text style={[styles.cardTitle, { color: colors.text }]}>{g.name}</Text>
                        {g.target_date ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                            <Calendar size={11} color={colors.textMuted} strokeWidth={2.2} />
                            <Text style={[styles.cardSub, { color: colors.textMuted }]}>
                              Target: {formatDate(g.target_date)}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <NeoBadge
                          label={isDone ? 'Tercapai' : `${pct}%`}
                          bg={isDone ? colors.incomeSoft : colors.primarySoft}
                          color={isDone ? colors.incomeText : colors.primary}
                        />
                        <TouchableOpacity
                          onPress={() => deleteGoal(g)}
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
                        styles.progressTrack,
                        {
                          marginTop: 12,
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.min(pct, 100)}%`,
                            backgroundColor: isDone ? colors.income : colors.primary,
                          },
                        ]}
                      />
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                      <Text style={{ fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', color: colors.textSecondary }}>
                        Terkumpul:{' '}
                        <Text style={{ fontFamily: appFonts.bold, color: colors.text, fontWeight: '700' }}>
                          {formatRupiah(curr, isBalanceHidden)}
                        </Text>
                      </Text>
                      <Text style={{ fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', color: colors.textSecondary }}>
                        Target:{' '}
                        <Text style={{ fontFamily: appFonts.bold, color: colors.text, fontWeight: '700' }}>
                          {formatRupiah(target, isBalanceHidden)}
                        </Text>
                      </Text>
                    </View>

                    <View style={[styles.goalActions, { borderTopColor: colors.divider }]}>
                      {curr > 0 ? (
                        <NeoButton
                          title="Tarik"
                          variant="danger"
                          compact
                          icon={<Minus size={12} color={colors.dangerText} strokeWidth={2.6} />}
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
                        variant="primary"
                        compact
                        icon={<Plus size={12} color="#FFF" strokeWidth={2.6} />}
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
        </View>
      </BlurTargetView>

      {/* Floating Header + Segmented Switcher with Gradient Fade */}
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
                  Perencanaan Keuangan
                </Text>
                <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  Kelola tagihan, utang & target tabungan
                </Text>
              </View>
              <NeoButton
                title={tab === 'obligations' ? 'Tagihan' : 'Target'}
                variant="primary"
                compact
                icon={<Plus size={14} color="#FFF" strokeWidth={2.6} />}
                onPress={() =>
                  navigation.navigate('PlanningAction', {
                    mode: tab === 'obligations' ? 'addObligation' : 'addGoal',
                  })
                }
              />
            </GlassBlurView>
          </View>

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
              style={[
                styles.segmentRow,
                {
                  borderColor: 'transparent',
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => setTab('obligations')}
                style={[
                  styles.segBtn,
                  {
                    borderRadius: radius.pill,
                    borderWidth: 1,
                    backgroundColor: tab === 'obligations' ? colors.primarySoft : colors.surface,
                    borderColor: tab === 'obligations' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: tab === 'obligations' ? colors.primary : colors.textSecondary },
                  ]}
                >
                  Tagihan & Utang
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setTab('goals')}
                style={[
                  styles.segBtn,
                  {
                    borderRadius: radius.pill,
                    borderWidth: 1,
                    backgroundColor: tab === 'goals' ? colors.primarySoft : colors.surface,
                    borderColor: tab === 'goals' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: tab === 'goals' ? colors.primary : colors.textSecondary },
                  ]}
                >
                  Target Tabungan
                </Text>
              </TouchableOpacity>
            </GlassBlurView>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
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
  segmentRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: radius.sm, alignItems: 'center' },
  segText: { fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700' },
  miniKicker: { fontFamily: appFonts.bold, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  miniVal: { fontFamily: appFonts.extrabold, fontSize: 13, fontWeight: '800', marginTop: 3 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardTitle: { fontFamily: appFonts.bold, fontSize: 15, fontWeight: '700' },
  cardSub: { fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', marginTop: 2 },
  iconBtn: {
    padding: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  progressTrack: {
    height: 8,
    borderRadius: 99,
    borderWidth: 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
  },
  oblFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniActionBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
  },
  goalActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
});
