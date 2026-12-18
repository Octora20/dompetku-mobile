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
import {
  formatDate,
  formatRupiah,
} from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';

export const AssetsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { session, assets, isBalanceHidden, refresh, refreshing } = useAppData();

  const totalAssets = assets.reduce((s, a) => s + Number(a.estimated_value || 0), 0);

  function handleDelete(id: string, assetName: string) {
    if (!session?.user?.id) return;
    Alert.alert('Hapus Aset', `Hapus aset "${assetName}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('assets')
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
        contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <NeoCard bg={neoColors.yellowSoft}>
          <Text style={{ fontSize: 10, fontWeight: '900', color: neoColors.muted }}>TOTAL NILAI ASET FISIK</Text>
          <Text style={{ fontSize: 22, fontWeight: '900', color: neoColors.black, marginTop: 2 }}>
            {formatRupiah(totalAssets, isBalanceHidden)}
          </Text>
        </NeoCard>

        <NeoButton
          title="Tambah Aset Fisik"
          variant="primary"
          icon={<Plus size={15} color="#FFF" strokeWidth={3} />}
          onPress={() => navigation.navigate('ModuleForm', { mode: 'asset' })}
        />

        {assets.length === 0 ? (
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: neoColors.muted }}>
              Belum ada aset fisik yang dicatat.
            </Text>
          </NeoCard>
        ) : (
          assets.map((a) => (
            <NeoCard key={a.id}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 15, fontWeight: '900', color: neoColors.black, flex: 1 }}>{a.name}</Text>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <NeoBadge label={a.type.toUpperCase()} bg={neoColors.amberBg} />
                  <TouchableOpacity
                    onPress={() => handleDelete(a.id, a.name)}
                    style={[styles.iconBtn, { backgroundColor: neoColors.roseBg }]}
                  >
                    <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>
              </View>
              {a.acquisition_date ? (
                <Text style={{ fontSize: 11, fontWeight: '700', color: neoColors.muted, marginTop: 4 }}>
                  Diperoleh: {formatDate(a.acquisition_date)}
                </Text>
              ) : null}
              {a.notes ? (
                <Text style={{ fontSize: 11, fontWeight: '600', color: '#334155', marginTop: 4 }}>
                  {a.notes}
                </Text>
              ) : null}
              <View style={styles.valRow}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: neoColors.muted }}>NILAI TAKSIRAN</Text>
                <Text style={{ fontSize: 16, fontWeight: '900', color: neoColors.black }}>
                  {formatRupiah(a.estimated_value, isBalanceHidden)}
                </Text>
              </View>
            </NeoCard>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: neoColors.bg },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 6, borderRadius: 8, borderWidth: 1.5, borderColor: neoColors.black },
  valRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: neoColors.black,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'center', padding: 14 },
  dialog: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderRightWidth: 6,
    borderColor: neoColors.black,
    overflow: 'hidden',
    maxHeight: '88%',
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
