import React, { useEffect, useState } from 'react';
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
  StyleProp,
  Platform,
} from 'react-native';
import { BlurView, BlurTargetView } from 'expo-blur';
import Svg, {
  Defs,
  RadialGradient,
  LinearGradient,
  Stop,
  Rect,
} from 'react-native-svg';
import { ChevronDown, ChevronUp, Check, Search, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { appFonts, radius } from '../../theme/glass';

export { BlurTargetView };

export const EdgeGradientFade: React.FC<{
  position: 'top' | 'bottom';
  height?: number;
}> = ({ position, height = 110 }) => {
  const { theme } = useTheme();
  const { colors, isDark } = theme;
  const bg = colors.bg;
  const gradId = position === 'top' ? 'edgeFadeTop' : 'edgeFadeBottom';
  const maxOp = isDark ? '0.78' : '0.72';
  const midOp1 = isDark ? '0.42' : '0.36';
  const midOp2 = isDark ? '0.12' : '0.10';

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        [position]: 0,
        height,
      }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            {position === 'top'
              ? [
                  <Stop key="1" offset="0%" stopColor={bg} stopOpacity={maxOp} />,
                  <Stop key="2" offset="38%" stopColor={bg} stopOpacity={midOp1} />,
                  <Stop key="3" offset="72%" stopColor={bg} stopOpacity={midOp2} />,
                  <Stop key="4" offset="100%" stopColor={bg} stopOpacity="0" />,
                ]
              : [
                  <Stop key="1" offset="0%" stopColor={bg} stopOpacity="0" />,
                  <Stop key="2" offset="28%" stopColor={bg} stopOpacity={midOp2} />,
                  <Stop key="3" offset="62%" stopColor={bg} stopOpacity={midOp1} />,
                  <Stop key="4" offset="100%" stopColor={bg} stopOpacity={maxOp} />,
                ]}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>
    </View>
  );
};

export const ProgressiveEdgeBlur: React.FC<{
  position: 'top' | 'bottom';
  height: number;
  blurTarget?: React.RefObject<React.ComponentRef<typeof View> | null>;
}> = ({ position, height }) => {
  return <EdgeGradientFade position={position} height={height} />;
};

export const GlassBlurView: React.FC<{
  blurTarget: React.RefObject<React.ComponentRef<typeof View> | null>;
  borderRadius?: number;
  intensity?: number;
  blurReductionFactor?: number;
  overlayColor?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}> = ({
  blurTarget,
  borderRadius = radius.pill,
  intensity,
  blurReductionFactor = 2.5,
  overlayColor,
  style,
  children,
}) => {
  const { theme } = useTheme();
  const targetNode = blurTarget.current;
  const [blurEnabled, setBlurEnabled] = useState(false);

  // Two-step activation for Android expo-blur:
  // 1) Let BlurView commit blurTargetId to native ExpoBlurView while blurMethod is 'none'
  // 2) Flip blurMethod 'none' -> 'dimezisBlurView' on next frame so native ExpoBlurView
  //    calls configureBlurView() + applyTint() + setBlurEnabled(true) + setBlurRadius()
  // Note: Android BlurView enforces 0 < (intensity / blurReductionFactor) <= 25.
  useEffect(() => {
    setBlurEnabled(false);
    if (!targetNode || Platform.OS !== 'android') return;
    const raf = requestAnimationFrame(() => {
      setBlurEnabled(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [targetNode]);

  const effectiveIntensity = intensity ?? theme.navBlurIntensity;
  const safeReduction =
    Platform.OS === 'android'
      ? Math.max(blurReductionFactor, effectiveIntensity / 24)
      : blurReductionFactor;

  return (
    <BlurView
      tint={theme.blurTint}
      intensity={effectiveIntensity}
      blurReductionFactor={safeReduction}
      blurMethod={Platform.OS === 'android' ? (blurEnabled ? 'dimezisBlurView' : 'none') : undefined}
      blurTarget={
        targetNode && (Platform.OS !== 'android' || blurEnabled) ? blurTarget : undefined
      }
      style={[{ borderRadius, overflow: 'hidden' }, style]}
    >
      {overlayColor ? (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: overlayColor, borderRadius }]}
        />
      ) : null}
      {children}
    </BlurView>
  );
};

export const GlassBackdrop: React.FC = () => {
  const { isDark } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="glow1" cx="50%" cy="12%" rx="65%" ry="35%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#3B82F6' : '#60A5FA'}
              stopOpacity={isDark ? '0.16' : '0.26'}
            />
            <Stop offset="100%" stopColor={isDark ? '#050507' : '#EEF2F8'} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glow2" cx="50%" cy="50%" rx="65%" ry="35%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#10B981' : '#38BDF8'}
              stopOpacity={isDark ? '0.10' : '0.22'}
            />
            <Stop offset="100%" stopColor={isDark ? '#050507' : '#EEF2F8'} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glow3" cx="50%" cy="88%" rx="65%" ry="35%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#8B5CF6' : '#A78BFA'}
              stopOpacity={isDark ? '0.12' : '0.20'}
            />
            <Stop offset="100%" stopColor={isDark ? '#050507' : '#EEF2F8'} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#glow1)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#glow2)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#glow3)" />
      </Svg>
    </View>
  );
};

export const NeoCard: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  bg?: string;
  blur?: boolean;
}> = ({ children, style, bg, blur = false }) => {
  const { theme } = useTheme();
  const { colors, cardShadow } = theme;

  const flatStyle = StyleSheet.flatten(style) || {};
  const hasCustomPadding =
    flatStyle.padding !== undefined ||
    flatStyle.paddingHorizontal !== undefined ||
    flatStyle.paddingVertical !== undefined;

  const baseStyle: ViewStyle = {
    backgroundColor: bg || colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    ...cardShadow,
  };

  if (blur) {
    const paddingStyle: ViewStyle = {
      padding: flatStyle.padding ?? 16,
      ...(flatStyle.paddingHorizontal !== undefined
        ? { paddingHorizontal: flatStyle.paddingHorizontal }
        : {}),
      ...(flatStyle.paddingVertical !== undefined
        ? { paddingVertical: flatStyle.paddingVertical }
        : {}),
      ...(flatStyle.gap !== undefined ? { gap: flatStyle.gap } : {}),
    };
    return (
      <View
        style={[
          baseStyle,
          style,
          { padding: 0, paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' },
        ]}
      >
        <BlurView
          tint={theme.blurTint}
          intensity={theme.blurIntensity}
          blurReductionFactor={4}
          style={paddingStyle}
        >
          {children}
        </BlurView>
      </View>
    );
  }

  return <View style={[baseStyle, style]}>{children}</View>;
};

export type NeoButtonVariant = 'yellow' | 'primary' | 'secondary' | 'danger';

export const NeoButton: React.FC<{
  title: string;
  onPress: () => void;
  variant?: NeoButtonVariant;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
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
  const { theme } = useTheme();
  const { colors } = theme;

  const bgMap: Record<NeoButtonVariant, string> = {
    yellow: colors.primary,
    primary: colors.primary,
    secondary: colors.surfaceElevated,
    danger: colors.dangerSoft,
  };
  const fgMap: Record<NeoButtonVariant, string> = {
    yellow: colors.primaryText,
    primary: colors.primaryText,
    secondary: colors.text,
    danger: colors.dangerText,
  };
  const borderMap: Record<NeoButtonVariant, string> = {
    yellow: 'rgba(255, 255, 255, 0.16)',
    primary: 'rgba(255, 255, 255, 0.16)',
    secondary: colors.borderStrong,
    danger: colors.danger,
  };

  return (
    <Pressable
      unstable_pressDelay={0}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: borderMap[variant],
          backgroundColor: bgMap[variant],
          opacity: disabled || loading ? 0.55 : pressed ? 0.82 : 1,
          paddingVertical: compact ? 8 : 12,
          paddingHorizontal: compact ? 12 : 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
        },
        pressed && !disabled && !loading
          ? { transform: [{ scale: 0.985 }] }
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
                fontFamily: appFonts.bold,
                fontSize: compact ? 12 : 13,
                fontWeight: '700',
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
  style?: StyleProp<ViewStyle>;
}> = ({ label, bg, color, icon, style }) => {
  const { theme } = useTheme();
  const { colors } = theme;

  return (
    <View
      style={[
        {
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 9,
          paddingVertical: 3,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          backgroundColor: bg || colors.surfaceElevated,
        },
        style,
      ]}
    >
      {icon}
      <Text
        style={{
          fontFamily: appFonts.bold,
          fontSize: 10,
          fontWeight: '700',
          color: color || colors.text,
        }}
      >
        {label}
      </Text>
    </View>
  );
};

export const NeoInput: React.FC<
  TextInputProps & {
    label?: string;
    containerStyle?: StyleProp<ViewStyle>;
    prefix?: string;
  }
> = ({ label, containerStyle, prefix, style, ...props }) => {
  const { theme } = useTheme();
  const { colors, isDark } = theme;
  const inputBg = isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(15, 23, 42, 0.045)';
  const inputBorder = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.07)';

  return (
    <View style={[{ marginBottom: 14 }, containerStyle]}>
      {label ? (
        <Text
          style={{
            fontFamily: appFonts.semibold,
            fontSize: 11,
            fontWeight: '600',
            textTransform: 'uppercase',
            color: colors.textSecondary,
            marginBottom: 6,
            letterSpacing: 0.5,
          }}
        >
          {label}
        </Text>
      ) : null}
      {prefix ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 46,
            backgroundColor: inputBg,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: inputBorder,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              height: '100%',
              paddingHorizontal: 14,
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
              borderRightWidth: 1,
              borderRightColor: inputBorder,
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                fontFamily: appFonts.bold,
                fontSize: 12,
                fontWeight: '700',
                color: colors.textSecondary,
              }}
            >
              {prefix}
            </Text>
          </View>
          <TextInput
            placeholderTextColor={colors.placeholder}
            style={[
              {
                flex: 1,
                height: '100%',
                paddingHorizontal: 14,
                fontFamily: appFonts.bold,
                fontSize: 14,
                fontWeight: '700',
                color: colors.text,
              },
              style,
            ]}
            {...props}
          />
        </View>
      ) : (
        <TextInput
          placeholderTextColor={colors.placeholder}
          style={[
            {
              height: 46,
              backgroundColor: inputBg,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: inputBorder,
              paddingHorizontal: 14,
              fontFamily: appFonts.semibold,
              fontSize: 13,
              fontWeight: '600',
              color: colors.text,
            },
            style,
          ]}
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
  containerStyle?: StyleProp<ViewStyle>;
}> = ({
  label,
  value,
  options,
  placeholder = 'Pilih opsi...',
  onSelect,
  searchable = false,
  containerStyle,
}) => {
  const { theme } = useTheme();
  const { colors, isDark } = theme;
  const triggerBg = isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(15, 23, 42, 0.045)';
  const triggerBorder = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.07)';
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
    <View style={[{ marginBottom: 14 }, containerStyle]}>
      {label ? (
        <Text
          style={{
            fontFamily: appFonts.semibold,
            fontSize: 11,
            fontWeight: '600',
            textTransform: 'uppercase',
            color: colors.textSecondary,
            marginBottom: 6,
            letterSpacing: 0.5,
          }}
        >
          {label}
        </Text>
      ) : null}
      <Pressable
        unstable_pressDelay={0}
        onPress={() => {
          setQuery('');
          setOpen((prev) => !prev);
        }}
        style={{
          height: 46,
          backgroundColor: triggerBg,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: open ? colors.primary : triggerBorder,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {selected?.icon ? (
          <View style={styles.selectedIconWrap}>{selected.icon}</View>
        ) : null}
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            fontFamily: selected ? appFonts.semibold : appFonts.medium,
            fontSize: 13,
            fontWeight: selected ? '600' : '500',
            color: selected ? colors.text : colors.placeholder,
          }}
        >
          {selected ? selected.label : placeholder}
        </Text>
        {open ? (
          <ChevronUp size={16} color={colors.textSecondary} strokeWidth={2.2} />
        ) : (
          <ChevronDown size={16} color={colors.textSecondary} strokeWidth={2.2} />
        )}
      </Pressable>

      {open ? (
        <View
          style={{
            marginTop: 8,
            backgroundColor: colors.surfaceStrong,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.borderStrong,
            overflow: 'hidden',
            ...theme.cardShadow,
          }}
        >
          {searchable ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                margin: 8,
                marginBottom: 4,
                paddingHorizontal: 10,
                height: 38,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceSubtle,
                gap: 8,
              }}
            >
              <Search size={14} color={colors.textSecondary} strokeWidth={2.2} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Cari..."
                placeholderTextColor={colors.placeholder}
                style={{
                  flex: 1,
                  fontFamily: appFonts.medium,
                  fontSize: 12,
                  fontWeight: '500',
                  color: colors.text,
                }}
              />
              {query ? (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <X size={14} color={colors.textMuted} strokeWidth={2.2} />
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
              <Text
                style={{
                  textAlign: 'center',
                  padding: 24,
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textMuted,
                }}
              >
                Tidak ada pilihan yang cocok
              </Text>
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
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 14,
                        paddingVertical: 11,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.divider,
                        gap: 10,
                      },
                      isSelected && { backgroundColor: colors.primarySoft },
                      idx === filtered.length - 1 && { borderBottomWidth: 0 },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        {item.icon ? (
                          <View
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: colors.border,
                              backgroundColor: colors.surfaceSubtle,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {item.icon}
                          </View>
                        ) : null}
                        <Text
                          style={{
                            fontFamily: appFonts.semibold,
                            fontSize: 13,
                            fontWeight: '600',
                            color: colors.text,
                          }}
                        >
                          {item.label}
                        </Text>
                        {item.badge ? (
                          <NeoBadge
                            label={item.badge}
                            bg={colors.primarySoft}
                            color={colors.primary}
                          />
                        ) : null}
                      </View>
                      {item.subtitle ? (
                        <Text
                          style={{
                            fontFamily: appFonts.regular,
                            fontSize: 11,
                            fontWeight: '500',
                            color: colors.textSecondary,
                            marginTop: 2,
                          }}
                        >
                          {item.subtitle}
                        </Text>
                      ) : null}
                    </View>
                    {isSelected ? (
                      <Check size={15} color={colors.primary} strokeWidth={2.8} />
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
  selectedIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
