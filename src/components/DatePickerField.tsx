import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { appFonts, radius } from '../theme/glass';
import { formatDate, getTodayDateStr } from '../lib/formatters';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function parseDateStr(value?: string): Date {
  if (value && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split('-').map(Number);
    if (!Number.isNaN(y) && !Number.isNaN(m) && !Number.isNaN(d)) {
      return new Date(y, m - 1, d);
    }
  }
  return new Date();
}

export function formatDateDDMMYYYY(value?: string): string {
  if (!value) return '';
  const match = value.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function toDateStr(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

interface DatePickerModalProps {
  visible: boolean;
  value: string;
  onSelect: (dateStr: string) => void;
  onClose: () => void;
  title?: string;
}

export const DatePickerModal: React.FC<DatePickerModalProps> = ({
  visible,
  value,
  onSelect,
  onClose,
  title = 'Pilih Tanggal',
}) => {
  const { theme } = useTheme();
  const { colors } = theme;
  const initialDate = useMemo(() => parseDateStr(value), [value, visible]);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  React.useEffect(() => {
    if (visible) {
      const d = parseDateStr(value);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [visible, value]);

  const todayStr = getTodayDateStr();
  const selectedStr = value ? value.slice(0, 10) : '';

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const arr: Array<{ day: number | null; dateStr: string }> = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      arr.push({ day: null, dateStr: `empty-start-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      arr.push({ day: d, dateStr: toDateStr(viewYear, viewMonth, d) });
    }
    while (arr.length % 7 !== 0) {
      arr.push({ day: null, dateStr: `empty-end-${arr.length}` });
    }
    return arr;
  }, [viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.modalCard,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.borderStrong,
              ...theme.cardShadow,
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.iconCircle,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <X size={16} color={colors.textSecondary} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <View style={styles.monthBar}>
            <TouchableOpacity
              onPress={prevMonth}
              style={[
                styles.navBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <ChevronLeft size={18} color={colors.text} strokeWidth={2.4} />
            </TouchableOpacity>
            <Text style={[styles.monthLabel, { color: colors.text }]}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </Text>
            <TouchableOpacity
              onPress={nextMonth}
              style={[
                styles.navBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <ChevronRight size={18} color={colors.text} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <View style={styles.weekRow}>
            {DAY_NAMES.map((d) => (
              <Text key={d} style={[styles.weekText, { color: colors.textMuted }]}>
                {d}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((cell) => {
              if (!cell.day) {
                return <View key={cell.dateStr} style={styles.dayCell} />;
              }
              const isSelected = cell.dateStr === selectedStr;
              const isToday = cell.dateStr === todayStr;
              return (
                <TouchableOpacity
                  key={cell.dateStr}
                  onPress={() => {
                    onSelect(cell.dateStr);
                    onClose();
                  }}
                  style={[
                    styles.dayCell,
                    isToday && !isSelected && {
                      borderWidth: 1,
                      borderColor: colors.primary,
                      backgroundColor: colors.primarySoft,
                    },
                    isSelected && {
                      backgroundColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      {
                        color: isSelected
                          ? '#FFFFFF'
                          : isToday
                          ? colors.primary
                          : colors.text,
                        fontWeight: isSelected || isToday ? '800' : '600',
                      },
                    ]}
                  >
                    {cell.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              onPress={() => {
                onSelect(todayStr);
                onClose();
              }}
              style={[
                styles.todayBtn,
                { backgroundColor: colors.primarySoft, borderColor: colors.primary },
              ]}
            >
              <Text style={[styles.todayBtnText, { color: colors.primary }]}>Hari Ini</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

interface DatePickerFieldProps {
  label?: string;
  value: string;
  onChange: (dateStr: string) => void;
  placeholder?: string;
  compact?: boolean;
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Pilih tanggal',
  compact = false,
}) => {
  const { theme } = useTheme();
  const { colors } = theme;
  const [open, setOpen] = useState(false);

  return (
    <View style={{ marginBottom: compact ? 0 : 12 }}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      ) : null}
      <TouchableOpacity
        onPress={() => setOpen(true)}
        activeOpacity={0.75}
        style={[
          styles.field,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
            minHeight: compact ? 38 : 44,
          },
        ]}
      >
        <Text
          style={[
            styles.fieldText,
            { color: value ? colors.text : colors.placeholder },
          ]}
          numberOfLines={1}
        >
          {value ? formatDateDDMMYYYY(value) : placeholder}
        </Text>
        <Calendar size={16} color={colors.textSecondary} strokeWidth={2.2} />
      </TouchableOpacity>
      <DatePickerModal
        visible={open}
        value={value}
        onSelect={onChange}
        onClose={() => setOpen(false)}
        title={label || 'Pilih Tanggal'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: { fontFamily: appFonts.extrabold, fontSize: 15, fontWeight: '800' },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: { fontFamily: appFonts.bold, fontSize: 14, fontWeight: '700' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weekText: {
    width: '14.285%',
    textAlign: 'center',
    fontFamily: appFonts.bold,
    fontSize: 11,
    fontWeight: '700',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.285%',
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontFamily: appFonts.semibold, fontSize: 13 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end' },
  todayBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  todayBtnText: { fontFamily: appFonts.bold, fontSize: 12, fontWeight: '700' },
  label: {
    fontFamily: appFonts.bold,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    gap: 8,
  },
  fieldText: { fontFamily: appFonts.semibold, fontSize: 13, fontWeight: '600', flex: 1 },
});
