import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Moon,
  Sun,
  Check,
  ChevronRight,
  Globe,
  Info,
  User,
  Eye,
  EyeOff,
  Mail,
  Banknote,
} from 'lucide-react-native';
import { AppAlert } from '../context/DialogContext';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import { appFonts, radius } from '../theme/glass';
import { NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';

const LANGUAGE_KEY = 'dompetku_language';

export const SettingsScreen: React.FC = () => {
  const { session, logout, refresh, isBalanceHidden, toggleBalanceHidden } = useAppData();
  const { mode, setThemeMode, theme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const initialName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.user_metadata?.name ||
    session?.user?.email?.split('@')[0] ||
    '';

  const [fullName, setFullName] = useState(initialName);
  const [isEditingName, setIsEditingName] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'theme' | 'language' | null>(null);
  const [changelogOpen, setChangelogOpen] = useState(false);

  const changelogItems =
    language === 'en'
      ? [
          'Easier transfers (swap, all balance, admin fee)',
          'Account detail with this month transactions',
          'Search inside dropdowns',
          'Month picker on Home',
          'ID / EN language switch',
          'Edit category icons',
          'Open links in item catalog',
          'Cleaner plain background',
        ]
      : [
          'Transfer lebih simpel (swap, semua saldo, biaya admin)',
          'Cek transaksi bulanan langsung dari kartu rekening',
          'Search di dalam dropdown',
          'Pilih bulan di Beranda',
          'Ganti bahasa (ID / EN)',
          'Bisa edit ikon kategori',
          'Bisa buka link di Master Barang',
          'Tampilan lebih bersih',
        ];

  async function handleSelectLanguage(lang: 'id' | 'en') {
    setOpenDropdown(null);
    await setLanguage(lang);
  }

  async function handleSaveName() {
    const trimmed = fullName.trim();
    if (!trimmed) {
      AppAlert.alert(t('validation'), t('profileEmptyError'));
      return;
    }
    setSavingName(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: trimmed },
      });
      if (error) {
        AppAlert.alert(t('failed'), error.message);
      } else {
        setIsEditingName(false);
        AppAlert.alert(t('success'), t('profileUpdated'));
        await refresh();
      }
    } catch (err: any) {
      AppAlert.alert(t('failed'), err?.message || t('profileUpdateFailed'));
    } finally {
      setSavingName(false);
    }
  }

  return (
    <ScreenHeaderShell
      blurKey="Settings"
      title={t('settingsTitle')}
      subtitle={t('settingsSubtitle')}
    >
      {(contentTopPadding) => (
        <>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            padding: 16,
            paddingTop: contentTopPadding,
            paddingBottom: Math.max(insets.bottom + 24, 32),
            gap: 14,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Card 1: Tema, Bahasa & Privasi */}
          <NeoCard style={{ padding: 0, overflow: 'hidden' }}>
            {/* Sembunyikan Saldo / Last row in Card 1? Split before Nama Profil */}
            {/* Tema Dropdown */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setOpenDropdown((p) => (p === 'theme' ? null : 'theme'))}
              style={[styles.groupRow, { borderBottomColor: colors.divider }]}
            >
              <View style={styles.rowLeft}>
                {mode === 'dark' ? (
                  <Moon size={15} color={colors.textSecondary} strokeWidth={2.2} />
                ) : (
                  <Sun size={15} color={colors.textSecondary} strokeWidth={2.2} />
                )}
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('theme')}</Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={[styles.rowValue, { color: colors.text }]}>
                  {mode === 'dark' ? t('darkMode') : t('lightMode')}
                </Text>
                <ChevronRight
                  size={15}
                  color={colors.textMuted}
                  strokeWidth={2.2}
                  style={{ transform: [{ rotate: openDropdown === 'theme' ? '90deg' : '0deg' }] }}
                />
              </View>
            </TouchableOpacity>
            {openDropdown === 'theme' ? (
              <View
                style={{
                  backgroundColor: colors.surfaceSubtle,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.divider,
                  paddingVertical: 4,
                }}
              >
                {(
                  [
                    { key: 'dark', label: t('darkMode'), icon: Moon },
                    { key: 'light', label: t('lightMode'), icon: Sun },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = mode === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => {
                        setThemeMode(opt.key);
                        setOpenDropdown(null);
                      }}
                      style={[
                        styles.dropdownOption,
                        active && { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Icon size={14} color={colors.text} strokeWidth={2.2} />
                        <Text style={[styles.dropdownOptionText, { color: colors.text }]}>
                          {opt.label}
                        </Text>
                      </View>
                      {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}

          </NeoCard>

          {/* Card 2: Profil */}
          <NeoCard style={{ padding: 0, overflow: 'hidden' }}>
            {/* Nama Profil (tap to edit) */}
            <TouchableOpacity
              activeOpacity={isEditingName ? 1 : 0.7}
              onPress={() => {
                if (!isEditingName) {
                  setFullName(initialName);
                  setIsEditingName(true);
                }
              }}
              style={[styles.groupRow, { borderBottomColor: colors.divider }]}
            >
              <View style={styles.rowLeft}>
                <User size={15} color={colors.textSecondary} strokeWidth={2.2} />
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('profileName')}</Text>
              </View>
              {isEditingName ? (
                <TextInput
                  autoFocus
                  placeholder={t('profilePlaceholder')}
                  placeholderTextColor={colors.placeholder}
                  value={fullName}
                  onChangeText={setFullName}
                  style={[styles.rowInput, { color: colors.text }]}
                />
              ) : (
                <View style={styles.rowRight}>
                  <Text style={[styles.rowValue, { color: colors.text }]} numberOfLines={1}>
                    {initialName || '-'}
                  </Text>
                  <Text style={{ fontFamily: appFonts.bold, fontSize: 11.5, color: colors.primary }}>
                    {t('edit')}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            {isEditingName ? (
              <View
                style={{
                  flexDirection: 'row',
                  gap: 8,
                  padding: 12,
                  backgroundColor: colors.surfaceSubtle,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.divider,
                }}
              >
                <NeoButton
                  title={t('cancel')}
                  variant="secondary"
                  compact
                  onPress={() => {
                    setFullName(initialName);
                    setIsEditingName(false);
                  }}
                  style={{ flex: 1, borderRadius: radius.pill }}
                />
                <NeoButton
                  title={t('save')}
                  variant="primary"
                  compact
                  loading={savingName}
                  onPress={handleSaveName}
                  style={{ flex: 1.3, borderRadius: radius.pill }}
                />
              </View>
            ) : null}

            {/* Email */}
            <View style={[styles.groupRow, { borderBottomColor: colors.divider }]}>
              <View style={styles.rowLeft}>
                <Mail size={15} color={colors.textSecondary} strokeWidth={2.2} />
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Email</Text>
              </View>
              <Text style={[styles.rowValue, { color: colors.textMuted }]} numberOfLines={1}>
                {session?.user?.email || '-'}
              </Text>
            </View>

            {/* Mata Uang */}
            <View style={[styles.groupRow, { borderBottomWidth: 0 }]}>
              <View style={styles.rowLeft}>
                <Banknote size={15} color={colors.textSecondary} strokeWidth={2.2} />
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('currency')}</Text>
              </View>
              <Text style={[styles.rowValue, { color: colors.text }]}>
                Rupiah (IDR)
              </Text>
            </View>
          </NeoCard>

          {/* Card 3: Bahasa & Privasi */}
          <NeoCard style={{ padding: 0, overflow: 'hidden' }}>
            {/* Bahasa Dropdown */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setOpenDropdown((p) => (p === 'language' ? null : 'language'))}
              style={[styles.groupRow, { borderBottomColor: colors.divider }]}
            >
              <View style={styles.rowLeft}>
                <Globe size={15} color={colors.textSecondary} strokeWidth={2.2} />
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('language')}</Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={[styles.rowValue, { color: colors.text }]}>
                  {language === 'id' ? 'Indonesia' : 'English'}
                </Text>
                <ChevronRight
                  size={15}
                  color={colors.textMuted}
                  strokeWidth={2.2}
                  style={{
                    transform: [{ rotate: openDropdown === 'language' ? '90deg' : '0deg' }],
                  }}
                />
              </View>
            </TouchableOpacity>
            {openDropdown === 'language' ? (
              <View
                style={{
                  backgroundColor: colors.surfaceSubtle,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.divider,
                  paddingVertical: 4,
                }}
              >
                {(
                  [
                    { key: 'id', label: 'Indonesia' },
                    { key: 'en', label: 'English' },
                  ] as const
                ).map((opt) => {
                  const active = language === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => handleSelectLanguage(opt.key)}
                      style={[
                        styles.dropdownOption,
                        active && { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Text style={[styles.dropdownOptionText, { color: colors.text }]}>
                        {opt.label}
                      </Text>
                      {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}

            {/* Sembunyikan Saldo */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={toggleBalanceHidden}
              style={[styles.groupRow, { borderBottomWidth: 0 }]}
            >
              <View style={styles.rowLeft}>
                {isBalanceHidden ? (
                  <EyeOff size={15} color={colors.textSecondary} strokeWidth={2.2} />
                ) : (
                  <Eye size={15} color={colors.textSecondary} strokeWidth={2.2} />
                )}
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>
                  {t('hideBalance')}
                </Text>
              </View>
              <Text
                style={[
                  styles.rowValue,
                  { color: isBalanceHidden ? colors.primary : colors.textMuted },
                ]}
              >
                {isBalanceHidden ? t('active') : t('inactive')}
              </Text>
            </TouchableOpacity>
          </NeoCard>

          {/* Card 4: Tentang Aplikasi */}
          <NeoCard style={{ padding: 0, overflow: 'hidden' }}>
            {/* Versi Aplikasi */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setChangelogOpen(true)}
              style={[styles.groupRow, { borderBottomWidth: 0 }]}
            >
              <View style={styles.rowLeft}>
                <Info size={15} color={colors.textSecondary} strokeWidth={2.2} />
                <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('appVersion')}</Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={[styles.rowValue, { color: colors.textMuted }]}>DompetKu v2.1.0</Text>
                <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
              </View>
            </TouchableOpacity>
          </NeoCard>

          <View style={{ flex: 1 }} />

          <NeoButton
            title={t('logoutFull')}
            variant="danger"
            onPress={logout}
            style={{ borderRadius: radius.pill }}
          />
        </ScrollView>

        <Modal
        visible={changelogOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setChangelogOpen(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.55)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
          onPress={() => setChangelogOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 340,
              backgroundColor: theme.isDark ? '#181A20' : '#FFFFFF',
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.navBorder,
              padding: 20,
              ...theme.cardShadow,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 14,
                marginBottom: 14,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: colors.divider,
              }}
            >
              <View>
                <Text
                  style={{
                    fontFamily: appFonts.extrabold,
                    fontSize: 16,
                    fontWeight: '800',
                    color: colors.text,
                  }}
                >
                  DompetKu
                </Text>
                <Text
                  style={{
                    fontFamily: appFonts.medium,
                    fontSize: 11.5,
                    color: colors.textMuted,
                    marginTop: 2,
                  }}
                >
                  {language === 'en' ? 'Release notes' : 'Catatan pembaruan'}
                </Text>
              </View>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: radius.pill,
                  backgroundColor: colors.primarySoft,
                  borderWidth: 1,
                  borderColor: colors.primary,
                }}
              >
                <Text
                  style={{
                    fontFamily: appFonts.bold,
                    fontSize: 11,
                    color: colors.primary,
                  }}
                >
                  v2.1.0
                </Text>
              </View>
            </View>
            <View style={{ gap: 10 }}>
              {changelogItems.map((line) => (
                <View key={line} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: colors.primary,
                      marginTop: 7,
                    }}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontFamily: appFonts.medium,
                      fontSize: 13,
                      lineHeight: 19,
                      color: colors.text,
                    }}
                  >
                    {line}
                  </Text>
                </View>
              ))}
            </View>
            <NeoButton
              title={language === 'en' ? 'Close' : 'Tutup'}
              variant="primary"
              compact
              onPress={() => setChangelogOpen(false)}
              style={{ marginTop: 18, borderRadius: radius.pill }}
            />
          </Pressable>
        </Pressable>
      </Modal>
      </>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    minHeight: 50,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  rowLabel: {
    fontFamily: appFonts.semibold,
    fontSize: 13,
    fontWeight: '600',
  },
  rowInput: {
    flex: 1,
    fontFamily: appFonts.semibold,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
    paddingVertical: 8,
  },
  rowValue: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'right',
    flexShrink: 1,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  dropdownOptionText: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
  },
});
