import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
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
import { Budget } from '../types/database';
import { formatNumberWithDots, parseRawNumber } from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoButton, NeoCard, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';
import { DatePickerField } from '../components/DatePickerField';
import { AVAILABLE_CATEGORY_ICONS, getCategoryIconComponent } from '../lib/categoryIcons';

export type ModuleFormMode =
  | 'budget'
  | 'category'
  | 'masterItem'
  | 'asset'
  | 'sharedCreate'
  | 'sharedJoin';

export const ModuleFormScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const mode: ModuleFormMode = route.params?.mode || 'budget';
  const editingBudget: Budget | undefined = route.params?.budget;

  const { session, categories, refresh } = useAppData();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);

  // Budget
  const expenseCats = categories.filter((c) => c.type === 'expense');
  const [budgetCatId, setBudgetCatId] = useState(
    editingBudget?.category_id || expenseCats[0]?.id || ''
  );
  const [budgetLimit, setBudgetLimit] = useState(
    editingBudget ? formatNumberWithDots(editingBudget.amount_limit) : ''
  );

  // Category
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'expense' | 'income'>('expense');
  const [catIcon, setCatIcon] = useState('shopping-bag');

  // Master Item
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemNotes, setItemNotes] = useState('');

  // Asset
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState<
    'property' | 'vehicle' | 'gold' | 'investment' | 'other'
  >('gold');
  const [assetValue, setAssetValue] = useState('');
  const [assetDate, setAssetDate] = useState('');
  const [assetNotes, setAssetNotes] = useState('');

  // Shared Wallet
  const [walletName, setWalletName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  useEffect(() => {
    const titles: Record<ModuleFormMode, string> = {
      budget: editingBudget ? 'Edit Anggaran' : 'Setel Anggaran',
      category: 'Tambah Kategori',
      masterItem: 'Tambah Master Barang',
      asset: 'Tambah Aset Baru',
      sharedCreate: 'Buat Dompet Bersama',
      sharedJoin: 'Gabung Dompet Bersama',
    };
    navigation.setOptions({ title: titles[mode] });
  }, [mode, editingBudget, navigation]);

  async function handleSaveBudget() {
    if (!session?.user?.id) return;
    const limit = parseRawNumber(budgetLimit);
    if (!budgetCatId || limit <= 0) {
      AppAlert.alert('Validasi', 'Pilih kategori dan masukkan batas anggaran > Rp0.');
      return;
    }
    setSaving(true);
    const now = new Date();
    if (editingBudget) {
      const { error } = await supabase
        .from('budgets')
        .update({ category_id: budgetCatId, amount_limit: limit })
        .eq('id', editingBudget.id)
        .eq('user_id', session.user.id);
      setSaving(false);
      if (error) AppAlert.alert('Gagal', error.message);
      else {
        navigation.goBack();
        refresh();
      }
    } else {
      const { error } = await supabase.from('budgets').insert({
        user_id: session.user.id,
        category_id: budgetCatId,
        amount_limit: limit,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      });
      setSaving(false);
      if (error) AppAlert.alert('Gagal', error.message);
      else {
        navigation.goBack();
        refresh();
      }
    }
  }

  async function handleSaveCategory() {
    if (!session?.user?.id || !catName.trim()) {
      AppAlert.alert('Validasi', 'Nama kategori wajib diisi.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('categories').insert({
      user_id: session.user.id,
      name: catName.trim(),
      type: catType,
      icon: catIcon || (catType === 'expense' ? 'shopping-bag' : 'wallet'),
      color: catType === 'expense' ? '#F43F5E' : '#10B981',
    });
    setSaving(false);
    if (error) AppAlert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  async function handleSaveMasterItem() {
    if (!session?.user?.id || !itemName.trim() || !itemCategory.trim()) {
      AppAlert.alert('Validasi', 'Nama barang dan kategori wajib diisi.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('master_budget_items').insert({
      user_id: session.user.id,
      name: itemName.trim(),
      category: itemCategory.trim().toUpperCase(),
      price: parseRawNumber(itemPrice),
      notes: itemNotes.trim() || null,
    });
    setSaving(false);
    if (error) AppAlert.alert('Gagal', error.message);
    else navigation.goBack();
  }

  async function handleSaveAsset() {
    if (!session?.user?.id || !assetName.trim()) {
      AppAlert.alert('Validasi', 'Nama aset wajib diisi.');
      return;
    }
    const val = parseRawNumber(assetValue);
    if (val <= 0) {
      AppAlert.alert('Validasi', 'Nilai taksiran harus lebih dari Rp0.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('assets').insert({
      user_id: session.user.id,
      name: assetName.trim(),
      type: assetType,
      estimated_value: val,
      acquisition_date: assetDate.trim() || null,
      notes: assetNotes.trim() || null,
    });
    setSaving(false);
    if (error) AppAlert.alert('Gagal', error.message);
    else {
      navigation.goBack();
      refresh();
    }
  }

  async function handleCreateWallet() {
    if (!session?.user?.id || !walletName.trim()) {
      AppAlert.alert('Validasi', 'Nama dompet bersama wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      const { data: wsData } = await supabase
        .from('workspaces')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('type', 'shared')
        .limit(1)
        .maybeSingle();

      let workspaceId = wsData?.id;
      if (!workspaceId) {
        const { data: newWs, error: wsErr } = await supabase
          .from('workspaces')
          .insert({
            user_id: session.user.id,
            name: walletName.trim(),
            type: 'shared',
            color: '#F59E0B',
          })
          .select('id')
          .single();
        if (wsErr) throw wsErr;
        workspaceId = newWs.id;
      }

      const generatedCode = 'DPKU-' + Math.floor(100000 + Math.random() * 900000);
      const { error: wErr } = await supabase.from('shared_wallets').insert({
        workspace_id: workspaceId,
        name: walletName.trim(),
        invite_code: generatedCode,
        created_by: session.user.id,
      });
      if (wErr) throw wErr;

      await supabase.from('accounts').insert({
        user_id: session.user.id,
        workspace_id: workspaceId,
        name: `Kas ${walletName.trim()}`,
        bank_name: 'Dompet Bersama',
        type: 'cash',
        opening_balance: 0,
        current_balance: 0,
        status: 'active',
      });

      navigation.goBack();
      refresh();
    } catch (err: any) {
      AppAlert.alert('Gagal', err?.message || 'Gagal membuat dompet bersama');
    } finally {
      setSaving(false);
    }
  }

  async function handleJoinWallet() {
    if (!session?.user?.id || !inviteCode.trim()) {
      AppAlert.alert('Validasi', 'Masukkan kode undangan.');
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase.rpc('fn_join_shared_wallet', {
        p_invite_code: inviteCode.trim().toUpperCase(),
        p_user_id: session.user.id,
      });
      if (error) throw error;
      if (data && data.success === false) {
        AppAlert.alert('Info', data.message || 'Kode tidak valid.');
      } else {
        navigation.goBack();
        refresh();
      }
    } catch (err: any) {
      AppAlert.alert('Gagal', err?.message || 'Gagal bergabung ke dompet bersama');
    } finally {
      setSaving(false);
    }
  }

  const headerTitle =
    mode === 'budget'
      ? 'Setel Anggaran'
      : mode === 'category'
      ? 'Tambah Kategori'
      : mode === 'masterItem'
      ? 'Tambah Barang'
      : mode === 'asset'
      ? 'Tambah Aset'
      : mode === 'sharedCreate'
      ? 'Buat Dompet Bersama'
      : mode === 'sharedJoin'
      ? 'Gabung Dompet Bersama'
      : 'Formulir';

  return (
    <ScreenHeaderShell
      blurKey="ModuleForm"
      title={headerTitle}
      subtitle="Lengkapi detail data di bawah ini"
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
          {mode === 'budget' ? (
            <>
              <NeoPickerField
                label="Kategori Pengeluaran"
                value={budgetCatId}
                onSelect={setBudgetCatId}
                searchable
                options={expenseCats.map((c) => ({
                  value: c.id,
                  label: c.name,
                  icon: getCategoryIconComponent(c.icon, 14, colors.text),
                }))}
              />
              <NeoInput
                label="Batas Anggaran (Rp)"
                prefix="Rp"
                keyboardType="numeric"
                value={budgetLimit}
                onChangeText={(v) => setBudgetLimit(formatNumberWithDots(v))}
              />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Simpan" variant="yellow" onPress={handleSaveBudget} loading={saving} style={{ flex: 1.3 }} />
              </View>
            </>
          ) : null}

          {mode === 'category' ? (
            <>
              <NeoInput label="Nama Kategori" placeholder="Contoh: Jajan / Bonus" value={catName} onChangeText={setCatName} />
              <NeoPickerField
                label="Tipe"
                value={catType}
                onSelect={(v) => setCatType(v as 'expense' | 'income')}
                options={[
                  { value: 'expense', label: 'Pengeluaran' },
                  { value: 'income', label: 'Pemasukan' },
                ]}
              />
              <Text style={[styles.iconSectionLabel, { color: colors.textSecondary }]}>
                IKON KATEGORI
              </Text>
              <View style={styles.iconGrid}>
                {AVAILABLE_CATEGORY_ICONS.map((item) => {
                  const IconComp = item.icon;
                  const active = catIcon === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      unstable_pressDelay={0}
                      onPress={() => setCatIcon(item.key)}
                      style={[
                        styles.iconChoice,
                        {
                          backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <IconComp
                        size={16}
                        color={active ? colors.primary : colors.text}
                        strokeWidth={2.2}
                      />
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Simpan" variant="yellow" onPress={handleSaveCategory} loading={saving} style={{ flex: 1.3 }} />
              </View>
            </>
          ) : null}

          {mode === 'masterItem' ? (
            <>
              <NeoInput label="Nama Barang" placeholder="Contoh: Cincin Emas / Sofa" value={itemName} onChangeText={setItemName} />
              <NeoInput label="Kategori Keperluan" placeholder="Contoh: SESERAHAN / RUMAH" value={itemCategory} onChangeText={setItemCategory} />
              <NeoInput label="Estimasi Harga (Rp)" prefix="Rp" keyboardType="numeric" value={itemPrice} onChangeText={(v) => setItemPrice(formatNumberWithDots(v))} />
              <NeoInput label="Catatan (Opsional)" value={itemNotes} onChangeText={setItemNotes} />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Simpan" variant="yellow" onPress={handleSaveMasterItem} loading={saving} style={{ flex: 1.3 }} />
              </View>
            </>
          ) : null}

          {mode === 'asset' ? (
            <>
              <NeoInput label="Nama Aset" placeholder="Contoh: Emas Antam 10g / Motor" value={assetName} onChangeText={setAssetName} />
              <NeoPickerField
                label="Jenis Aset"
                value={assetType}
                onSelect={(v) => setAssetType(v as any)}
                options={[
                  { value: 'gold', label: 'Emas / Logam Mulia' },
                  { value: 'vehicle', label: 'Kendaraan' },
                  { value: 'property', label: 'Properti / Tanah' },
                  { value: 'investment', label: 'Investasi' },
                  { value: 'other', label: 'Lainnya' },
                ]}
              />
              <NeoInput label="Nilai Taksiran (Rp)" prefix="Rp" keyboardType="numeric" value={assetValue} onChangeText={(v) => setAssetValue(formatNumberWithDots(v))} />
              <DatePickerField label="Tanggal Perolehan" value={assetDate} onChange={setAssetDate} />
              <NeoInput label="Catatan (Opsional)" value={assetNotes} onChangeText={setAssetNotes} />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Simpan" variant="yellow" onPress={handleSaveAsset} loading={saving} style={{ flex: 1.3 }} />
              </View>
            </>
          ) : null}

          {mode === 'sharedCreate' ? (
            <>
              <NeoInput label="Nama Dompet" placeholder="Contoh: Kas Keluarga / Patungan" value={walletName} onChangeText={setWalletName} />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Buat" variant="yellow" onPress={handleCreateWallet} loading={saving} style={{ flex: 1.3 }} />
              </View>
            </>
          ) : null}

          {mode === 'sharedJoin' ? (
            <>
              <NeoInput label="Kode Undangan" placeholder="Contoh: DPKU-123456" autoCapitalize="characters" value={inviteCode} onChangeText={setInviteCode} />
              <View style={styles.footerRow}>
                <NeoButton title="Batal" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
                <NeoButton title="Gabung" variant="yellow" onPress={handleJoinWallet} loading={saving} style={{ flex: 1.3 }} />
              </View>
            </>
          ) : null}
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
  iconSectionLabel: {
    fontFamily: appFonts.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  iconChoice: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
