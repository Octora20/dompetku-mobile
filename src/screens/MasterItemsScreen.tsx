import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Alert,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Plus, Search, Trash2 } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { supabase } from '../lib/supabase';
import { formatRupiah } from '../lib/formatters';
import { neoColors, neoBoxStyle } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';

interface MasterItem {
  id: string;
  user_id: string;
  category: string;
  name: string;
  price: number;
  notes?: string | null;
  created_at?: string;
}

export const MasterItemsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { session, isBalanceHidden } = useAppData();
  const [items, setItems] = useState<MasterItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const fetchItems = useCallback(async () => {
    if (!session?.user?.id) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('master_budget_items')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false });
    if (!error && data) {
      setItems(data as MasterItem[]);
    }
    setLoading(false);
  }, [session?.user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchItems();
    }, [fetchItems])
  );

  const categories = Array.from(new Set(items.map((it) => it.category).filter(Boolean)));

  const filteredItems = items.filter((it) => {
    if (selectedCategory !== 'all' && it.category !== selectedCategory) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        it.name.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        (it.notes && it.notes.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const totalCost = items.reduce((s, it) => s + Number(it.price || 0), 0);

  function handleDelete(it: MasterItem) {
    if (!session?.user?.id) return;
    Alert.alert('Hapus Barang', `Hapus "${it.name}" dari master barang?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('master_budget_items')
            .delete()
            .eq('id', it.id)
            .eq('user_id', session.user.id);
          if (error) Alert.alert('Gagal', error.message);
          else await fetchItems();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchItems} />}
      >
        {/* Summary Row */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <NeoCard style={{ flex: 1 }}>
            <Text style={styles.kicker}>TOTAL KATALOG</Text>
            <Text style={styles.bigVal}>{items.length} Barang</Text>
          </NeoCard>
          <NeoCard bg={neoColors.yellowSoft} style={{ flex: 1.3 }}>
            <Text style={styles.kicker}>ESTIMASI ANGGARAN</Text>
            <Text style={[styles.bigVal, { color: neoColors.indigo }]} numberOfLines={1} adjustsFontSizeToFit>
              {formatRupiah(totalCost, isBalanceHidden)}
            </Text>
          </NeoCard>
        </View>

        <NeoButton
          title="Tambah Barang Rencana"
          variant="primary"
          icon={<Plus size={15} color="#FFF" strokeWidth={3} />}
          onPress={() => navigation.navigate('ModuleForm', { mode: 'masterItem' })}
        />

        {/* Search & Category Filter */}
        <NeoCard style={{ padding: 12 }}>
          <View style={styles.searchWrap}>
            <Search size={15} color={neoColors.black} strokeWidth={2.5} />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="Cari nama barang..."
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity
                onPress={() => setSelectedCategory('all')}
                style={[styles.catPill, selectedCategory === 'all' && styles.catPillActive]}
              >
                <Text style={styles.catPillText}>Semua ({items.length})</Text>
              </TouchableOpacity>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={[styles.catPill, selectedCategory === cat && styles.catPillActive]}
                >
                  <Text style={styles.catPillText}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </NeoCard>

        {filteredItems.length === 0 ? (
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: neoColors.muted }}>
              Belum ada barang rencana belanja.
            </Text>
          </NeoCard>
        ) : (
          filteredItems.map((it) => (
            <NeoCard key={it.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: neoColors.black }}>{it.name}</Text>
                  <View style={{ flexDirection: 'row', marginTop: 5 }}>
                    <NeoBadge label={it.category} bg={neoColors.yellowSoft} />
                  </View>
                  {it.notes ? (
                    <Text style={{ fontSize: 11, fontWeight: '600', color: neoColors.muted, marginTop: 5 }}>
                      {it.notes}
                    </Text>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: neoColors.black }}>
                    {formatRupiah(it.price, isBalanceHidden)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleDelete(it)}
                    style={[styles.iconBtn, { backgroundColor: neoColors.roseBg }]}
                  >
                    <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>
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
  kicker: { fontSize: 10, fontWeight: '900', color: neoColors.muted },
  bigVal: { fontSize: 17, fontWeight: '900', color: neoColors.black, marginTop: 3 },
  searchWrap: {
    ...neoBoxStyle,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, fontWeight: '700', color: neoColors.black },
  catPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  catPillActive: { backgroundColor: neoColors.yellow },
  catPillText: { fontSize: 11, fontWeight: '900', color: neoColors.black },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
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
