import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TextInputProps,
  ActivityIndicator,
} from 'react-native';
import { ChevronDown, ChevronUp, Check, Search, X } from 'lucide-react-native';
import {
  neoColors,
  neoFonts,
  neoCardStyle,
  neoBtnStyle,
  neoInputStyle,
  neoBadgeStyle,
} from '../../theme/neo';

export const NeoCard: React.FC<{
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  bg?: string;
}> = ({ children, style, bg }) => {
  return (
    <View
      style={[
        neoCardStyle,
        bg ? { backgroundColor: bg } : null,
        { padding: 14 },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export type NeoButtonVariant = 'yellow' | 'primary' | 'secondary' | 'danger';

export const NeoButton: React.FC<{
  title: string;
  onPress: () => void;
  variant?: NeoButtonVariant;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  compact?: boolean;
}> = ({
  title,
  onPress,
  variant = 'yellow',
  icon,
  disabled = false,
  loading = false,
  style,
  textStyle,
  compact = false,
}) => {
  const bgMap: Record<NeoButtonVariant, string> = {
    yellow: neoColors.yellow,
    primary: neoColors.indigo,
    secondary: neoColors.card,
    danger: neoColors.roseBg,
  };
  const fgMap: Record<NeoButtonVariant, string> = {
    yellow: neoColors.black,
    primary: '#FFFFFF',
    secondary: neoColors.black,
    danger: '#881337',
  };

  return (
    <Pressable
      unstable_pressDelay={0}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        neoBtnStyle,
        {
          backgroundColor: bgMap[variant],
          opacity: disabled || loading ? 0.6 : 1,
          paddingVertical: compact ? 7 : 10,
          paddingHorizontal: compact ? 10 : 14,
        },
        pressed && !disabled && !loading
          ? { transform: [{ translateX: 1 }, { translateY: 1 }] }
          : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fgMap[variant]} />
      ) : (
        <>
          {icon}
          <Text
            style={[
              {
                color: fgMap[variant],
                fontFamily: neoFonts.black,
                fontSize: compact ? 12 : 13,
                fontWeight: '900',
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
};

export const NeoBadge: React.FC<{
  label: string;
  bg?: string;
  color?: string;
  icon?: React.ReactNode;
  style?: ViewStyle;
}> = ({ label, bg = neoColors.yellowSoft, color = neoColors.black, icon, style }) => (
  <View style={[neoBadgeStyle, { backgroundColor: bg }, style]}>
    {icon}
    <Text style={{ fontFamily: neoFonts.black, fontSize: 10, fontWeight: '900', color }}>{label}</Text>
  </View>
);

export const NeoInput: React.FC<
  TextInputProps & {
    label?: string;
    containerStyle?: ViewStyle;
    prefix?: string;
  }
> = ({ label, containerStyle, prefix, style, ...props }) => {
  return (
    <View style={[{ marginBottom: 12 }, containerStyle]}>
      {label ? (
        <Text style={styles.inputLabel}>{label}</Text>
      ) : null}
      {prefix ? (
        <View style={styles.prefixWrapper}>
          <View style={styles.prefixBox}>
            <Text style={styles.prefixText}>{prefix}</Text>
          </View>
          <TextInput
            placeholderTextColor="#94A3B8"
            style={[styles.prefixInput, style]}
            {...props}
          />
        </View>
      ) : (
        <TextInput
          placeholderTextColor="#94A3B8"
          style={[neoInputStyle, style]}
          {...props}
        />
      )}
    </View>
  );
};

export interface PickerOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
}

export const NeoPickerField: React.FC<{
  label?: string;
  value: string;
  options: PickerOption[];
  placeholder?: string;
  onSelect: (val: string) => void;
  searchable?: boolean;
  containerStyle?: ViewStyle;
}> = ({
  label,
  value,
  options,
  placeholder = 'Pilih opsi...',
  onSelect,
  searchable = false,
  containerStyle,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = options.find((o) => o.value === value);
  const filtered = options.filter((o) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      o.label.toLowerCase().includes(q) ||
      (o.subtitle && o.subtitle.toLowerCase().includes(q))
    );
  });

  return (
    <View style={[{ marginBottom: 12 }, containerStyle]}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <Pressable
        unstable_pressDelay={0}
        onPress={() => {
          setQuery('');
          setOpen((prev) => !prev);
        }}
        style={styles.pickerTrigger}
      >
        {selected?.icon ? (
          <View style={styles.selectedIconWrap}>{selected.icon}</View>
        ) : null}
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            fontSize: 13,
            fontWeight: selected ? '800' : '600',
            color: selected ? neoColors.black : '#94A3B8',
          }}
        >
          {selected ? selected.label : placeholder}
        </Text>
        {open ? (
          <ChevronUp size={16} color={neoColors.black} strokeWidth={2.5} />
        ) : (
          <ChevronDown size={16} color={neoColors.black} strokeWidth={2.5} />
        )}
      </Pressable>

      {open ? (
        <View style={styles.dropdownCard}>
          {searchable ? (
            <View style={styles.searchWrap}>
              <Search size={14} color={neoColors.black} strokeWidth={2.5} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Cari..."
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
              />
              {query ? (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <X size={14} color={neoColors.muted} strokeWidth={2.5} />
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 220 }}
          >
            {filtered.length === 0 ? (
              <Text style={styles.emptyText}>Tidak ada pilihan yang cocok</Text>
            ) : (
              filtered.map((item, idx) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    key={`${item.value}-${idx}`}
                    unstable_pressDelay={0}
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}
                    style={[
                      styles.optionRow,
                      isSelected && { backgroundColor: neoColors.yellowSoft },
                      idx === filtered.length - 1 && { borderBottomWidth: 0 },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        {item.icon ? (
                          <View style={styles.optionIconBox}>{item.icon}</View>
                        ) : null}
                        <Text style={styles.optionLabel}>{item.label}</Text>
                        {item.badge ? (
                          <NeoBadge label={item.badge} bg={neoColors.skyBg} />
                        ) : null}
                      </View>
                      {item.subtitle ? (
                        <Text style={styles.optionSub}>{item.subtitle}</Text>
                      ) : null}
                    </View>
                    {isSelected ? (
                      <Check size={15} color={neoColors.black} strokeWidth={3} />
                    ) : null}
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  inputLabel: {
    fontFamily: neoFonts.black,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    color: neoColors.black,
    marginBottom: 5,
    letterSpacing: 0.4,
  },
  prefixWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    backgroundColor: neoColors.card,
    borderRadius: 10,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderColor: neoColors.black,
    overflow: 'hidden',
  },
  prefixBox: {
    height: '100%',
    paddingHorizontal: 12,
    backgroundColor: neoColors.yellowSoft,
    borderRightWidth: 2,
    borderRightColor: neoColors.black,
    justifyContent: 'center',
  },
  prefixText: {
    fontSize: 12,
    fontWeight: '900',
    color: neoColors.black,
  },
  prefixInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '900',
    color: neoColors.black,
  },
  pickerTrigger: {
    height: 44,
    backgroundColor: neoColors.card,
    borderRadius: 10,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRightWidth: 3,
    borderColor: neoColors.black,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownCard: {
    marginTop: 6,
    backgroundColor: neoColors.card,
    borderRadius: 12,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 4,
    borderColor: neoColors.black,
    overflow: 'hidden',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 8,
    marginBottom: 4,
    paddingHorizontal: 10,
    height: 38,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: neoColors.black,
    backgroundColor: neoColors.bg,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: neoColors.black,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  selectedIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconBox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: neoColors.black,
    backgroundColor: neoColors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontFamily: neoFonts.extrabold,
    fontSize: 13,
    fontWeight: '800',
    color: neoColors.black,
  },
  optionSub: {
    fontFamily: neoFonts.semibold,
    fontSize: 11,
    fontWeight: '600',
    color: neoColors.muted,
    marginTop: 2,
  },
  emptyText: {
    textAlign: 'center',
    padding: 24,
    fontSize: 12,
    fontWeight: '700',
    color: neoColors.muted,
  },
});
