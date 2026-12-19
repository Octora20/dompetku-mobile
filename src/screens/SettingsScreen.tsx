import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Moon, Sun } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { appFonts, radius } from '../theme/glass';
import { NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

export const SettingsScreen: React.FC = () => {
  const { session, logout } = useAppData();
  const { mode, setThemeMode, theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const userName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.user_metadata?.name ||
    session?.user?.email?.split('@')[0] ||
    'Pengguna DompetKu';

  return (
    <ScreenHeaderShell
      blurKey="Settings"
      title="Pengaturan Akun"
      subtitle="Tema tampilan, profil & sesi akun"
    >
      {(contentTopPadding) => (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: contentTopPadding, paddingBottom: 32, gap: 14 }}
        >
      {/* Tampilan / Tema Aplikasi (Hanya di Pengaturan) */}
      <NeoCard style={{ gap: 12 }}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Tampilan Aplikasi</Text>
          <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
            Pilih mode tema glassmorphism sesuai kenyamanan Anda
          </Text>
        </View>

        <View style={styles.themeRow}>
          <Pressable
            onPress={() => setThemeMode('dark')}
            style={[
              styles.themeOption,
              {
                backgroundColor: mode === 'dark' ? colors.primarySoft : colors.surfaceSubtle,
                borderColor: mode === 'dark' ? colors.primary : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.themeIconWrap,
                {
                  backgroundColor: mode === 'dark' ? colors.primary : colors.surfaceElevated,
                },
              ]}
            >
              <Moon
                size={18}
                color={mode === 'dark' ? '#FFFFFF' : colors.textSecondary}
                strokeWidth={2.2}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.themeTitle, { color: colors.text }]}>Mode Gelap</Text>
              <Text style={[styles.themeDesc, { color: colors.textMuted }]}>Dark Glass</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setThemeMode('light')}
            style={[
              styles.themeOption,
              {
                backgroundColor: mode === 'light' ? colors.primarySoft : colors.surfaceSubtle,
                borderColor: mode === 'light' ? colors.primary : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.themeIconWrap,
                {
                  backgroundColor: mode === 'light' ? colors.primary : colors.surfaceElevated,
                },
              ]}
            >
              <Sun
                size={18}
                color={mode === 'light' ? '#FFFFFF' : colors.textSecondary}
                strokeWidth={2.2}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.themeTitle, { color: colors.text }]}>Mode Terang</Text>
              <Text style={[styles.themeDesc, { color: colors.textMuted }]}>Light Glass</Text>
            </View>
          </Pressable>
        </View>
      </NeoCard>

      {/* Info Akun */}
      <NeoCard style={{ gap: 12 }}>
        <View
          style={[
            styles.infoBox,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.textMuted }]}>NAMA PENGGUNA</Text>
          <Text style={[styles.val, { color: colors.text }]}>{userName}</Text>
        </View>
        <View
          style={[
            styles.infoBox,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.textMuted }]}>EMAIL TERDAFTAR</Text>
          <Text style={[styles.val, { color: colors.text }]}>{session?.user?.email || '-'}</Text>
        </View>
        <View
          style={[
            styles.infoBox,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.textMuted }]}>
            MATA UANG & ZONA WAKTU
          </Text>
          <Text style={[styles.val, { color: colors.text }]}>
            Rupiah (IDR) • Asia/Jakarta (WIB)
          </Text>
        </View>

        <NeoButton title="Keluar dari Akun (Logout)" variant="danger" onPress={logout} />
      </NeoCard>
    </ScrollView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  sectionTitle: { fontFamily: appFonts.bold, fontSize: 15, fontWeight: '700' },
  sectionSub: { fontFamily: appFonts.regular, fontSize: 12, fontWeight: '400', marginTop: 2 },
  themeRow: { flexDirection: 'row', gap: 10 },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  themeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeTitle: { fontFamily: appFonts.bold, fontSize: 13, fontWeight: '700' },
  themeDesc: { fontFamily: appFonts.regular, fontSize: 11, fontWeight: '400', marginTop: 1 },
  infoBox: {
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  label: {
    fontFamily: appFonts.bold,
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  val: { fontFamily: appFonts.bold, fontSize: 14, fontWeight: '700' },
});
