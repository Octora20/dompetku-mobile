import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { appFonts, radius } from '../theme/glass';
import {
  BlurTargetView,
  GlassBackdrop,
  GlassBlurView,
  ProgressiveEdgeBlur,
} from './ui/NeoUI';

interface ScreenHeaderShellProps {
  blurKey: string;
  title: string;
  subtitle: string;
  rightElement?: React.ReactNode;
  children: (contentTopPadding: number) => React.ReactNode;
}

export const ScreenHeaderShell: React.FC<ScreenHeaderShellProps> = ({
  blurKey: _blurKey,
  title,
  subtitle,
  rightElement,
  children,
}) => {
  const navigation = useNavigation<any>();
  const { theme } = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const blurTargetRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const topHeaderHeight = insets.top + 72;

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <BlurTargetView ref={blurTargetRef} style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <GlassBackdrop />
          {children(topHeaderHeight + 16)}
        </View>
      </BlurTargetView>

      <View
        pointerEvents="box-none"
        style={[styles.topBarOverlay, { paddingTop: insets.top }]}
      >
        <ProgressiveEdgeBlur
          position="top"
          height={topHeaderHeight + 40}
          blurTarget={blurTargetRef}
        />
        <View style={styles.headerBar}>
          <View
            style={[
              styles.headerBubbleWrap,
              {
                borderColor: colors.navBorder,
                ...theme.cardShadow,
              },
            ]}
          >
            <GlassBlurView
              blurTarget={blurTargetRef}
              borderRadius={radius.pill}
              overlayColor={colors.navBg}
              style={styles.headerBubble}
            >
              {navigation.canGoBack() ? (
                <TouchableOpacity
                  onPress={() => navigation.goBack()}
                  hitSlop={8}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceSubtle,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 10,
                  }}
                >
                  <ChevronLeft size={18} color={colors.text} strokeWidth={2.4} />
                </TouchableOpacity>
              ) : null}
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
                  {title}
                </Text>
                <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              </View>
              {rightElement}
            </GlassBlurView>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topBarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  headerBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  headerBubbleWrap: {
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 8,
  },
  headerTitle: { fontFamily: appFonts.extrabold, fontSize: 16, fontWeight: '800' },
  headerSub: { fontFamily: appFonts.medium, fontSize: 11, fontWeight: '500', marginTop: 1 },
});
