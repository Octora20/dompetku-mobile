import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useAppData } from '../context/AppDataContext';
import { neoColors } from '../theme/neo';
import { NeoButton, NeoCard } from '../components/ui/NeoUI';

export const SettingsScreen: React.FC = () => {
  const { session, logout } = useAppData();
  const userName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.user_metadata?.name ||
    session?.user?.email?.split('@')[0] ||
    'Pengguna DompetKu';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, gap: 12 }}>
      <NeoCard style={{ gap: 12 }}>
        <View style={styles.infoBox}>
          <Text style={styles.label}>NAMA PENGGUNA</Text>
          <Text style={styles.val}>{userName}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.label}>EMAIL TERDAFTAR</Text>
          <Text style={styles.val}>{session?.user?.email || '-'}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.label}>MATA UANG & ZONA WAKTU</Text>
          <Text style={styles.val}>Rupiah (IDR) • Asia/Jakarta (WIB)</Text>
        </View>

        <NeoButton title="Keluar dari Akun (Logout)" variant="danger" onPress={logout} />
      </NeoCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: neoColors.bg },
  infoBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.amberSoft,
  },
  label: { fontSize: 10, fontWeight: '900', color: neoColors.muted, marginBottom: 3 },
  val: { fontSize: 14, fontWeight: '900', color: neoColors.black },
});
