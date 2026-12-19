import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Key, Users } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { formatDate } from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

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
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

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
    <ScreenHeaderShell
      blurKey="SharedWallet"
      title="Dompet Bersama"
      subtitle="Kelola keuangan bersama tim atau keluarga"
    >
      {(contentTopPadding) => (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: contentTopPadding, paddingBottom: 32, gap: 12 }}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={fetchWallets} tintColor={colors.primary} />
          }
        >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <NeoButton
            title="Gabung Kode"
            variant="secondary"
            icon={<Key size={14} color={colors.text} strokeWidth={2.2} />}
            onPress={() => navigation.navigate('ModuleForm', { mode: 'sharedJoin' })}
            style={{ flex: 1 }}
          />
          <NeoButton
            title="Buat Dompet"
            variant="primary"
            icon={<Plus size={14} color="#FFF" strokeWidth={2.6} />}
            onPress={() => navigation.navigate('ModuleForm', { mode: 'sharedCreate' })}
            style={{ flex: 1 }}
          />
        </View>

        {wallets.length === 0 ? (
          <NeoCard style={{ padding: 28, alignItems: 'center' }}>
            <Users size={34} color={colors.textSecondary} strokeWidth={1.8} />
            <Text
              style={{
                fontFamily: appFonts.bold,
                fontSize: 13,
                fontWeight: '700',
                color: colors.text,
                marginTop: 12,
              }}
            >
              BELUM ADA DOMPET BERSAMA
            </Text>
            <Text
              style={{
                fontFamily: appFonts.regular,
                fontSize: 12,
                fontWeight: '400',
                color: colors.textMuted,
                textAlign: 'center',
                marginTop: 5,
                lineHeight: 18,
              }}
            >
              Buat dompet baru untuk berbagi kode undangan atau gabung menggunakan kode dari pasangan/tim.
            </Text>
          </NeoCard>
        ) : (
          wallets.map((w) => (
            <NeoCard key={w.id}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: appFonts.bold, fontSize: 15, fontWeight: '700', color: colors.text }}>
                    {w.name}
                  </Text>
                  <Text style={{ fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', color: colors.textMuted, marginTop: 2 }}>
                    Dibuat: {formatDate(w.created_at)}
                  </Text>
                </View>
                <NeoBadge label="Aktif" bg={colors.incomeSoft} color={colors.incomeText} />
              </View>

              <View
                style={[
                  styles.codeBox,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={{ fontFamily: appFonts.bold, fontSize: 10, fontWeight: '700', color: colors.textMuted }}>
                  KODE UNDANGAN
                </Text>
                <Text
                  selectable
                  style={{ fontFamily: appFonts.extrabold, fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 3 }}
                >
                  {w.invite_code}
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  codeBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
