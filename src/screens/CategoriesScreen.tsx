import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Plus, Trash2 } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { supabase } from '../lib/supabase';
import { neoColors } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const CategoriesScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { session, categories, refresh, refreshing } = useAppData();

  const expenseCats = categories.filter((c) => c.type === 'expense');
  const incomeCats = categories.filter((c) => c.type === 'income');

  function handleDelete(id: string, catName: string) {
    if (!session?.user?.id) return;
    Alert.alert('Hapus Kategori', `Hapus kategori "${catName}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('categories')
            .delete()
            .eq('id', id)
            .eq('user_id', session.user.id);
          if (error) Alert.alert('Gagal', error.message);
          else await refresh();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 14 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <NeoButton
          title="Tambah Kategori Baru"
          variant="primary"
          icon={<Plus size={15} color="#FFF" strokeWidth={3} />}
          onPress={() => navigation.navigate('ModuleForm', { mode: 'category' })}
        />

        <NeoCard>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>KATEGORI PENGELUARAN</Text>
            <NeoBadge label={`${expenseCats.length}`} bg={neoColors.roseBg} />
          </View>
          <View style={{ gap: 8, marginTop: 10 }}>
            {expenseCats.map((c) => (
              <View key={c.id} style={styles.catRow}>
                <View style={styles.catLeft}>
                  <View style={[styles.catIconBox, { backgroundColor: neoColors.yellowSoft }]}>
                    {getCategoryIconComponent(c.icon, 15, neoColors.black)}
                  </View>
                  <Text style={styles.catName}>{c.name}</Text>
                </View>
                {!c.is_system ? (
                  <TouchableOpacity
                    onPress={() => handleDelete(c.id, c.name)}
                    style={[styles.iconBtn, { backgroundColor: neoColors.roseBg }]}
                  >
                    <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                  </TouchableOpacity>
                ) : (
                  <NeoBadge label="Sistem" bg="#F1F5F9" />
                )}
              </View>
            ))}
          </View>
        </NeoCard>

        <NeoCard>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>KATEGORI PEMASUKAN</Text>
            <NeoBadge label={`${incomeCats.length}`} bg={neoColors.emeraldBg} />
          </View>
          <View style={{ gap: 8, marginTop: 10 }}>
            {incomeCats.map((c) => (
              <View key={c.id} style={styles.catRow}>
                <View style={styles.catLeft}>
                  <View style={[styles.catIconBox, { backgroundColor: neoColors.emeraldBg }]}>
                    {getCategoryIconComponent(c.icon, 15, neoColors.black)}
                  </View>
                  <Text style={styles.catName}>{c.name}</Text>
                </View>
                {!c.is_system ? (
                  <TouchableOpacity
                    onPress={() => handleDelete(c.id, c.name)}
                    style={[styles.iconBtn, { backgroundColor: neoColors.roseBg }]}
                  >
                    <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                  </TouchableOpacity>
                ) : (
                  <NeoBadge label="Sistem" bg="#F1F5F9" />
                )}
              </View>
            ))}
          </View>
        </NeoCard>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: neoColors.bg },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  sectionTitle: { fontSize: 12, fontWeight: '900', color: neoColors.black },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  catIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: { fontSize: 13, fontWeight: '800', color: neoColors.black },
  iconBtn: { padding: 6, borderRadius: 8, borderWidth: 1.5, borderColor: neoColors.black },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'center', padding: 14 },
  dialog: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderRightWidth: 6,
    borderColor: neoColors.black,
    overflow: 'hidden',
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
  dialogTitle: { fontSize: 14, fontWeight: '900', textTransform: 'uppercase', color: neoColors.black },
  closeBtn: { padding: 5, borderRadius: 8, borderWidth: 2, borderColor: neoColors.black, backgroundColor: neoColors.card },
});
