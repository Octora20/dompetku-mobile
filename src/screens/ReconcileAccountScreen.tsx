import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUpRight, ArrowDownRight, HelpCircle, Eye, Check, ChevronRight } from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { AccountingEngine, ReconciliationReason } from '../lib/accounting';
import { Account } from '../types/database';
import {
  formatNumberWithDots,
  formatRupiah,
  getTodayDateStr,
  parseRawNumber,
} from '../lib/formatters';
import { appFonts, radius } from '../theme/glass';
import { DatePickerField } from '../components/DatePickerField';
import { NeoButton, NeoCard, NeoInput, NeoPickerField } from '../components/ui/NeoUI';
import { ScreenHeaderShell } from '../components/ScreenHeaderShell';
import { getCategoryIconComponent } from '../lib/categoryIcons';

export const ReconcileAccountScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const reconcileAcc: Account | undefined = route.params?.account;

  const { session, filteredAccounts, categories, isBalanceHidden, refresh } =
    useAppData();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const [actualBalanceInput, setActualBalanceInput] = useState(
    reconcileAcc ? formatNumberWithDots(reconcileAcc.current_balance) : '0'
  );
  const [reason, setReason] = useState<ReconciliationReason>('unknown_adjustment');
  const [reasonManual, setReasonManual] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [txAccountId, setTxAccountId] = useState(reconcileAcc?.id || '');
  const [txAmount, setTxAmount] = useState('');
  const [txAmountManual, setTxAmountManual] = useState(false);
  const [txDate, setTxDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');
  const [reconcileErr, setReconcileErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [openRecPicker, setOpenRecPicker] = useState<'category' | 'account' | null>(null);

  function handleActualChange(raw: string) {
    const formatted = formatNumberWithDots(raw);
    setActualBalanceInput(formatted);
    if (!reconcileAcc) return;
    const parsed = parseRawNumber(formatted);
    const diff = parsed - Number(reconcileAcc.current_balance || 0);
    if (!reasonManual) {
      if (diff < 0) setReason('forgotten_expense');
      else if (diff > 0) setReason('forgotten_income');
      else setReason('unknown_adjustment');
    }
    if (!txAmountManual) {
      setTxAmount(diff !== 0 ? formatNumberWithDots(Math.abs(diff)) : '');
    }
  }

  async function handleSubmitReconcile() {
    if (!reconcileAcc || !session?.user?.id) return;
    const parsedActual = parseRawNumber(actualBalanceInput);
    const parsedTxAmount = parseRawNumber(txAmount);
    const recorded = Number(reconcileAcc.current_balance || 0);
    const diff = parsedActual - recorded;

    if (diff === 0 && reason === 'unknown_adjustment') {
      navigation.goBack();
      return;
    }

    if (
      (reason === 'forgotten_expense' || reason === 'forgotten_income') &&
      parsedTxAmount <= 0
    ) {
      setReconcileErr('Nominal transaksi harus lebih besar dari Rp0.');
      return;
    }

    setSaving(true);
    setReconcileErr('');
    const res = await AccountingEngine.reconcileAccount({
      userId: session.user.id,
      accountId: reconcileAcc.id,
      actualBalance: parsedActual,
      recordedBalance: recorded,
      reason,
      categoryId: categoryId || undefined,
      transactionAccountId: txAccountId || reconcileAcc.id,
      transactionAmount: parsedTxAmount,
      transactionDate: txDate || getTodayDateStr(),
      description: notes,
      notes,
    });
    setSaving(false);

    if (res.success) {
      navigation.goBack();
      refresh();
    } else {
      setReconcileErr(res.message);
    }
  }

  const recordedBal = Number(reconcileAcc?.current_balance || 0);
  const parsedActual = parseRawNumber(actualBalanceInput);
  const diff = parsedActual - recordedBal;
  const hasDiff = diff !== 0;
  const isExpOrInc = reason === 'forgotten_expense' || reason === 'forgotten_income';
  const targetAcc =
    filteredAccounts.find((a) => a.id === txAccountId) || reconcileAcc;
  const parsedTxAmt = parseRawNumber(txAmount);

  let projectedBal = Number(targetAcc?.current_balance || 0);
  let balDelta = 0;
  if (reason === 'forgotten_expense') {
    balDelta = -parsedTxAmt;
    projectedBal -= parsedTxAmt;
  } else if (reason === 'forgotten_income') {
    balDelta = parsedTxAmt;
    projectedBal += parsedTxAmt;
  } else {
    balDelta = diff;
    projectedBal += diff;
  }

  return (
    <ScreenHeaderShell
      blurKey="ReconcileAccount"
      title={t('reconcileTitle')}
      subtitle={t('reconcileSubtitle')}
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
          <Text style={[styles.subHeader, { color: colors.textSecondary }]}>
            {reconcileAcc?.name} • {reconcileAcc?.bank_name}
          </Text>

          {reconcileErr ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.danger,
                },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.dangerText }]}>{reconcileErr}</Text>
            </View>
          ) : null}

          <View
            style={[
              styles.recordedBox,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={{ fontFamily: appFonts.medium, fontSize: 12, fontWeight: '500', color: colors.textSecondary }}>
              {t('recordedNow')}
            </Text>
            <Text style={{ fontFamily: appFonts.extrabold, fontSize: 16, fontWeight: '800', color: colors.text }}>
              {formatRupiah(recordedBal)}
            </Text>
          </View>

          <NeoInput
            label={t('actualBalanceLabel')}
            prefix="Rp"
            keyboardType="numeric"
            value={actualBalanceInput}
            onChangeText={handleActualChange}
          />

          <View
            style={[
              styles.diffBanner,
              {
                backgroundColor:
                  diff === 0
                    ? colors.incomeSoft
                    : diff < 0
                    ? colors.dangerSoft
                    : colors.primarySoft,
                borderColor:
                  diff === 0
                    ? colors.income
                    : diff < 0
                    ? colors.danger
                    : colors.primary,
              },
            ]}
          >
            <Text style={{ fontFamily: appFonts.bold, fontSize: 11, fontWeight: '700', color: colors.text }}>
              {t('diffLabel')}
            </Text>
            <Text style={{ fontFamily: appFonts.extrabold, fontSize: 13, fontWeight: '800', color: colors.text }}>
              {diff === 0
                ? t('matchedLabel')
                : `${diff > 0 ? '+' : '-'}${formatRupiah(Math.abs(diff))}`}
            </Text>
          </View>

          {hasDiff ? (
            <View style={{ marginTop: 14 }}>
              <Text style={[styles.sectionSubLabel, { color: colors.textMuted }]}>
                {t('reasonHeading')}
              </Text>
              {(
                [
                  {
                    key: 'forgotten_expense',
                    title: t('r1Title'),
                    desc: t('r1Desc'),
                    bg: colors.dangerSoft,
                    border: colors.danger,
                    icon: <ArrowUpRight size={14} color={colors.dangerText} strokeWidth={2.6} />,
                  },
                  {
                    key: 'forgotten_income',
                    title: t('r2Title'),
                    desc: t('r2Desc'),
                    bg: colors.incomeSoft,
                    border: colors.income,
                    icon: <ArrowDownRight size={14} color={colors.incomeText} strokeWidth={2.6} />,
                  },
                  {
                    key: 'unknown_adjustment',
                    title: t('r3Title'),
                    desc: t('r3Desc'),
                    bg: colors.warningSoft,
                    border: colors.warning,
                    icon: <HelpCircle size={14} color={colors.warningText} strokeWidth={2.4} />,
                  },
                ] as const
              ).map((opt) => {
                const selected = reason === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => {
                      setReason(opt.key);
                      setReasonManual(true);
                      setCategoryId('');
                      setReconcileErr('');
                    }}
                    style={[
                      styles.reasonCard,
                      {
                        backgroundColor: selected ? opt.bg : colors.surfaceSubtle,
                        borderColor: selected ? opt.border : colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.reasonIcon,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      {opt.icon}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.reasonTitle, { color: colors.text }]}>
                        {opt.title}
                      </Text>
                      <Text style={[styles.reasonDesc, { color: colors.textSecondary }]}>
                        {opt.desc}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              {isExpOrInc ? (
                <View
                  style={[
                    styles.detailBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setOpenRecPicker((p) => (p === 'category' ? null : 'category'))}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      minHeight: 46,
                      gap: 10,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.divider,
                      marginBottom: openRecPicker === 'category' ? 0 : 8,
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: appFonts.semibold,
                        fontSize: 13,
                        color: colors.textSecondary,
                        flexShrink: 0,
                      }}
                    >
                      {reason === 'forgotten_expense' ? t('expense') : t('income')}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'flex-end' }}>
                      <Text
                        numberOfLines={1}
                        style={{
                          fontFamily: appFonts.medium,
                          fontSize: 13,
                          color: categoryId ? colors.text : colors.placeholder,
                          textAlign: 'right',
                          flexShrink: 1,
                        }}
                      >
                        {categoryId
                          ? categories.find((c) => c.id === categoryId)?.name || t('noCategory')
                          : t('noCategory')}
                      </Text>
                      <ChevronRight
                        size={15}
                        color={colors.textMuted}
                        style={{ transform: [{ rotate: openRecPicker === 'category' ? '90deg' : '0deg' }] }}
                      />
                    </View>
                  </TouchableOpacity>
                  {openRecPicker === 'category' ? (
                    <View style={{ backgroundColor: colors.surfaceSubtle, borderBottomWidth: 1, borderBottomColor: colors.divider, marginBottom: 8, paddingVertical: 4 }}>
                      {[
                        { id: '', name: t('noCategory'), icon: undefined },
                        ...categories.filter((c) =>
                          reason === 'forgotten_expense' ? c.type === 'expense' : c.type === 'income'
                        ),
                      ].map((c) => {
                        const active = categoryId === c.id;
                        return (
                          <TouchableOpacity
                            key={c.id || 'none'}
                            onPress={() => {
                              setCategoryId(c.id);
                              setOpenRecPicker(null);
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              paddingHorizontal: 14,
                              paddingVertical: 10,
                              backgroundColor: active ? colors.primarySoft : 'transparent',
                            }}
                          >
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              {c.icon ? getCategoryIconComponent(c.icon, 14, colors.text) : null}
                              <Text style={{ fontFamily: appFonts.medium, fontSize: 13, color: colors.text }}>
                                {c.name}
                              </Text>
                            </View>
                            {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}

                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setOpenRecPicker((p) => (p === 'account' ? null : 'account'))}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      minHeight: 46,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.divider,
                      marginBottom: openRecPicker === 'account' ? 0 : 10,
                    }}
                  >
                    <Text style={{ fontFamily: appFonts.semibold, fontSize: 13, color: colors.textSecondary }}>
                      {t('accountLabel')}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'flex-end' }}>
                      <Text numberOfLines={1} style={{ fontFamily: appFonts.medium, fontSize: 13, color: colors.text }}>
                        {(() => {
                          const sel = filteredAccounts.find((a) => a.id === txAccountId);
                          return sel
                            ? `${sel.name} (${formatRupiah(Number(sel.current_balance || 0), isBalanceHidden)})`
                            : '-';
                        })()}
                      </Text>
                      <ChevronRight
                        size={15}
                        color={colors.textMuted}
                        style={{ transform: [{ rotate: openRecPicker === 'account' ? '90deg' : '0deg' }] }}
                      />
                    </View>
                  </TouchableOpacity>
                  {openRecPicker === 'account' ? (
                    <View style={{ backgroundColor: colors.surfaceSubtle, borderBottomWidth: 1, borderBottomColor: colors.divider, marginBottom: 10, paddingVertical: 4 }}>
                      {filteredAccounts.map((a) => {
                        const active = txAccountId === a.id;
                        return (
                          <TouchableOpacity
                            key={a.id}
                            onPress={() => {
                              setTxAccountId(a.id);
                              setOpenRecPicker(null);
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              paddingHorizontal: 14,
                              paddingVertical: 10,
                              backgroundColor: active ? colors.primarySoft : 'transparent',
                            }}
                          >
                            <Text style={{ fontFamily: appFonts.medium, fontSize: 13, color: colors.text }}>
                              {a.name} ({formatRupiah(Number(a.current_balance || 0), isBalanceHidden)})
                            </Text>
                            {active ? <Check size={14} color={colors.primary} strokeWidth={2.6} /> : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}
                  <NeoInput
                    label={t('txAmountLabel')}
                    prefix="Rp"
                    keyboardType="numeric"
                    value={txAmount}
                    onChangeText={(v) => {
                      setTxAmountManual(true);
                      setTxAmount(formatNumberWithDots(v));
                    }}
                  />
                  <DatePickerField
                    label={t('actualTxDate')}
                    value={txDate}
                    onChange={setTxDate}
                    placeholder="dd-mm-yyyy"
                  />
                  <NeoInput
                    label={t('descNotesLabel')}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder={t('descNotesPlaceholder')}
                    containerStyle={{ marginBottom: 0 }}
                  />
                </View>
              ) : (
                <View
                  style={[
                    styles.detailBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <DatePickerField
                    label={t('adjDateLabel')}
                    value={txDate}
                    onChange={setTxDate}
                    placeholder="dd-mm-yyyy"
                  />
                  <NeoInput
                    label={t('adjNotesLabel')}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder={t('adjNotesPlaceholder')}
                    containerStyle={{ marginBottom: 0 }}
                  />
                </View>
              )}

              <View
                style={[
                  styles.previewBox,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                  },
                ]}
              >
                <View style={styles.previewHeader}>
                  <Eye size={13} color={colors.primary} strokeWidth={2.4} />
                  <Text
                    style={[styles.previewTitle, { color: colors.primary, flex: 1, flexShrink: 1 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {t('previewImpactTitle')}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewKey, { color: colors.textSecondary }]}>
                    {t('recordType')}
                  </Text>
                  <Text style={[styles.previewVal, { color: colors.text }]}>
                    {reason === 'forgotten_expense'
                      ? 'Expense'
                      : reason === 'forgotten_income'
                      ? 'Income'
                      : 'Adjustment'}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewKey, { color: colors.textSecondary }]}>
                    {t('balanceOf')} {targetAcc?.name}:
                  </Text>
                  <Text style={[styles.previewVal, { color: colors.text }]}>
                    {formatRupiah(Number(targetAcc?.current_balance || 0))} →{' '}
                    {formatRupiah(projectedBal)}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewKey, { color: colors.textSecondary }]}>
                    Net Cash Flow:
                  </Text>
                  <Text style={[styles.previewVal, { color: colors.text }]}>
                    {reason === 'forgotten_income'
                      ? `+${formatRupiah(parsedTxAmt)}`
                      : reason === 'forgotten_expense'
                      ? `-${formatRupiah(parsedTxAmt)}`
                      : t('notAffected')}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewKey, { color: colors.textSecondary }]}>
                    {t('totalCashBalance')}
                  </Text>
                  <Text style={[styles.previewVal, { color: colors.text }]}>
                    {balDelta >= 0 ? '+' : '-'}
                    {formatRupiah(Math.abs(balDelta))}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          <View style={styles.footerRow}>
            <NeoButton
              title={t('cancel')}
              variant="secondary"
              onPress={() => navigation.goBack()}
              style={{ flex: 1 }}
            />
            <NeoButton
              title={!hasDiff && reason === 'unknown_adjustment' ? t('close') : t('save')}
              variant="primary"
              onPress={handleSubmitReconcile}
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
  subHeader: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  errorBox: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: { fontFamily: appFonts.semibold, fontSize: 12, fontWeight: '600' },
  recordedBox: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diffBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  sectionSubLabel: {
    fontFamily: appFonts.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  reasonCard: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  reasonIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonTitle: { fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700' },
  reasonDesc: { fontFamily: appFonts.regular, fontSize: 11, fontWeight: '400', marginTop: 2 },
  detailBox: {
    marginTop: 6,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  previewBox: {
    marginTop: 12,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  previewTitle: { fontFamily: appFonts.bold, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  previewKey: { fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500' },
  previewVal: { fontFamily: appFonts.bold, fontSize: 11, fontWeight: '700' },
  footerRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
});
