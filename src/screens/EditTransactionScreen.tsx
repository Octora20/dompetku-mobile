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
import { Transaction } from '../types/database';
import {
  formatNumberWithDots,
  getTodayDateStr,
  parseRawNumber,
} from '../lib/formatters';
import { neoColors } from '../theme/neo';
import { NeoButton, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const EditTransactionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const tx: Transaction | undefined = route.params?.tx;

  const { session, filteredAccounts, categories, refresh } = useAppData();

  const [editDesc, setEditDesc] = useState(tx?.description || '');
  const [editAmount, setEditAmount] = useState(
    tx ? formatNumberWithDots(tx.amount) : ''
  );
  const [editDate, setEditDate] = useState(
    tx?.date ? tx.date.slice(0, 10) : getTodayDateStr()
  );
  const [editCatId, setEditCatId] = useState(tx?.category_id || '');
  const [editAccId, setEditAccId] = useState(tx?.source_account_id || '');
  const [saving, setSaving] = useState(false);

  async function handleSaveEdit() {
    if (!tx || !session?.user?.id) return;
    const amt = parseRawNumber(editAmount);
    if (!editDesc.trim() || amt <= 0) {
      Alert.alert('Validasi', 'Deskripsi dan nominal harus valid.');
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from('transactions')
      .update({
        description: editDesc.trim(),
        amount: amt,
        date: editDate || getTodayDateStr(),
        category_id: editCatId || null,
        source_account_id: editAccId || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', tx.id)
      .eq('user_id', session.user.id);
    setSaving(false);

    if (error) {
      Alert.alert('Gagal', error.message);
    } else {
      navigation.goBack();
      refresh();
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
          <NeoInput label="Deskripsi" value={editDesc} onChangeText={setEditDesc} />
          <NeoInput
            label="Nominal (Rp)"
            prefix="Rp"
            keyboardType="numeric"
            value={editAmount}
            onChangeText={(v) => setEditAmount(formatNumberWithDots(v))}
          />
          <NeoInput
            label="Tanggal (YYYY-MM-DD)"
            value={editDate}
            onChangeText={setEditDate}
          />
          {tx?.type !== 'transfer' && tx?.type !== 'adjustment' ? (
            <NeoPickerField
              label="Kategori"
              value={editCatId}
              onSelect={setEditCatId}
              searchable
              options={[
                { value: '', label: 'Tanpa Kategori' },
                ...categories
                  .filter((c) => c.type === tx?.type)
                  .map((c) => ({
                    value: c.id,
                    label: c.name,
                    icon: getCategoryIconComponent(c.icon, 14),
                  })),
              ]}
            />
          ) : null}
          <NeoPickerField
            label="Rekening"
            value={editAccId}
            onSelect={setEditAccId}
            options={filteredAccounts.map((a) => ({ value: a.id, label: a.name }))}
          />

          <View style={styles.footerRow}>
            <NeoButton
              title="Batal"
              variant="secondary"
              onPress={() => navigation.goBack()}
              style={{ flex: 1 }}
            />
            <NeoButton
              title="Simpan"
              variant="yellow"
              onPress={handleSaveEdit}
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
