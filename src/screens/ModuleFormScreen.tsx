import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { AppAlert } from '../context/DialogContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronRight } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { Budget, Category } from '../types/database';
import { formatNumberWithDots, parseRawNumber } from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { NeoButton, NeoCard, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';
import { DatePickerField, DatePickerModal, formatDateDDMMYYYY } from '../components/DatePickerField';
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
  const editingCategory: Category | undefined = route.params?.category;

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
  const [isBudgetCatOpen, setIsBudgetCatOpen] = useState(false);
  const [budgetCatQuery, setBudgetCatQuery] = useState('');

  // Category
  const [catName, setCatName] = useState(editingCategory?.name || '');
  const [catType, setCatType] = useState<'expense' | 'income'>(
    (editingCategory?.type as 'expense' | 'income') || 'expense'
  );
  const [catIcon, setCatIcon] = useState(editingCategory?.icon || 'shopping-bag');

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
  const [isAssetTypeOpen, setIsAssetTypeOpen] = useState(false);
  const [isAssetDateOpen, setIsAssetDateOpen] = useState(false);

  // Shared Wallet
  const [walletName, setWalletName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  useEffect(() => {
    const titles: Record<ModuleFormMode, string> = {
      budget: editingBudget ? 'Edit Anggaran' : 'Setel Anggaran',
      category: editingCategory ? 'Edit Kategori' : 'Tambah Kategori',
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
    try {
      const now = new Date();
      if (editingBudget) {
        const { error } = await supabase
          .from('budgets')
          .update({ category_id: budgetCatId, amount_limit: limit })
          .eq('id', editingBudget.id)
          .eq('user_id', session.user.id);
        if (error) {
          AppAlert.alert('Gagal', error.message);
        } else {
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
        if (error) {
          AppAlert.alert('Gagal', error.message);
        } else {
          navigation.goBack();
          refresh();
        }
      }
    } catch (err: any) {
      AppAlert.alert('Gagal', err?.message || 'Gagal menyimpan anggaran.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCategory() {
    if (!session?.user?.id || !catName.trim()) {
      AppAlert.alert('Validasi', 'Nama kategori wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editingCategory) {
        const { error } = await supabase
          .from('categories')
          .update({
            name: catName.trim(),
            type: catType,
            icon: catIcon || (catType === 'expense' ? 'shopping-bag' : 'wallet'),
            color: catType === 'expense' ? '#F43F5E' : '#10B981',
          })
          .eq('id', editingCategory.id)
          .eq('user_id', session.user.id);
        if (error) AppAlert.alert('Gagal', error.message);
        else {
          navigation.goBack();
          refresh();
        }
      } else {
        const { error } = await supabase.from('categories').insert({
          user_id: session.user.id,
          name: catName.trim(),
          type: catType,
          icon: catIcon || (catType === 'expense' ? 'shopping-bag' : 'wallet'),
          color: catType === 'expense' ? '#F43F5E' : '#10B981',
        });
        if (error) AppAlert.alert('Gagal', error.message);
        else {
          navigation.goBack();
          refresh();
        }
      }
    } catch (err: any) {
      AppAlert.alert('Gagal', err?.message || 'Gagal menyimpan kategori.');
    } finally {
      setSaving(false);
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
      ? editingCategory
        ? 'Edit Kategori'
        : 'Tambah Kategori'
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
            contentContainerStyle={[
              styles.scrollContent,
              {
                flexGrow: 1,
                paddingTop: contentTopPadding,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
        <NeoCard
          bg={colors.navBg}
          style={{ borderColor: colors.navBorder, padding: 0, overflow: 'hidden' }}
        >
          {mode === 'budget' ? (
            <>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsBudgetCatOpen((p) => !p)}
                style={[
                  styles.budgetRow,
                  {
                    borderBottomColor: colors.divider,
                    paddingHorizontal: 16,
                  },
                ]}
              >
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>
                  Kategori
                </Text>
                <View style={styles.budgetPickerRight}>
                  {(() => {
                    const selCat = expenseCats.find((c) => c.id === budgetCatId);
                    return (
                      <>
                        {selCat ? getCategoryIconComponent(selCat.icon, 14, colors.text) : null}
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.budgetPickerVal,
                            { color: selCat ? colors.text : colors.placeholder },
                          ]}
                        >
                          {selCat ? selCat.name : 'Pilih kategori...'}
                        </Text>
                      </>
                    );
                  })()}
                  <ChevronRight
                    size={15}
                    color={colors.textMuted}
                    strokeWidth={2.2}
                    style={{ transform: [{ rotate: isBudgetCatOpen ? '90deg' : '0deg' }] }}
                  />
                </View>
              </TouchableOpacity>

              {isBudgetCatOpen ? (
                <View
                  style={{
                    backgroundColor: colors.surfaceSubtle,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.divider,
                    paddingVertical: 4,
                  }}
                >
                  <TextInput
                    placeholder="Cari kategori..."
                    placeholderTextColor={colors.placeholder}
                    value={budgetCatQuery}
                    onChangeText={setBudgetCatQuery}
                    style={{
                      fontFamily: appFonts.medium,
                      fontSize: 13,
                      color: colors.text,
                      borderBottomColor: colors.divider,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      paddingHorizontal: 18,
                      paddingVertical: 10,
                    }}
                  />
                  {expenseCats
                    .filter((c) => c.name.toLowerCase().includes(budgetCatQuery.trim().toLowerCase()))
                    .map((c) => {
                      const active = c.id === budgetCatId;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          onPress={() => {
                            setBudgetCatId(c.id);
                            setIsBudgetCatOpen(false);
                            setBudgetCatQuery('');
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingHorizontal: 18,
                            paddingVertical: 10,
                            backgroundColor: active ? colors.primarySoft : 'transparent',
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            {getCategoryIconComponent(c.icon, 14, colors.text)}
                            <Text
                              style={{
                                fontFamily: appFonts.medium,
                                fontSize: 13,
                                fontWeight: '500',
                                color: colors.text,
                              }}
                            >
                              {c.name}
                            </Text>
                          </View>
                          {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                        </TouchableOpacity>
                      );
                    })}
                </View>
              ) : null}

              <View
                style={[
                  styles.budgetRow,
                  {
                    borderBottomWidth: 0,
                    paddingHorizontal: 16,
                  },
                ]}
              >
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>
                  Batas Anggaran
                </Text>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                  <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, color: colors.textMuted }}>Rp</Text>
                  <TextInput
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.placeholder}
                    value={budgetLimit}
                    onChangeText={(v) => setBudgetLimit(formatNumberWithDots(v))}
                    style={{
                      fontFamily: appFonts.semibold,
                      fontSize: 13.5,
                      fontWeight: '600',
                      color: colors.text,
                      textAlign: 'right',
                      minWidth: 80,
                      paddingVertical: 8,
                    }}
                  />
                </View>
              </View>
            </>
          ) : null}

          {mode === 'category' ? (
            <>
              <View style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Nama Kategori</Text>
                <TextInput
                  placeholder="Contoh: Jajan / Bonus"
                  placeholderTextColor={colors.placeholder}
                  value={catName}
                  onChangeText={setCatName}
                  style={{
                    flex: 1,
                    fontFamily: appFonts.medium,
                    fontSize: 13,
                    fontWeight: '500',
                    color: colors.text,
                    textAlign: 'right',
                    paddingVertical: 8,
                  }}
                />
              </View>
              <View style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Tipe</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(['expense', 'income'] as const).map((t) => {
                    const active = catType === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        activeOpacity={0.75}
                        onPress={() => setCatType(t)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: radius.pill,
                          borderWidth: 1,
                          backgroundColor: active
                            ? t === 'expense'
                              ? colors.expenseSoft
                              : colors.incomeSoft
                            : colors.surfaceSubtle,
                          borderColor: active
                            ? t === 'expense'
                              ? colors.expenseText
                              : colors.incomeText
                            : colors.border,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: active ? appFonts.bold : appFonts.medium,
                            fontSize: 11.5,
                            color: active
                              ? t === 'expense'
                                ? colors.expenseText
                                : colors.incomeText
                              : colors.textSecondary,
                          }}
                        >
                          {t === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
              <View style={{ padding: 16 }}>
                <Text style={[styles.iconSectionLabel, { color: colors.textSecondary, marginTop: 0 }]}>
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
              </View>
            </>
          ) : null}

          {mode === 'masterItem' ? (
            <>
              <View style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Nama Barang</Text>
                <TextInput
                  placeholder="Contoh: Cincin Emas / Sofa"
                  placeholderTextColor={colors.placeholder}
                  value={itemName}
                  onChangeText={setItemName}
                  style={{
                    flex: 1,
                    fontFamily: appFonts.medium,
                    fontSize: 13,
                    fontWeight: '500',
                    color: colors.text,
                    textAlign: 'right',
                    paddingVertical: 8,
                  }}
                />
              </View>
              <View style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Kategori</Text>
                <TextInput
                  placeholder="SESERAHAN / RUMAH"
                  placeholderTextColor={colors.placeholder}
                  value={itemCategory}
                  onChangeText={setItemCategory}
                  style={{
                    flex: 1,
                    fontFamily: appFonts.medium,
                    fontSize: 13,
                    fontWeight: '500',
                    color: colors.text,
                    textAlign: 'right',
                    paddingVertical: 8,
                  }}
                />
              </View>
              <View style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Estimasi Harga</Text>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                  <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, color: colors.textMuted }}>Rp</Text>
                  <TextInput
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.placeholder}
                    value={itemPrice}
                    onChangeText={(v) => setItemPrice(formatNumberWithDots(v))}
                    style={{
                      fontFamily: appFonts.semibold,
                      fontSize: 13.5,
                      fontWeight: '600',
                      color: colors.text,
                      textAlign: 'right',
                      minWidth: 80,
                      paddingVertical: 8,
                    }}
                  />
                </View>
              </View>
              <View style={[styles.budgetRow, { borderBottomWidth: 0, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Catatan / Link</Text>
                <TextInput
                  placeholder="Opsional"
                  placeholderTextColor={colors.placeholder}
                  value={itemNotes}
                  onChangeText={setItemNotes}
                  style={{
                    flex: 1,
                    fontFamily: appFonts.medium,
                    fontSize: 13,
                    fontWeight: '500',
                    color: colors.text,
                    textAlign: 'right',
                    paddingVertical: 8,
                  }}
                />
              </View>
            </>
          ) : null}

          {mode === 'asset' ? (
            <>
              <View style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Nama Aset</Text>
                <TextInput
                  placeholder="Contoh: Emas Antam / Motor"
                  placeholderTextColor={colors.placeholder}
                  value={assetName}
                  onChangeText={setAssetName}
                  style={{
                    flex: 1,
                    fontFamily: appFonts.medium,
                    fontSize: 13,
                    fontWeight: '500',
                    color: colors.text,
                    textAlign: 'right',
                    paddingVertical: 8,
                  }}
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsAssetTypeOpen((p) => !p)}
                style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}
              >
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Jenis Aset</Text>
                <View style={styles.budgetPickerRight}>
                  <Text numberOfLines={1} style={[styles.budgetPickerVal, { color: colors.text }]}>
                    {assetType === 'gold'
                      ? 'Emas / Logam Mulia'
                      : assetType === 'vehicle'
                      ? 'Kendaraan'
                      : assetType === 'property'
                      ? 'Properti / Tanah'
                      : assetType === 'investment'
                      ? 'Investasi'
                      : 'Lainnya'}
                  </Text>
                  <ChevronRight
                    size={15}
                    color={colors.textMuted}
                    strokeWidth={2.2}
                    style={{ transform: [{ rotate: isAssetTypeOpen ? '90deg' : '0deg' }] }}
                  />
                </View>
              </TouchableOpacity>

              {isAssetTypeOpen ? (
                <View
                  style={{
                    backgroundColor: colors.surfaceSubtle,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.divider,
                    paddingVertical: 4,
                  }}
                >
                  {(
                    [
                      { value: 'gold', label: 'Emas / Logam Mulia' },
                      { value: 'vehicle', label: 'Kendaraan' },
                      { value: 'property', label: 'Properti / Tanah' },
                      { value: 'investment', label: 'Investasi' },
                      { value: 'other', label: 'Lainnya' },
                    ] as const
                  ).map((opt) => {
                    const active = assetType === opt.value;
                    return (
                      <TouchableOpacity
                        key={opt.value}
                        onPress={() => {
                          setAssetType(opt.value);
                          setIsAssetTypeOpen(false);
                        }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingHorizontal: 18,
                          paddingVertical: 10,
                          backgroundColor: active ? colors.primarySoft : 'transparent',
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: appFonts.medium,
                            fontSize: 13,
                            fontWeight: '500',
                            color: colors.text,
                          }}
                        >
                          {opt.label}
                        </Text>
                        {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}

              <View style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Nilai Taksiran</Text>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                  <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, color: colors.textMuted }}>Rp</Text>
                  <TextInput
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.placeholder}
                    value={assetValue}
                    onChangeText={(v) => setAssetValue(formatNumberWithDots(v))}
                    style={{
                      fontFamily: appFonts.semibold,
                      fontSize: 13.5,
                      fontWeight: '600',
                      color: colors.text,
                      textAlign: 'right',
                      minWidth: 80,
                      paddingVertical: 8,
                    }}
                  />
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsAssetDateOpen(true)}
                style={[styles.budgetRow, { borderBottomColor: colors.divider, paddingHorizontal: 16 }]}
              >
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Tanggal Perolehan</Text>
                <View style={styles.budgetPickerRight}>
                  <Text
                    style={[
                      styles.budgetPickerVal,
                      { color: assetDate ? colors.text : colors.placeholder },
                    ]}
                  >
                    {assetDate ? formatDateDDMMYYYY(assetDate) : 'Pilih tanggal'}
                  </Text>
                  <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
                </View>
              </TouchableOpacity>
              <DatePickerModal
                visible={isAssetDateOpen}
                value={assetDate || new Date().toISOString().slice(0, 10)}
                onSelect={(v) => {
                  setAssetDate(v);
                  setIsAssetDateOpen(false);
                }}
                onClose={() => setIsAssetDateOpen(false)}
                title="Pilih Tanggal Perolehan"
              />

              <View style={[styles.budgetRow, { borderBottomWidth: 0, paddingHorizontal: 16 }]}>
                <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Catatan</Text>
                <TextInput
                  placeholder="Opsional"
                  placeholderTextColor={colors.placeholder}
                  value={assetNotes}
                  onChangeText={setAssetNotes}
                  style={{
                    flex: 1,
                    fontFamily: appFonts.medium,
                    fontSize: 13,
                    fontWeight: '500',
                    color: colors.text,
                    textAlign: 'right',
                    paddingVertical: 8,
                  }}
                />
              </View>
            </>
          ) : null}

          {mode === 'sharedCreate' ? (
            <View style={[styles.budgetRow, { borderBottomWidth: 0, paddingHorizontal: 16 }]}>
              <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Nama Dompet</Text>
              <TextInput
                placeholder="Kas Keluarga / Patungan"
                placeholderTextColor={colors.placeholder}
                value={walletName}
                onChangeText={setWalletName}
                style={{
                  flex: 1,
                  fontFamily: appFonts.medium,
                  fontSize: 13,
                  fontWeight: '500',
                  color: colors.text,
                  textAlign: 'right',
                  paddingVertical: 8,
                }}
              />
            </View>
          ) : null}

          {mode === 'sharedJoin' ? (
            <View style={[styles.budgetRow, { borderBottomWidth: 0, paddingHorizontal: 16 }]}>
              <Text style={[styles.budgetRowLabel, { color: colors.textSecondary }]}>Kode Undangan</Text>
              <TextInput
                placeholder="DPKU-123456"
                placeholderTextColor={colors.placeholder}
                autoCapitalize="characters"
                value={inviteCode}
                onChangeText={setInviteCode}
                style={{
                  flex: 1,
                  fontFamily: appFonts.semibold,
                  fontSize: 13,
                  fontWeight: '600',
                  color: colors.text,
                  textAlign: 'right',
                  paddingVertical: 8,
                }}
              />
            </View>
          ) : null}
        </NeoCard>

        <View style={{ flex: 1 }} />
        <View style={[styles.footerRow, { marginTop: 18, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <NeoButton
            title="Batal"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={{ flex: 1, borderRadius: radius.pill }}
          />
          <NeoButton
            title={
              mode === 'sharedCreate'
                ? 'Buat Dompet'
                : mode === 'sharedJoin'
                ? 'Gabung'
                : 'Simpan'
            }
            variant="primary"
            onPress={
              mode === 'budget'
                ? handleSaveBudget
                : mode === 'category'
                ? handleSaveCategory
                : mode === 'masterItem'
                ? handleSaveMasterItem
                : mode === 'asset'
                ? handleSaveAsset
                : mode === 'sharedCreate'
                ? handleCreateWallet
                : handleJoinWallet
            }
            loading={saving}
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
  scrollContent: { padding: 16, paddingBottom: 36 },
  footerRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 50,
    borderBottomWidth: 1,
    gap: 12,
  },
  budgetRowLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 13,
    fontWeight: '600',
    minWidth: 92,
  },
  budgetPickerRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  budgetPickerVal: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'right',
    flexShrink: 1,
  },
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
