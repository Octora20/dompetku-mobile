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
  SlidersHorizontal,
  Wifi,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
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
  const { t } = useLanguage();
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

  function openAccountDetail(acc: Account) {
    navigation.navigate('AccountDetail', { account: acc });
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

          const labelLower = `${acc.name || ''} ${acc.bank_name || ''}`.toLowerCase();
          const isBca = labelLower.includes('bca');

          let cardBase = isBank ? '#0F172A' : isEwallet ? '#2E1065' : '#064E3B';
          let glowOne = isBank
            ? 'rgba(59, 130, 246, 0.35)'
            : isEwallet
            ? 'rgba(167, 139, 250, 0.38)'
            : 'rgba(16, 185, 129, 0.38)';
          let glowTwo = isBank
            ? 'rgba(99, 102, 241, 0.25)'
            : isEwallet
            ? 'rgba(236, 72, 153, 0.22)'
            : 'rgba(52, 211, 153, 0.24)';
          let typeLabel = isBank ? 'BANK' : isEwallet ? 'E-WALLET' : t('cashLabel');

          if (isBca) {
            cardBase = '#003B8E';
            glowOne = 'rgba(56, 189, 248, 0.45)';
            glowTwo = 'rgba(0, 102, 204, 0.6)';
          } else if (labelLower.includes('mandiri')) {
            cardBase = '#0A2540';
            glowOne = 'rgba(250, 204, 21, 0.34)';
            glowTwo = 'rgba(56, 189, 248, 0.22)';
          } else if (labelLower.includes('bni')) {
            cardBase = '#0B4F4A';
            glowOne = 'rgba(249, 115, 22, 0.36)';
            glowTwo = 'rgba(20, 184, 166, 0.28)';
          } else if (labelLower.includes('bri')) {
            cardBase = '#00387A';
            glowOne = 'rgba(245, 158, 11, 0.3)';
            glowTwo = 'rgba(59, 130, 246, 0.32)';
          } else if (labelLower.includes('bsi')) {
            cardBase = '#006B5E';
            glowOne = 'rgba(250, 204, 21, 0.28)';
            glowTwo = 'rgba(45, 212, 191, 0.26)';
          } else if (labelLower.includes('jago')) {
            cardBase = '#1F1B2E';
            glowOne = 'rgba(250, 204, 21, 0.36)';
            glowTwo = 'rgba(168, 85, 247, 0.26)';
          } else if (labelLower.includes('seabank') || labelLower.includes('sea bank')) {
            cardBase = '#9A3412';
            glowOne = 'rgba(251, 146, 60, 0.4)';
            glowTwo = 'rgba(253, 186, 116, 0.22)';
          } else if (labelLower.includes('gopay')) {
            cardBase = '#005B7F';
            glowOne = 'rgba(34, 211, 238, 0.4)';
            glowTwo = 'rgba(16, 185, 129, 0.24)';
          } else if (labelLower.includes('ovo')) {
            cardBase = '#3B0764';
            glowOne = 'rgba(192, 132, 252, 0.42)';
            glowTwo = 'rgba(147, 51, 234, 0.3)';
          } else if (labelLower.includes('dana')) {
            cardBase = '#0369A1';
            glowOne = 'rgba(56, 189, 248, 0.45)';
            glowTwo = 'rgba(14, 165, 233, 0.32)';
          } else if (labelLower.includes('shopeepay') || labelLower.includes('spay')) {
            cardBase = '#991B1B';
            glowOne = 'rgba(251, 113, 133, 0.4)';
            glowTwo = 'rgba(249, 115, 22, 0.28)';
          }

          const rawNum = (acc.account_number || '').replace(/\s+/g, '');
          const maskedNum = rawNum
            ? rawNum.length > 4
              ? `••••  ••••  ••••  ${rawNum.slice(-4)}`
              : `••••  ${rawNum}`
            : '••••  ••••  ••••  ••••';

          return (
            <TouchableOpacity
              key={acc.id}
              activeOpacity={0.92}
              onPress={() => openAccountDetail(acc)}
              style={[styles.bankCard, { backgroundColor: cardBase }]}
            >
              {/* Decorative fintech glow circles / BCA Blue Debit diagonal wave */}
              {isBca ? (
                <>
                  <View style={styles.bcaWavePrimary} />
                  <View style={styles.bcaWaveSecondary} />
                  <View style={styles.bcaWaveHighlight} />
                </>
              ) : (
                <>
                  <View style={[styles.cardGlowTop, { backgroundColor: glowOne }]} />
                  <View style={[styles.cardGlowBottom, { backgroundColor: glowTwo }]} />
                </>
              )}

              {/* Top Row: Brand & Type + Actions */}
              <View style={styles.cardTopRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <View style={styles.cardIconGlass}>
                    {isBank ? (
                      <Building2 size={16} color="#FFFFFF" strokeWidth={2.2} />
                    ) : isEwallet ? (
                      <CreditCard size={16} color="#FFFFFF" strokeWidth={2.2} />
                    ) : (
                      <Wallet size={16} color="#FFFFFF" strokeWidth={2.2} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardName} numberOfLines={1}>
                      {acc.name}
                    </Text>
                    <Text style={styles.cardBankName} numberOfLines={1}>
                      {acc.bank_name || typeLabel}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardTypePill}>
                  <Text style={styles.cardTypeText}>{typeLabel}</Text>
                </View>
              </View>

              {/* Chip & Contactless Row */}
              <View style={styles.cardChipRow}>
                <View style={styles.emvChip}>
                  <View style={styles.emvLineH} />
                  <View style={styles.emvLineV} />
                </View>
                <Wifi
                  size={18}
                  color="rgba(255,255,255,0.65)"
                  strokeWidth={2}
                  style={{ transform: [{ rotate: '90deg' }] }}
                />
              </View>

              {/* Balance */}
              <View style={styles.cardBalanceWrap}>
                <Text style={styles.cardBalanceLabel}>{t('recordedBalance')}</Text>
                <Text style={styles.cardBalanceVal} numberOfLines={1}>
                  {formatRupiah(acc.current_balance, isBalanceHidden)}
                </Text>
              </View>

              {/* Bottom Row: Masked Number & Reconcile */}
              <View style={styles.cardBottomRow}>
                <Text style={styles.cardNumberText} numberOfLines={1}>
                  {maskedNum}
                </Text>
                <TouchableOpacity
                  onPress={() => openReconcile(acc)}
                  style={styles.cardReconcileBtn}
                >
                  <SlidersHorizontal size={11} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.cardReconcileText}>{t('reconcile')}</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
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
                  {t('accountsTitle')}
                </Text>
                <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  {t('totalActiveBalance')}:{' '}
                  <Text style={{ fontWeight: '800', color: colors.incomeText }}>
                    {formatRupiah(totalBalance, isBalanceHidden)}
                  </Text>
                </Text>
              </View>
              <NeoButton
                title={t('add')}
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
  bankCard: {
    borderRadius: 22,
    padding: 20,
    minHeight: 205,
    overflow: 'hidden',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 6,
  },
  cardGlowTop: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    top: -80,
    right: -60,
  },
  cardGlowBottom: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    bottom: -70,
    left: -40,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardIconGlass: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardName: {
    fontFamily: appFonts.bold,
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardBankName: {
    fontFamily: appFonts.medium,
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.72)',
    marginTop: 1,
  },
  cardActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDeleteBtn: {
    backgroundColor: 'rgba(239,68,68,0.28)',
    borderColor: 'rgba(254,202,202,0.3)',
  },
  cardChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
  },
  emvChip: {
    width: 36,
    height: 26,
    borderRadius: 6,
    backgroundColor: 'rgba(253,224,71,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  emvLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(120,53,15,0.35)',
  },
  emvLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(120,53,15,0.35)',
  },
  cardTypePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  cardTypeText: {
    fontFamily: appFonts.bold,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: '#FFFFFF',
  },
  cardBalanceWrap: {
    marginTop: 16,
  },
  cardBalanceLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.9,
    color: 'rgba(255,255,255,0.68)',
  },
  cardBalanceVal: {
    fontFamily: appFonts.black,
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2,
    letterSpacing: -0.5,
  },
  cardBottomRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardNumberText: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: 'rgba(255,255,255,0.82)',
    flex: 1,
  },
  cardReconcileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  cardReconcileText: {
    fontFamily: appFonts.semibold,
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bcaWavePrimary: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(0, 114, 206, 0.55)',
    top: -120,
    right: -110,
  },
  bcaWaveSecondary: {
    position: 'absolute',
    width: 260,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(56, 189, 248, 0.28)',
    bottom: -75,
    right: -55,
    transform: [{ rotate: '-20deg' }],
  },
  bcaWaveHighlight: {
    position: 'absolute',
    left: -60,
    right: -60,
    top: 72,
    height: 54,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    transform: [{ rotate: '-14deg' }],
  },
});
