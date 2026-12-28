import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { AppAlert } from '../context/DialogContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftRight, Building2, CreditCard, Wallet } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { Account } from '../types/database';
import { formatNumberWithDots, formatRupiah, parseRawNumber } from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

export const AccountFormScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const editingAcc: Account | undefined = route.params?.account;

  const { session, isBalanceHidden, refresh } = useAppData();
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

  const heroColor =
    accType === 'bank' ? colors.primary : accType === 'ewallet' ? colors.orange : colors.income;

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
            contentContainerStyle={[
              styles.scrollContent,
              { paddingTop: contentTopPadding },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Hero Section (Icon Circle + Name + Balance/Initial + Type Pills) */}
            <View style={styles.heroWrap}>
              <View style={[styles.heroIconCircle, { backgroundColor: heroColor }]}>
                {accType === 'bank' ? (
                  <Building2 size={24} color="#FFFFFF" strokeWidth={2.2} />
                ) : accType === 'ewallet' ? (
                  <CreditCard size={24} color="#FFFFFF" strokeWidth={2.2} />
                ) : (
                  <Wallet size={24} color="#FFFFFF" strokeWidth={2.2} />
                )}
              </View>

              <TextInput
                placeholder="Nama rekening..."
                placeholderTextColor={colors.textMuted}
                value={accName}
                onChangeText={setAccName}
                style={[styles.heroNameInput, { color: colors.text }]}
              />

              {editingAcc ? (
                <Text style={[styles.heroBalanceText, { color: colors.textSecondary }]}>
                  Saldo tercatat:{' '}
                  <Text style={{ fontFamily: appFonts.bold, fontWeight: '700', color: colors.text }}>
                    {formatRupiah(Number(editingAcc.current_balance || 0), isBalanceHidden)}
                  </Text>
                </Text>
              ) : (
                <View style={styles.heroAmountRow}>
                  <Text style={[styles.heroSign, { color: colors.textSecondary }]}>Rp</Text>
                  <TextInput
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.placeholder}
                    value={openBalance}
                    onChangeText={(v) => setOpenBalance(formatNumberWithDots(v))}
                    style={[styles.heroAmountInput, { color: colors.text }]}
                  />
                </View>
              )}

              <View
                style={[
                  styles.typePillRow,
                  {
                    backgroundColor: colors.navBg,
                    borderColor: colors.navBorder,
                  },
                ]}
              >
                {(['bank', 'ewallet', 'cash'] as const).map((t) => {
                  const active = accType === t;
                  const activeBg =
                    t === 'bank'
                      ? colors.primarySoft
                      : t === 'ewallet'
                      ? colors.expenseSoft
                      : colors.incomeSoft;
                  const activeFg =
                    t === 'bank'
                      ? colors.primary
                      : t === 'ewallet'
                      ? colors.expenseText
                      : colors.incomeText;
                  const label =
                    t === 'bank' ? 'Bank' : t === 'ewallet' ? 'E-Wallet' : 'Tunai';
                  return (
                    <TouchableOpacity
                      key={t}
                      onPress={() => setAccType(t)}
                      style={[
                        styles.typePillBtn,
                        active && {
                          backgroundColor: activeBg,
                          borderWidth: 1,
                          borderColor: activeFg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.typePillText,
                          { color: colors.textSecondary },
                          active && { fontFamily: appFonts.bold, fontWeight: '700', color: activeFg },
                        ]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* iOS Grouped List Card */}
            <NeoCard
              bg={colors.navBg}
              style={{ borderColor: colors.navBorder, padding: 0, overflow: 'hidden' }}
            >
              <View style={[styles.groupRow, { borderBottomColor: colors.divider }]}>
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                  Bank / Platform
                </Text>
                <TextInput
                  placeholder="Contoh: BCA, Dana, Cash"
                  placeholderTextColor={colors.placeholder}
                  value={bankName}
                  onChangeText={setBankName}
                  style={[styles.rowInput, { color: colors.text }]}
                />
              </View>

              <View style={[styles.groupRow, { borderBottomWidth: 0 }]}>
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                  Nomor Rekening
                </Text>
                <TextInput
                  placeholder="Opsional"
                  placeholderTextColor={colors.placeholder}
                  keyboardType="numeric"
                  value={accNumber}
                  onChangeText={setAccNumber}
                  style={[styles.rowInput, { color: colors.text }]}
                />
              </View>
            </NeoCard>

            {editingAcc ? (
              <NeoCard
                bg={colors.navBg}
                style={{
                  borderColor: colors.navBorder,
                  marginTop: 12,
                  padding: 0,
                  overflow: 'hidden',
                }}
              >
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() =>
                    navigation.navigate('QuickTransaction', {
                      initialType: 'transfer',
                      sourceAccountId: editingAcc.id,
                    })
                  }
                  style={[styles.groupRow, { borderBottomWidth: 0 }]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ArrowLeftRight size={16} color={colors.primary} strokeWidth={2.2} />
                    <Text
                      style={[
                        styles.rowLabel,
                        { color: colors.primary, minWidth: 0 },
                      ]}
                    >
                      Transfer dari {editingAcc.name}
                    </Text>
                  </View>
                </TouchableOpacity>
              </NeoCard>
            ) : null}

            <View style={{ flex: 1 }} />

            <View style={[styles.footerRow, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <NeoButton
                title="Batal"
                variant="secondary"
                onPress={() => navigation.goBack()}
                style={{ flex: 1, borderRadius: radius.pill }}
              />
              <NeoButton
                title={editingAcc ? 'Simpan Rekening' : 'Buat Rekening'}
                variant="primary"
                loading={saving}
                onPress={handleSaveAccount}
                style={{ flex: 1.5, borderRadius: radius.pill }}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 16, paddingBottom: 16 },
  heroWrap: {
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  heroIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  heroNameInput: {
    fontFamily: appFonts.bold,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    minWidth: 180,
    paddingVertical: 2,
  },
  heroBalanceText: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
  },
  heroSign: {
    fontFamily: appFonts.bold,
    fontSize: 20,
    fontWeight: '700',
  },
  heroAmountInput: {
    fontFamily: appFonts.black,
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    minWidth: 80,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  typePillRow: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginTop: 6,
  },
  typePillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  typePillText: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    minHeight: 50,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 13,
    fontWeight: '600',
    minWidth: 108,
  },
  rowInput: {
    flex: 1,
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'right',
    paddingVertical: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
});
