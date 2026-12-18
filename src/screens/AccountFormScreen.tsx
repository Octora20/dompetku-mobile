import React, { useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAppData } from '../context/AppDataContext';
import { supabase } from '../lib/supabase';
import { Account } from '../types/database';
import { formatNumberWithDots, parseRawNumber } from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoButton, NeoInput, NeoPickerField } from '../components/ui/NeoUI';

export const AccountFormScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const editingAcc: Account | undefined = route.params?.account;

  const { session, refresh } = useAppData();

  const [accName, setAccName] = useState(editingAcc?.name || '');
  const [bankName, setBankName] = useState(editingAcc?.bank_name || '');
  const [accNumber, setAccNumber] = useState(editingAcc?.account_number || '');
  const [accType, setAccType] = useState<'bank' | 'ewallet' | 'cash'>(
    (editingAcc?.type as 'bank' | 'ewallet' | 'cash') || 'bank'
  );
  const [openBalance, setOpenBalance] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSaveAccount() {
    if (!session?.user?.id || !accName.trim()) {
      Alert.alert('Validasi', 'Nama rekening wajib diisi.');
      return;
    }
    setSaving(true);
    if (editingAcc) {
      const { error } = await supabase
        .from('accounts')
        .update({
          name: accName.trim(),
          bank_name: bankName.trim() || 'Bank',
          account_number: accNumber.trim() || null,
          type: accType,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingAcc.id)
        .eq('user_id', session.user.id);
      setSaving(false);
      if (error) {
        Alert.alert('Gagal', error.message);
      } else {
        navigation.goBack();
        refresh();
      }
    } else {
      const bal = parseRawNumber(openBalance);
      const { error } = await supabase.from('accounts').insert({
        user_id: session.user.id,
        name: accName.trim(),
        bank_name: bankName.trim() || 'Bank',
        account_number: accNumber.trim() || null,
        type: accType,
        opening_balance: bal,
        current_balance: bal,
        status: 'active',
      });
      setSaving(false);
      if (error) {
        Alert.alert('Gagal', error.message);
      } else {
        navigation.goBack();
        refresh();
      }
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <NeoInput
            label="Nama Rekening"
            placeholder="Contoh: BCA Utama / GoPay"
            value={accName}
            onChangeText={setAccName}
          />
          <NeoInput
            label="Bank / Platform"
            placeholder="Contoh: BCA, Mandiri, Dana, Cash"
            value={bankName}
            onChangeText={setBankName}
          />
          <NeoPickerField
            label="Tipe Akun"
            value={accType}
            onSelect={(v) => setAccType(v as 'bank' | 'ewallet' | 'cash')}
            options={[
              { value: 'bank', label: 'Bank' },
              { value: 'ewallet', label: 'E-Wallet' },
              { value: 'cash', label: 'Tunai / Cash' },
            ]}
          />
          <NeoInput
            label="Nomor Rekening (Opsional)"
            placeholder="Nomor rekening / HP"
            keyboardType="numeric"
            value={accNumber}
            onChangeText={setAccNumber}
          />
          {!editingAcc ? (
            <NeoInput
              label="Saldo Awal (Rp)"
              prefix="Rp"
              keyboardType="numeric"
              placeholder="0"
              value={openBalance}
              onChangeText={(v) => setOpenBalance(formatNumberWithDots(v))}
            />
          ) : null}

          <View style={styles.footerRow}>
            <NeoButton
              title="Batal"
              variant="secondary"
              onPress={() => navigation.goBack()}
              style={{ flex: 1 }}
            />
            <NeoButton
              title={editingAcc ? 'Simpan' : 'Buat Rekening'}
              variant="yellow"
              onPress={handleSaveAccount}
              loading={saving}
              style={{ flex: 1.3 }}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: neoColors.bg },
  scrollContent: { padding: 16, paddingBottom: 36 },
  card: {
    backgroundColor: neoColors.card,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 4,
    borderColor: neoColors.black,
    padding: 16,
  },
  footerRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
