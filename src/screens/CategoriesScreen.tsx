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
import { Plus, Edit3, Trash2 } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import { appFonts, radius } from '../theme/glass';
import { NeoBadge, NeoButton, NeoCard } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const CategoriesScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { session, categories, refresh, refreshing } = useAppData();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const expenseCats = categories.filter((c) => c.type === 'expense');
  const incomeCats = categories.filter((c) => c.type === 'income');

  function handleDelete(id: string, catName: string) {
    if (!session?.user?.id) return;
    AppAlert.alert('Hapus Kategori', `Hapus kategori "${catName}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('categories')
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
      blurKey="Categories"
      title={t('categoriesTitle')}
      subtitle={t('categoriesSubtitle')}
    >
      {(contentTopPadding) => (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: contentTopPadding, paddingBottom: 32, gap: 14 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
          }
        >
        <NeoButton
          title={t('addCategoryBtn')}
          variant="primary"
          icon={<Plus size={15} color="#FFF" strokeWidth={2.6} />}
          onPress={() => navigation.navigate('ModuleForm', { mode: 'category' })}
        />

        <NeoCard>
          <View style={[styles.sectionHeader, { borderBottomColor: colors.divider }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('expenseCategoriesHeading')}
            </Text>
            <NeoBadge
              label={`${expenseCats.length}`}
              bg={colors.expenseSoft}
              color={colors.expenseText}
            />
          </View>
          <View style={{ gap: 8, marginTop: 12 }}>
            {expenseCats.map((c) => (
              <View
                key={c.id}
                style={[
                  styles.catRow,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.catLeft}>
                  <View style={[styles.catIconBox, { backgroundColor: colors.expenseSoft }]}>
                    {getCategoryIconComponent(c.icon, 15, colors.expenseText)}
                  </View>
                  <Text style={[styles.catName, { color: colors.text }]}>{c.name}</Text>
                </View>
                {!c.is_system ? (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate('ModuleForm', { mode: 'category', category: c })
                      }
                      style={[
                        styles.iconBtn,
                        {
                          backgroundColor: colors.navBg,
                          borderColor: colors.navBorder,
                        },
                      ]}
                    >
                      <Edit3 size={13} color={colors.text} strokeWidth={2.2} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDelete(c.id, c.name)}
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
                ) : (
                  <NeoBadge label={t('systemBadge')} bg={colors.surfaceElevated} color={colors.textMuted} />
                )}
              </View>
            ))}
          </View>
        </NeoCard>

        <NeoCard>
          <View style={[styles.sectionHeader, { borderBottomColor: colors.divider }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('incomeCategoriesHeading')}
            </Text>
            <NeoBadge
              label={`${incomeCats.length}`}
              bg={colors.incomeSoft}
              color={colors.incomeText}
            />
          </View>
          <View style={{ gap: 8, marginTop: 12 }}>
            {incomeCats.map((c) => (
              <View
                key={c.id}
                style={[
                  styles.catRow,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.catLeft}>
                  <View style={[styles.catIconBox, { backgroundColor: colors.incomeSoft }]}>
                    {getCategoryIconComponent(c.icon, 15, colors.incomeText)}
                  </View>
                  <Text style={[styles.catName, { color: colors.text }]}>{c.name}</Text>
                </View>
                {!c.is_system ? (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate('ModuleForm', { mode: 'category', category: c })
                      }
                      style={[
                        styles.iconBtn,
                        {
                          backgroundColor: colors.navBg,
                          borderColor: colors.navBorder,
                        },
                      ]}
                    >
                      <Edit3 size={13} color={colors.text} strokeWidth={2.2} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDelete(c.id, c.name)}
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
                ) : (
                  <NeoBadge label={t('systemBadge')} bg={colors.surfaceElevated} color={colors.textMuted} />
                )}
              </View>
            ))}
          </View>
        </NeoCard>
      </ScrollView>
      )}
    </ScreenHeaderShell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  sectionTitle: { fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  catIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: { fontFamily: appFonts.semibold, fontSize: 13, fontWeight: '600' },
  iconBtn: { padding: 7, borderRadius: 10, borderWidth: 1 },
});
