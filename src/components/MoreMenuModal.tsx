import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
} from 'react-native';
import { BlurView } from 'expo-blur';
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
import { useTheme } from '../context/ThemeContext';
import { appFonts, radius } from '../theme/glass';

interface MoreMenuModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectRoute: (route: string) => void;
}

export const MoreMenuModal: React.FC<MoreMenuModalProps> = ({
  visible,
  onClose,
  onSelectRoute,
}) => {
  const { session, logout } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;

  const userName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.user_metadata?.name ||
    session?.user?.email?.split('@')[0] ||
    'Pengguna';

  const menuItems = [
    { route: 'Budgets', label: 'Anggaran Bulanan', icon: PieChart, bg: colors.warningSoft, fg: colors.warning },
    { route: 'Categories', label: 'Kategori Keuangan', icon: Tags, bg: colors.expenseSoft, fg: colors.expense },
    { route: 'MasterItems', label: 'Master Barang', icon: FolderKanban, bg: colors.orangeSoft, fg: colors.orange },
    { route: 'Assets', label: 'Aset & Kekayaan', icon: Building2, bg: colors.purpleSoft, fg: colors.purple },
    { route: 'Business', label: 'Keuangan Usaha', icon: Briefcase, bg: colors.primarySoft, fg: colors.primary },
    { route: 'SharedWallet', label: 'Dompet Bersama', icon: Users, bg: colors.incomeSoft, fg: colors.income },
    { route: 'Reports', label: 'Laporan & Analisis', icon: BarChart3, bg: colors.dangerSoft, fg: colors.danger },
    { route: 'Settings', label: 'Pengaturan', icon: Settings, bg: colors.surfaceElevated, fg: colors.textSecondary },
  ] as const;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.modalBackdrop }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: colors.surfaceStrong,
              borderColor: colors.borderStrong,
              ...theme.cardShadow,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <BlurView
            tint={theme.blurTint}
            intensity={theme.navBlurIntensity}
            blurReductionFactor={2.5}
          >
            {/* Modal Header */}
            <View
              style={[
                styles.header,
                {
                  borderBottomColor: colors.divider,
                  backgroundColor: colors.surfaceSubtle,
                },
              ]}
            >
              <Text style={[styles.headerTitle, { color: colors.text }]}>MENU LAINNYA</Text>
              <TouchableOpacity
                onPress={onClose}
                style={[
                  styles.closeBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <X size={15} color={colors.text} strokeWidth={2.4} />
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
                    style={[
                      styles.tile,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.tileIconBox, { backgroundColor: item.bg }]}>
                      <Icon size={20} color={item.fg} strokeWidth={2.2} />
                    </View>
                    <Text style={[styles.tileLabel, { color: colors.text }]} numberOfLines={2}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Footer: User Info & Logout */}
            <View
              style={[
                styles.footer,
                {
                  borderTopColor: colors.divider,
                  backgroundColor: colors.surfaceSubtle,
                },
              ]}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                  {userName}
                </Text>
                <Text style={[styles.userEmail, { color: colors.textSecondary }]} numberOfLines={1}>
                  {session?.user?.email || '-'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  logout();
                }}
                style={[
                  styles.logoutBtn,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.danger,
                  },
                ]}
              >
                <LogOut size={13} color={colors.dangerText} strokeWidth={2.4} />
                <Text style={[styles.logoutText, { color: colors.dangerText }]}>Keluar</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '92%',
    maxWidth: 380,
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontFamily: appFonts.bold,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  closeBtn: {
    padding: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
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
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tileIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  userName: {
    fontFamily: appFonts.bold,
    fontSize: 13,
    fontWeight: '700',
  },
  userEmail: {
    fontFamily: appFonts.regular,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  logoutText: {
    fontFamily: appFonts.bold,
    fontSize: 11,
    fontWeight: '700',
  },
});
