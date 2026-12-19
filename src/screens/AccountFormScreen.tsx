import React, { useState } from 'react';
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { AppAlert } from '../context/DialogContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { Account } from '../types/database';
import { formatNumberWithDots, parseRawNumber } from '../lib/formatters';
import { NeoButton, NeoCard, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

export const AccountFormScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const editingAcc: Account | undefined = route.params?.account;

  const { session, refresh } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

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
      AppAlert.alert('Validasi', 'Nama rekening wajib diisi.');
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
        AppAlert.alert('Gagal', error.message);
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
        AppAlert.alert('Gagal', error.message);
      } else {
        navigation.goBack();
        refresh();
      }
    }
  }

  return (
    <ScreenHeaderShell
      blurKey="AccountForm"
      title={editingAcc ? 'Edit Rekening' : 'Tambah Rekening Baru'}
      subtitle="Atur detail bank, e-wallet atau kas tunai"
    >
      {(contentTopPadding) => (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}
        >
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingTop: contentTopPadding }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
        <NeoCard>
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
              variant="primary"
              onPress={handleSaveAccount}
              loading={saving}
              style={{ flex: 1.3 }}
            />
          </View>
        </NeoCard>
      </ScrollView>
    </KeyboardAvoidingView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 36 },
  footerRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
