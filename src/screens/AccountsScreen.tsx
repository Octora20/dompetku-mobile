import React, { useCallback } from 'react';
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
  Building2,
  CreditCard,
  Wallet,
  Plus,
  Edit3,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { Account } from '../types/database';
import { formatRupiah } from '../lib/formatters';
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

export const AccountsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const {
    session,
    filteredAccounts,
    isBalanceHidden,
    refresh,
    refreshing,
  } = useAppData();
  const { theme, getBlurTarget, registerBlurTarget } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const setBlurRef = useCallback(
    (node: React.ComponentRef<typeof View> | null) => registerBlurTarget('Rekening', node),
    [registerBlurTarget]
  );
  const blurTargetRef = getBlurTarget('Rekening');
  const topHeaderHeight = insets.top + 66;

  const totalBalance = filteredAccounts.reduce(
    (s, a) => s + Number(a.current_balance || 0),
    0
  );

  function openCreateAccount() {
    navigation.navigate('AccountForm');
  }

  function openEditAccount(acc: Account) {
    navigation.navigate('AccountForm', { account: acc });
  }

  function handleArchiveAccount(acc: Account) {
    if (!session?.user?.id) return;
    AppAlert.alert(
      'Arsipkan Rekening',
      `Apakah Anda yakin ingin menghapus / mengarsipkan "${acc.name}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('accounts')
              .update({ status: 'archived', updated_at: new Date().toISOString() })
              .eq('id', acc.id)
              .eq('user_id', session.user.id);
            if (error) AppAlert.alert('Gagal', error.message);
            else await refresh();
          },
        },
      ]
    );
  }

  function openReconcile(acc: Account) {
    navigation.navigate('ReconcileAccount', { account: acc });
  }

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <BlurTargetView ref={setBlurRef} style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <GlassBackdrop />
          <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingTop: topHeaderHeight + 18,
          paddingBottom: 112,
          gap: 12,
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
        {filteredAccounts.map((acc) => {
          const isBank = acc.type === 'bank';
          const isEwallet = acc.type === 'ewallet';
          const iconBg = isBank
            ? colors.primarySoft
            : isEwallet
            ? colors.purpleSoft
            : colors.incomeSoft;
          const iconFg = isBank
            ? colors.primary
            : isEwallet
            ? colors.purple
            : colors.income;

          return (
            <NeoCard key={acc.id}>
              <View style={styles.accHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  <View style={[styles.accIconBox, { backgroundColor: iconBg }]}>
                    {isBank ? (
                      <Building2 size={18} color={iconFg} strokeWidth={2.2} />
                    ) : isEwallet ? (
                      <CreditCard size={18} color={iconFg} strokeWidth={2.2} />
                    ) : (
                      <Wallet size={18} color={iconFg} strokeWidth={2.2} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.accName, { color: colors.text }]}>{acc.name}</Text>
                    <Text style={[styles.accBank, { color: colors.textMuted }]}>
                      {acc.bank_name}
                      {acc.account_number ? ` • ${acc.account_number}` : ''}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => openEditAccount(acc)}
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
                    onPress={() => handleArchiveAccount(acc)}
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

              <View style={[styles.balanceSection, { borderTopColor: colors.divider }]}>
                <Text style={[styles.balanceLabel, { color: colors.textMuted }]}>
                  SALDO TERCATAT
                </Text>
                <Text style={[styles.balanceVal, { color: colors.text }]}>
                  {formatRupiah(acc.current_balance, isBalanceHidden)}
                </Text>
              </View>

              <View style={[styles.accFooter, { borderTopColor: colors.divider }]}>
                <TouchableOpacity
                  onPress={() => openReconcile(acc)}
                  style={[
                    styles.reconcileBtn,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <SlidersHorizontal size={12} color={colors.text} strokeWidth={2.2} />
                  <Text style={[styles.reconcileBtnText, { color: colors.text }]}>
                    Rekonsiliasi Saldo
                  </Text>
                </TouchableOpacity>
                <NeoBadge
                  label="Aktif"
                  bg={colors.incomeSoft}
                  color={colors.incomeText}
                  icon={<CheckCircle2 size={11} color={colors.incomeText} strokeWidth={2.5} />}
                />
              </View>
            </NeoCard>
          );
        })}
          </ScrollView>
        </View>
      </BlurTargetView>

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
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
                  Rekening & Dompet
                </Text>
                <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  Total Saldo Aktif:{' '}
                  <Text style={{ fontWeight: '800', color: colors.incomeText }}>
                    {formatRupiah(totalBalance, isBalanceHidden)}
                  </Text>
                </Text>
              </View>
              <NeoButton
                title="Tambah"
                variant="primary"
                compact
                icon={<Plus size={14} color="#FFF" strokeWidth={2.6} />}
                onPress={openCreateAccount}
              />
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  headerBubbleWrap: {
    flex: 1,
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
  accHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accName: { fontFamily: appFonts.bold, fontSize: 15, fontWeight: '700' },
  accBank: { fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', marginTop: 2 },
  iconBtn: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  balanceSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  balanceLabel: {
    fontFamily: appFonts.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  balanceVal: {
    fontFamily: appFonts.black,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 3,
    letterSpacing: -0.4,
  },
  accFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reconcileBtn: {
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reconcileBtnText: { fontFamily: appFonts.semibold, fontSize: 12, fontWeight: '600' },
});
