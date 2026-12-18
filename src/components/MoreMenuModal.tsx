import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
} from 'react-native';
import {
  PieChart,
  Tags,
  FolderKanban,
  Building2,
  Briefcase,
  Users,
  BarChart3,
  Settings,
  X,
  LogOut,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { neoColors } from '../theme/neo';

interface MoreMenuModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectRoute: (route: string) => void;
}

const menuItems = [
  { route: 'Budgets', label: 'Anggaran Bulanan', icon: PieChart, bg: neoColors.yellowSoft },
  { route: 'Categories', label: 'Kategori Keuangan', icon: Tags, bg: neoColors.skyBg },
  { route: 'MasterItems', label: 'Master Barang', icon: FolderKanban, bg: neoColors.amberBg },
  { route: 'Assets', label: 'Aset & Kekayaan', icon: Building2, bg: '#DDD6FE' },
  { route: 'Business', label: 'Keuangan Usaha', icon: Briefcase, bg: neoColors.indigoBg },
  { route: 'SharedWallet', label: 'Dompet Bersama', icon: Users, bg: neoColors.emeraldBg },
  { route: 'Reports', label: 'Laporan & Analisis', icon: BarChart3, bg: neoColors.roseBg },
  { route: 'Settings', label: 'Pengaturan', icon: Settings, bg: '#E2E8F0' },
] as const;

export const MoreMenuModal: React.FC<MoreMenuModalProps> = ({
  visible,
  onClose,
  onSelectRoute,
}) => {
  const { session, logout } = useAppData();
  const userName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.user_metadata?.name ||
    session?.user?.email?.split('@')[0] ||
    'Pengguna';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          {/* Modal Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>MENU LAINNYA</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={15} color={neoColors.black} strokeWidth={3} />
            </TouchableOpacity>
          </View>

          {/* Centered 2-Column Menu Grid */}
          <View style={styles.grid}>
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <TouchableOpacity
                  key={item.route}
                  activeOpacity={0.78}
                  onPress={() => {
                    onClose();
                    onSelectRoute(item.route);
                  }}
                  style={styles.tile}
                >
                  <View style={[styles.tileIconBox, { backgroundColor: item.bg }]}>
                    <Icon size={20} color={neoColors.black} strokeWidth={2.5} />
                  </View>
                  <Text style={styles.tileLabel} numberOfLines={2}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Footer: User Info & Logout */}
          <View style={styles.footer}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.userName} numberOfLines={1}>
                {userName}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {session?.user?.email || '-'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                onClose();
                logout();
              }}
              style={styles.logoutBtn}
            >
              <LogOut size={13} color="#881337" strokeWidth={2.5} />
              <Text style={styles.logoutText}>Keluar</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '92%',
    maxWidth: 370,
    backgroundColor: neoColors.card,
    borderRadius: 18,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderRightWidth: 6,
    borderColor: neoColors.black,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    backgroundColor: neoColors.amberSoft,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: neoColors.black,
    letterSpacing: 0.5,
  },
  closeBtn: {
    padding: 5,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: 14,
    gap: 10,
  },
  tile: {
    width: '48%',
    backgroundColor: neoColors.bg,
    borderRadius: 12,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderColor: neoColors.black,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  tileIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: neoColors.black,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: neoColors.amberSoft,
    borderTopWidth: 2,
    borderTopColor: neoColors.black,
  },
  userName: {
    fontSize: 12,
    fontWeight: '900',
    color: neoColors.black,
  },
  userEmail: {
    fontSize: 10,
    fontWeight: '600',
    color: neoColors.muted,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.roseBg,
  },
  logoutText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#881337',
  },
});
