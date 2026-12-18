import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Plus, Key, Users } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { supabase } from '../lib/supabase';
import { formatDate } from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';

interface SharedWallet {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: string;
  workspace_id?: string;
}

export const SharedWalletScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { session } = useAppData();
  const [wallets, setWallets] = useState<SharedWallet[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchWallets = useCallback(async () => {
    if (!session?.user?.id) return;
    setLoading(true);
    try {
      const { data: memberRows } = await supabase
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', session.user.id);

      const memberWsIds = memberRows?.map((m) => m.workspace_id) || [];
      let query = supabase.from('shared_wallets').select('*');
      if (memberWsIds.length > 0) {
        query = query.or(
          `created_by.eq.${session.user.id},workspace_id.in.(${memberWsIds.join(',')})`
        );
      } else {
        query = query.eq('created_by', session.user.id);
      }
      const { data } = await query.order('created_at', { ascending: false });
      if (data) setWallets(data as SharedWallet[]);
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchWallets();
    }, [fetchWallets])
  );

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchWallets} />}
      >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <NeoButton
            title="Gabung Kode"
            variant="secondary"
            icon={<Key size={14} color={neoColors.black} strokeWidth={2.5} />}
            onPress={() => navigation.navigate('ModuleForm', { mode: 'sharedJoin' })}
            style={{ flex: 1 }}
          />
          <NeoButton
            title="Buat Dompet"
            variant="primary"
            icon={<Plus size={14} color="#FFF" strokeWidth={3} />}
            onPress={() => navigation.navigate('ModuleForm', { mode: 'sharedCreate' })}
            style={{ flex: 1 }}
          />
        </View>

        {wallets.length === 0 ? (
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Users size={34} color={neoColors.black} strokeWidth={1.75} />
            <Text style={{ fontSize: 13, fontWeight: '900', color: neoColors.black, marginTop: 10 }}>
              BELUM ADA DOMPET BERSAMA
            </Text>
            <Text style={{ fontSize: 11, fontWeight: '600', color: neoColors.muted, textAlign: 'center', marginTop: 4 }}>
              Buat dompet baru untuk berbagi kode undangan atau gabung menggunakan kode dari pasangan/tim.
            </Text>
          </NeoCard>
        ) : (
          wallets.map((w) => (
            <NeoCard key={w.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '900', color: neoColors.black }}>{w.name}</Text>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: neoColors.muted, marginTop: 2 }}>
                    Dibuat: {formatDate(w.created_at)}
                  </Text>
                </View>
                <NeoBadge label="Aktif" bg={neoColors.emeraldBg} />
              </View>

              <View style={styles.codeBox}>
                <Text style={{ fontSize: 10, fontWeight: '900', color: neoColors.muted }}>KODE UNDANGAN</Text>
                <Text selectable style={{ fontSize: 15, fontWeight: '900', color: neoColors.black, marginTop: 2 }}>
                  {w.invite_code}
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  codeBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.amberSoft,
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
