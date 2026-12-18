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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  Building2,
  CreditCard,
  Wallet,
  Plus,
  Edit3,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { supabase } from '../lib/supabase';
import { Account } from '../types/database';
import { formatRupiah } from '../lib/formatters';
import { neoColors, neoBoxStyle } from '../theme/neo';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';

export const AccountsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const {
    session,
    filteredAccounts,
    isBalanceHidden,
    refresh,
    refreshing,
  } = useAppData();

  const totalBalance = filteredAccounts.reduce(
    (s, a) => s + Number(a.current_balance || 0),
    0
  );

  function openCreateAccount() {
    navigation.navigate('AccountForm');
  }

  function openEditAccount(acc: Account) {
    navigation.navigate('AccountForm', { account: acc });
  }

  function handleArchiveAccount(acc: Account) {
    if (!session?.user?.id) return;
    Alert.alert(
      'Arsipkan Rekening',
      `Apakah Anda yakin ingin menghapus / mengarsipkan "${acc.name}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('accounts')
              .update({ status: 'archived', updated_at: new Date().toISOString() })
              .eq('id', acc.id)
              .eq('user_id', session.user.id);
            if (error) Alert.alert('Gagal', error.message);
            else await refresh();
          },
        },
      ]
    );
  }

  function openReconcile(acc: Account) {
    navigation.navigate('ReconcileAccount', { account: acc });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.headerBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Rekening & Dompet</Text>
          <Text style={styles.headerSub}>
            Total Saldo Aktif:{' '}
            <Text style={{ fontWeight: '900', color: neoColors.emerald }}>
              {formatRupiah(totalBalance, isBalanceHidden)}
            </Text>
          </Text>
        </View>
        <NeoButton
          title="Tambah"
          variant="yellow"
          compact
          icon={<Plus size={14} color={neoColors.black} strokeWidth={3} />}
          onPress={openCreateAccount}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 28, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        {filteredAccounts.map((acc) => {
          const isBank = acc.type === 'bank';
          const isEwallet = acc.type === 'ewallet';
          return (
            <NeoCard key={acc.id}>
              <View style={styles.accHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <View style={styles.accIconBox}>
                    {isBank ? (
                      <Building2 size={18} color={neoColors.black} strokeWidth={2.5} />
                    ) : isEwallet ? (
                      <CreditCard size={18} color={neoColors.black} strokeWidth={2.5} />
                    ) : (
                      <Wallet size={18} color={neoColors.black} strokeWidth={2.5} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.accName}>{acc.name}</Text>
                    <Text style={styles.accBank}>
                      {acc.bank_name}
                      {acc.account_number ? ` • ${acc.account_number}` : ''}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => openEditAccount(acc)}
                    style={styles.iconBtn}
                  >
                    <Edit3 size={13} color={neoColors.black} strokeWidth={2.5} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleArchiveAccount(acc)}
                    style={[styles.iconBtn, { backgroundColor: neoColors.roseBg }]}
                  >
                    <Trash2 size={13} color="#881337" strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.balanceSection}>
                <Text style={styles.balanceLabel}>SALDO TERCATAT</Text>
                <Text style={styles.balanceVal}>
                  {formatRupiah(acc.current_balance, isBalanceHidden)}
                </Text>
              </View>

              <View style={styles.accFooter}>
                <TouchableOpacity
                  onPress={() => openReconcile(acc)}
                  style={styles.reconcileBtn}
                >
                  <SlidersHorizontal size={12} color={neoColors.black} strokeWidth={2.5} />
                  <Text style={styles.reconcileBtnText}>Rekonsiliasi Saldo</Text>
                </TouchableOpacity>
                <NeoBadge
                  label="Aktif"
                  bg={neoColors.emeraldBg}
                  color="#065F46"
                  icon={<CheckCircle2 size={11} color="#065F46" strokeWidth={3} />}
                />
              </View>
            </NeoCard>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: neoColors.bg },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: neoColors.card,
    borderBottomWidth: 2,
    borderBottomColor: neoColors.black,
  },
  headerTitle: { fontSize: 17, fontWeight: '900', color: neoColors.black },
  headerSub: { fontSize: 12, fontWeight: '700', color: neoColors.muted },
  accHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: neoColors.yellowSoft,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accName: { fontSize: 14, fontWeight: '900', color: neoColors.black },
  accBank: { fontSize: 11, fontWeight: '700', color: neoColors.muted },
  iconBtn: {
    padding: 7,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  balanceSection: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  balanceLabel: { fontSize: 10, fontWeight: '900', color: neoColors.muted },
  balanceVal: { fontSize: 20, fontWeight: '900', color: neoColors.black, marginTop: 2 },
  accFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0,0,0,0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reconcileBtn: {
    ...neoBoxStyle,
    backgroundColor: neoColors.amberSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reconcileBtnText: { fontSize: 11, fontWeight: '900', color: neoColors.black },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    padding: 14,
  },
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
  closeBtn: {
    padding: 5,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
  },
  errorBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: neoColors.roseBg,
    borderWidth: 2,
    borderColor: neoColors.black,
    marginBottom: 10,
  },
  errorText: { fontSize: 12, fontWeight: '800', color: '#881337' },
  recordedBox: {
    padding: 12,
    backgroundColor: neoColors.yellowSoft,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: neoColors.black,
    marginBottom: 12,
  },
  diffBanner: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: neoColors.black,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionSubLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: neoColors.black,
    marginBottom: 8,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.card,
    marginBottom: 8,
  },
  reasonIcon: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: neoColors.card,
    borderWidth: 1.5,
    borderColor: neoColors.black,
  },
  reasonTitle: { fontSize: 12, fontWeight: '900', color: neoColors.black },
  reasonDesc: { fontSize: 10, fontWeight: '600', color: '#334155', marginTop: 2 },
  detailBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: '#F8FAFC',
    marginTop: 4,
  },
  previewBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.bg,
    gap: 6,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.15)',
  },
  previewTitle: { fontSize: 11, fontWeight: '900', color: neoColors.black },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  previewKey: { fontSize: 11, fontWeight: '700', color: neoColors.muted },
  previewVal: { fontSize: 11, fontWeight: '900', color: neoColors.black },
});
