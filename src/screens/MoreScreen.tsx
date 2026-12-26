import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  PieChart,
  Tags,
  FolderKanban,
  Building2,
  Briefcase,
  Users,
  BarChart3,
  Settings,
  LogOut,
  ChevronRight,
  Target,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { appFonts, radius } from '../theme/glass';
import { BlurTargetView, GlassBackdrop, GlassBlurView, NeoCard, ProgressiveEdgeBlur } from '../components/ui/NeoUI';

export const MoreScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { session, logout } = useAppData();
  const { theme, getBlurTarget, registerBlurTarget } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const setBlurRef = useCallback(
    (node: React.ComponentRef<typeof View> | null) => registerBlurTarget('Lainnya', node),
    [registerBlurTarget]
  );
  const blurTargetRef = getBlurTarget('Lainnya');
  const topHeaderHeight = insets.top + 66;

  const menuGroups = [
    {
      title: 'PERENCANAAN & ANGGARAN',
      items: [
        { route: 'Planning', label: 'Perencanaan', desc: 'Tagihan, utang & target', icon: Target },
        { route: 'Budgets', label: 'Anggaran Bulanan', desc: 'Atur batas belanja', icon: PieChart },
        { route: 'Categories', label: 'Kategori Keuangan', desc: 'Pemasukan & pengeluaran', icon: Tags },
        { route: 'MasterItems', label: 'Master Barang', desc: 'Daftar barang rencana', icon: FolderKanban },
      ],
    },
    {
      title: 'ASET & LAPORAN',
      items: [
        { route: 'Assets', label: 'Aset & Kekayaan', desc: 'Portofolio & nilai aset', icon: Building2 },
        { route: 'Business', label: 'Keuangan Usaha', desc: 'Arus kas & P&L bisnis', icon: Briefcase },
        { route: 'SharedWallet', label: 'Dompet Bersama', desc: 'Kolaborasi & patungan', icon: Users },
        { route: 'Reports', label: 'Laporan & Analisis', desc: 'Grafik & ringkasan', icon: BarChart3 },
      ],
    },
    {
      title: 'LAINNYA',
      items: [
        { route: 'Settings', label: 'Pengaturan', desc: 'Profil & workspace', icon: Settings },
      ],
    },
  ] as const;

  const userName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.user_metadata?.name ||
    session?.user?.email?.split('@')[0] ||
    'Pengguna';

  const initials =
    userName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p: string) => p[0].toUpperCase())
      .join('') || 'D';

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <BlurTargetView ref={setBlurRef} style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <GlassBackdrop />
          <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topHeaderHeight + 18 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card at Top */}
        <NeoCard style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                {userName}
              </Text>
              <Text style={[styles.userEmail, { color: colors.textSecondary }]} numberOfLines={1}>
                {session?.user?.email || '-'}
              </Text>
            </View>
          </View>
        </NeoCard>

        {/* Grouped Clean Monochrome Menu List */}
        {menuGroups.map((group) => (
          <View key={group.title} style={styles.groupWrap}>
            <Text style={[styles.groupTitle, { color: colors.textMuted }]}>
              {group.title}
            </Text>
            <NeoCard style={styles.groupCard}>
              {group.items.map((item, idx) => {
                const Icon = item.icon;
                const isLast = idx === group.items.length - 1;
                return (
                  <Pressable
                    key={item.route}
                    onPress={() => navigation.navigate(item.route)}
                    style={({ pressed }) => [
                      styles.listRow,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.divider,
                      },
                      pressed && { opacity: 0.65 },
                    ]}
                  >
                    <View style={[styles.listIconCircle, { backgroundColor: colors.surfaceSubtle }]}>
                      <Icon size={18} color={colors.textSecondary} strokeWidth={2.1} />
                    </View>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={[styles.listLabel, { color: colors.text }]} numberOfLines={1}>
                        {item.label}
                      </Text>
                      <Text style={[styles.listDesc, { color: colors.textMuted }]} numberOfLines={1}>
                        {item.desc}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={colors.textMuted} strokeWidth={2} />
                  </Pressable>
                );
              })}
            </NeoCard>
          </View>
        ))}

        {/* Logout */}
        <Pressable
          onPress={logout}
          style={({ pressed }) => [
            styles.logoutBtn,
            {
              backgroundColor: colors.dangerSoft,
              borderColor: colors.danger,
            },
            pressed && { opacity: 0.8 },
          ]}
        >
          <LogOut size={15} color={colors.dangerText} strokeWidth={2.3} />
          <Text style={[styles.logoutText, { color: colors.dangerText }]}>
            Keluar dari Akun
          </Text>
        </Pressable>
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
        <View style={styles.topHeader}>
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
              <Text style={[styles.pageTitle, { color: colors.text }]} numberOfLines={1}>
                Menu Lainnya
              </Text>
              <Text style={[styles.pageSub, { color: colors.textSecondary }]} numberOfLines={1}>
                Akses seluruh modul & pengaturan DompetKu
              </Text>
            </GlassBlurView>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  topHeader: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  headerBubbleWrap: {
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerBubble: {
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  pageTitle: {
    fontFamily: appFonts.extrabold,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pageSub: {
    fontFamily: appFonts.medium,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 112,
    gap: 16,
  },
  profileCard: {
    padding: 14,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: appFonts.extrabold,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  userName: {
    fontFamily: appFonts.bold,
    fontSize: 15,
    fontWeight: '700',
  },
  userEmail: {
    fontFamily: appFonts.regular,
    fontSize: 12,
    fontWeight: '400',
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  logoutText: {
    fontFamily: appFonts.bold,
    fontSize: 13,
    fontWeight: '700',
  },
  groupWrap: {
    gap: 6,
  },
  groupTitle: {
    fontFamily: appFonts.bold,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    paddingHorizontal: 6,
  },
  groupCard: {
    padding: 0,
    paddingHorizontal: 14,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  listIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 14,
    fontWeight: '600',
  },
  listDesc: {
    fontFamily: appFonts.regular,
    fontSize: 11.5,
    fontWeight: '400',
    marginTop: 1,
  },
});
