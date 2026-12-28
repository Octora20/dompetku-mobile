import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Linking,
  StyleSheet,
} from 'react-native';
import { AppAlert } from '../context/DialogContext';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Search, Trash2, ExternalLink } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { formatRupiah } from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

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
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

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

  function extractUrl(text?: string | null): string | null {
    if (!text) return null;
    const match = text.match(
      /(https?:\/\/[^\s]+|(?:www\.|s\.shopee\.co\.id|shp\.ee|shopee\.co\.id|tokopedia\.link|tokopedia\.com|vt\.tiktok\.com|bit\.ly)[^\s]*)/i
    );
    if (!match) return null;
    const raw = match[0];
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  }

  async function handleOpenLink(url: string) {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        AppAlert.alert('Gagal', 'Link tidak dapat dibuka.');
      }
    } catch {
      AppAlert.alert('Gagal', 'Terjadi kesalahan saat membuka link.');
    }
  }

  function handleDelete(it: MasterItem) {
    if (!session?.user?.id) return;
    AppAlert.alert('Hapus Barang', `Hapus "${it.name}" dari master barang?`, [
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
          if (error) AppAlert.alert('Gagal', error.message);
          else await fetchItems();
        },
      },
    ]);
  }

  return (
    <ScreenHeaderShell
      blurKey="MasterItems"
      title="Master Barang Rencana"
      subtitle="Daftar harga & katalog barang rencana"
    >
      {(contentTopPadding) => (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: contentTopPadding, paddingBottom: 32, gap: 12 }}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={fetchItems} tintColor={colors.primary} />
          }
        >
        {/* Summary Row */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <NeoCard style={{ flex: 1 }}>
            <Text style={[styles.kicker, { color: colors.textMuted }]}>TOTAL KATALOG</Text>
            <Text style={[styles.bigVal, { color: colors.text }]}>{items.length} Barang</Text>
          </NeoCard>
          <NeoCard style={{ flex: 1.3 }}>
            <Text style={[styles.kicker, { color: colors.textMuted }]}>ESTIMASI ANGGARAN</Text>
            <Text
              style={[styles.bigVal, { color: colors.primary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatRupiah(totalCost, isBalanceHidden)}
            </Text>
          </NeoCard>
        </View>

        <NeoButton
          title="Tambah Barang Rencana"
          variant="primary"
          icon={<Plus size={15} color="#FFF" strokeWidth={2.6} />}
          onPress={() => navigation.navigate('ModuleForm', { mode: 'masterItem' })}
        />

        {/* Search & Category Filter */}
        <NeoCard style={{ padding: 12 }}>
          <View
            style={[
              styles.searchWrap,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Search size={15} color={colors.textSecondary} strokeWidth={2.2} />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="Cari nama barang..."
              placeholderTextColor={colors.placeholder}
              style={[styles.searchInput, { color: colors.text }]}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity
                onPress={() => setSelectedCategory('all')}
                style={[
                  styles.catPill,
                  {
                    backgroundColor:
                      selectedCategory === 'all' ? colors.primarySoft : colors.surfaceSubtle,
                    borderColor:
                      selectedCategory === 'all' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catPillText,
                    { color: selectedCategory === 'all' ? colors.primary : colors.textSecondary },
                  ]}
                >
                  Semua ({items.length})
                </Text>
              </TouchableOpacity>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.catPill,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.catPillText,
                        { color: active ? colors.primary : colors.textSecondary },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </NeoCard>

        {filteredItems.length === 0 ? (
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
              Belum ada barang rencana belanja.
            </Text>
          </NeoCard>
        ) : (
          filteredItems.map((it) => (
            <NeoCard key={it.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontFamily: appFonts.bold, fontSize: 14, fontWeight: '700', color: colors.text }}>
                    {it.name}
                  </Text>
                  <View style={{ flexDirection: 'row', marginTop: 6 }}>
                    <NeoBadge
                      label={it.category}
                      bg={colors.orangeSoft}
                      color={colors.orange}
                    />
                  </View>
                  {it.notes ? (
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      style={{ fontFamily: appFonts.regular, fontSize: 11, fontWeight: '400', color: colors.textMuted, marginTop: 6 }}
                    >
                      {it.notes}
                    </Text>
                  ) : null}
                  {(() => {
                    const url = extractUrl(it.notes);
                    if (!url) return null;
                    return (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => handleOpenLink(url)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          alignSelf: 'flex-start',
                          gap: 5,
                          marginTop: 8,
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: radius.pill,
                          backgroundColor: colors.primarySoft,
                          borderWidth: 1,
                          borderColor: colors.primary,
                        }}
                      >
                        <ExternalLink size={12} color={colors.primary} strokeWidth={2.3} />
                        <Text
                          style={{
                            fontFamily: appFonts.bold,
                            fontSize: 11,
                            fontWeight: '700',
                            color: colors.primary,
                          }}
                        >
                          Buka Link
                        </Text>
                      </TouchableOpacity>
                    );
                  })()}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 8 }}>
                  <Text style={{ fontFamily: appFonts.extrabold, fontSize: 14, fontWeight: '800', color: colors.text }}>
                    {formatRupiah(it.price, isBalanceHidden)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleDelete(it)}
                    style={[
                      styles.iconBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.danger,
                      },
                    ]}
                  >
                    <Trash2 size={13} color={colors.dangerText} strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>
              </View>
            </NeoCard>
          ))
        )}
      </ScrollView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  kicker: { fontFamily: appFonts.bold, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  bigVal: { fontFamily: appFonts.black, fontSize: 18, fontWeight: '900', marginTop: 4 },
  searchWrap: {
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontFamily: appFonts.medium, fontSize: 13, fontWeight: '500' },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  catPillText: { fontFamily: appFonts.semibold, fontSize: 11, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  iconBtn: { padding: 7, borderRadius: 10, borderWidth: 1 },
});
