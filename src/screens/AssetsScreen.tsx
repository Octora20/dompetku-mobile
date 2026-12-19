import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { AppAlert } from '../context/DialogContext';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Trash2 } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import {
  formatDate,
  formatRupiah,
} from '../lib/formatters';
import { appFonts } from '../theme/glass';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

export const AssetsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { session, assets, isBalanceHidden, refresh, refreshing } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const totalAssets = assets.reduce((s, a) => s + Number(a.estimated_value || 0), 0);

  function handleDelete(id: string, assetName: string) {
    if (!session?.user?.id) return;
    AppAlert.alert('Hapus Aset', `Hapus aset "${assetName}"?`, [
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
          if (error) AppAlert.alert('Gagal', error.message);
          else await refresh();
        },
      },
    ]);
  }

  return (
    <ScreenHeaderShell
      blurKey="Assets"
      title="Aset & Kekayaan"
      subtitle="Catat nilai aset fisik & kekayaan"
    >
      {(contentTopPadding) => (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: contentTopPadding, paddingBottom: 32, gap: 12 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
          }
        >
        <NeoCard>
          <Text style={[styles.kicker, { color: colors.textMuted }]}>
            TOTAL NILAI ASET FISIK
          </Text>
          <Text style={[styles.heroVal, { color: colors.text }]}>
            {formatRupiah(totalAssets, isBalanceHidden)}
          </Text>
        </NeoCard>

        <NeoButton
          title="Tambah Aset Fisik"
          variant="primary"
          icon={<Plus size={15} color="#FFF" strokeWidth={2.6} />}
          onPress={() => navigation.navigate('ModuleForm', { mode: 'asset' })}
        />

        {assets.length === 0 ? (
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, fontWeight: '600', color: colors.textMuted }}>
              Belum ada aset fisik yang dicatat.
            </Text>
          </NeoCard>
        ) : (
          assets.map((a) => (
            <NeoCard key={a.id}>
              <View style={styles.rowBetween}>
                <Text style={[styles.assetName, { color: colors.text }]}>{a.name}</Text>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <NeoBadge
                    label={a.type.toUpperCase()}
                    bg={colors.purpleSoft}
                    color={colors.purple}
                  />
                  <TouchableOpacity
                    onPress={() => handleDelete(a.id, a.name)}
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
              {a.acquisition_date ? (
                <Text style={{ fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', color: colors.textMuted, marginTop: 4 }}>
                  Diperoleh: {formatDate(a.acquisition_date)}
                </Text>
              ) : null}
              {a.notes ? (
                <Text style={{ fontFamily: appFonts.medium, fontSize: 12, fontWeight: '500', color: colors.textSecondary, marginTop: 4 }}>
                  {a.notes}
                </Text>
              ) : null}
              <View style={[styles.valRow, { borderTopColor: colors.divider }]}>
                <Text style={{ fontFamily: appFonts.bold, fontSize: 11, fontWeight: '700', color: colors.textMuted }}>
                  NILAI TAKSIRAN
                </Text>
                <Text style={{ fontFamily: appFonts.extrabold, fontSize: 16, fontWeight: '800', color: colors.text }}>
                  {formatRupiah(a.estimated_value, isBalanceHidden)}
                </Text>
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
  heroVal: { fontFamily: appFonts.black, fontSize: 24, fontWeight: '900', marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  assetName: { fontFamily: appFonts.bold, fontSize: 15, fontWeight: '700', flex: 1 },
  iconBtn: { padding: 7, borderRadius: 10, borderWidth: 1 },
  valRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
