import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { neoColors } from '../theme/neo';

const menuItems = [
  { route: 'Budgets', label: 'Anggaran Bulanan', desc: 'Atur batas belanja', icon: PieChart, bg: neoColors.yellowSoft },
  { route: 'Categories', label: 'Kategori Keuangan', desc: 'Pemasukan & pengeluaran', icon: Tags, bg: neoColors.skyBg },
  { route: 'MasterItems', label: 'Master Barang', desc: 'Daftar barang rencana', icon: FolderKanban, bg: neoColors.amberBg },
  { route: 'Assets', label: 'Aset & Kekayaan', desc: 'Portofolio & nilai aset', icon: Building2, bg: '#DDD6FE' },
  { route: 'Business', label: 'Keuangan Usaha', desc: 'Arus kas & P&L bisnis', icon: Briefcase, bg: neoColors.indigoBg },
  { route: 'SharedWallet', label: 'Dompet Bersama', desc: 'Kolaborasi & patungan', icon: Users, bg: neoColors.emeraldBg },
  { route: 'Reports', label: 'Laporan & Analisis', desc: 'Grafik & ringkasan', icon: BarChart3, bg: neoColors.roseBg },
  { route: 'Settings', label: 'Pengaturan', desc: 'Profil & workspace', icon: Settings, bg: '#E2E8F0' },
] as const;

export const MoreScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { session, logout } = useAppData();

  const userName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.user_metadata?.name ||
    session?.user?.email?.split('@')[0] ||
    'Pengguna';

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p: string) => p[0].toUpperCase())
    .join('') || 'D';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topHeader}>
        <Text style={styles.pageTitle}>Menu Lainnya</Text>
        <Text style={styles.pageSub}>Akses seluruh modul & pengaturan DompetKu</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.grid}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.route}
                onPress={() => navigation.navigate(item.route)}
                style={styles.tile}
              >
                <View style={styles.tileTop}>
                  <View style={[styles.tileIconBox, { backgroundColor: item.bg }]}>
                    <Icon size={20} color={neoColors.black} strokeWidth={2.5} />
                  </View>
                  <ChevronRight size={16} color={neoColors.muted} strokeWidth={2.5} />
                </View>
                <Text style={styles.tileLabel} numberOfLines={2}>
                  {item.label}
                </Text>
                <Text style={styles.tileDesc} numberOfLines={1}>
                  {item.desc}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName} numberOfLines={1}>
                {userName}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {session?.user?.email || '-'}
              </Text>
            </View>
          </View>

          <Pressable onPress={logout} style={styles.logoutBtn}>
            <LogOut size={15} color="#881337" strokeWidth={2.5} />
            <Text style={styles.logoutText}>Keluar dari Akun</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: neoColors.bg,
  },
  topHeader: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: neoColors.card,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: neoColors.black,
    letterSpacing: -0.3,
  },
  pageSub: {
    fontSize: 12,
    fontWeight: '700',
    color: neoColors.muted,
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  tile: {
    width: '48%',
    backgroundColor: neoColors.card,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 4,
    borderColor: neoColors.black,
    padding: 14,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  tileIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: neoColors.black,
    lineHeight: 17,
  },
  tileDesc: {
    fontSize: 11,
    fontWeight: '600',
    color: neoColors.muted,
    marginTop: 3,
  },
  profileCard: {
    marginTop: 18,
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 4,
    borderColor: neoColors.black,
    padding: 16,
    gap: 14,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: neoColors.yellow,
    borderWidth: 2,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '900',
    color: neoColors.black,
  },
  userName: {
    fontSize: 14,
    fontWeight: '900',
    color: neoColors.black,
  },
  userEmail: {
    fontSize: 12,
    fontWeight: '700',
    color: neoColors.muted,
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: neoColors.roseBg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderColor: neoColors.black,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#881337',
  },
});
