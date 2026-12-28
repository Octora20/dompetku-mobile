import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import {
  LayoutDashboard,
  ReceiptText,
  CreditCard,
  Menu,
  Plus,
  ChevronLeft,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { appFonts, radius } from '../theme/glass';
import { EdgeGradientFade, GlassBlurView, ProgressiveEdgeBlur } from '../components/ui/NeoUI';
import { AuthScreen } from '../screens/AuthScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { TransactionsScreen } from '../screens/TransactionsScreen';
import { AccountsScreen } from '../screens/AccountsScreen';
import { PlanningScreen } from '../screens/PlanningScreen';
import { BudgetsScreen } from '../screens/BudgetsScreen';
import { CategoriesScreen } from '../screens/CategoriesScreen';
import { MasterItemsScreen } from '../screens/MasterItemsScreen';
import { AssetsScreen } from '../screens/AssetsScreen';
import { BusinessScreen } from '../screens/BusinessScreen';
import { SharedWalletScreen } from '../screens/SharedWalletScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { QuickTransactionScreen } from '../screens/QuickTransactionScreen';
import { EditTransactionScreen } from '../screens/EditTransactionScreen';
import { AccountDetailScreen } from '../screens/AccountDetailScreen';
import { AccountFormScreen } from '../screens/AccountFormScreen';
import { ReconcileAccountScreen } from '../screens/ReconcileAccountScreen';
import { PlanningActionScreen } from '../screens/PlanningActionScreen';
import { ModuleFormScreen } from '../screens/ModuleFormScreen';
import { navigationRef } from './navigationRef';

const GlassStackHeader: React.FC<any> = ({ options, navigation, back }) => {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { colors } = theme;
  const title = options?.title || 'DompetKu';

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingTop: insets.top + 8,
        paddingHorizontal: 16,
        paddingBottom: 10,
      }}
    >
      <EdgeGradientFade position="top" height={insets.top + 96} />
      <BlurView
        tint={theme.blurTint}
        intensity={theme.navBlurIntensity}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: theme.isDark
            ? 'rgba(18, 19, 24, 0.92)'
            : 'rgba(255, 255, 255, 0.92)',
          borderColor: colors.navBorder,
          borderWidth: 1,
          borderRadius: radius.pill,
          overflow: 'hidden',
          paddingLeft: back ? 8 : 16,
          paddingRight: 16,
          paddingVertical: 8,
          ...theme.cardShadow,
        }}
      >
        {back ? (
          <TouchableOpacityCompat
            onPress={() => navigation.goBack()}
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
          </TouchableOpacityCompat>
        ) : null}
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            fontFamily: appFonts.extrabold,
            fontSize: 16,
            fontWeight: '800',
            color: colors.text,
          }}
        >
          {title}
        </Text>
      </BlurView>
    </View>
  );
};

const TouchableOpacityCompat = Pressable;

const Tab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();

const FloatingTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const { theme, getBlurTarget } = useTheme();
  const { openQuickTx } = useAppData();
  const { colors } = theme;
  const activeRouteName = state.routes[state.index]?.name || 'Beranda';
  const activeBlurTarget = getBlurTarget(activeRouteName);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.floatingOuter,
        { height: 150 + Math.max(insets.bottom, 12) },
      ]}
    >
      <ProgressiveEdgeBlur
        position="bottom"
        height={150 + Math.max(insets.bottom, 12)}
        blurTarget={activeBlurTarget}
      />
      <View
        pointerEvents="box-none"
        style={[
          styles.floatingBarWrap,
          { bottom: Math.max(insets.bottom, 12) },
        ]}
      >
      {/* Floating Pill Tab Bar */}
      <View
        style={[
          styles.pillContainer,
          {
            ...theme.cardShadow,
            borderColor: colors.navBorder,
            boxShadow: theme.isDark
              ? '0px 12px 32px rgba(0, 0, 0, 0.62)'
              : '0px 10px 28px rgba(15, 23, 42, 0.16)',
          },
        ]}
      >
        <GlassBlurView
          blurTarget={activeBlurTarget}
          borderRadius={radius.pill}
          overlayColor={colors.navBg}
          style={styles.pillBlur}
        >
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title !== undefined
                ? options.title
                : route.name;

            const isFocused = state.index === index;
            const color = isFocused ? colors.navActiveText : colors.navInactiveText;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                onPress={onPress}
                onLongPress={onLongPress}
                style={[
                  styles.tabItem,
                  isFocused && {
                    backgroundColor: colors.navActivePill,
                    borderWidth: 0.75,
                    borderColor: theme.isDark
                      ? 'rgba(255, 255, 255, 0.12)'
                      : 'rgba(37, 99, 235, 0.14)',
                  },
                ]}
              >
                {options.tabBarIcon
                  ? options.tabBarIcon({ focused: isFocused, color, size: 20 })
                  : null}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    {
                      color,
                      fontFamily: isFocused ? appFonts.bold : appFonts.medium,
                      fontWeight: isFocused ? '700' : '500',
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </GlassBlurView>
      </View>

      {/* Separate Circular (+) Quick Action Button */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Catat Transaksi"
        onPress={openQuickTx}
        style={({ pressed }) => [
          styles.fabWrap,
          {
            ...theme.cardShadow,
            borderColor: colors.fabBorder,
            boxShadow: theme.isDark
              ? '0px 12px 32px rgba(0, 0, 0, 0.62)'
              : '0px 10px 28px rgba(15, 23, 42, 0.16)',
          },
          pressed ? { transform: [{ scale: 0.94 }], opacity: 0.85 } : null,
        ]}
      >
        <GlassBlurView
          blurTarget={activeBlurTarget}
          borderRadius={28}
          overlayColor={colors.fabBg}
          style={styles.fabBlur}
        >
          <Plus size={24} color={colors.fabIcon} strokeWidth={2.4} />
        </GlassBlurView>
      </Pressable>
      </View>
    </View>
  );
};

const MainTabs: React.FC = () => {
  const { t } = useLanguage();
  return (
  <Tab.Navigator
    tabBar={(props) => <FloatingTabBar {...props} />}
    screenOptions={{
      headerShown: false,
      lazy: false,
    }}
  >
    <Tab.Screen
      name="Beranda"
      component={DashboardScreen}
      options={{
        tabBarLabel: t('tabHome'),
        tabBarIcon: ({ color, size }) => (
          <LayoutDashboard size={size - 1} color={color} strokeWidth={2.1} />
        ),
      }}
    />
    <Tab.Screen
      name="Transaksi"
      component={TransactionsScreen}
      options={{
        tabBarLabel: t('tabTransactions'),
        tabBarIcon: ({ color, size }) => (
          <ReceiptText size={size - 1} color={color} strokeWidth={2.1} />
        ),
      }}
    />
    <Tab.Screen
      name="Rekening"
      component={AccountsScreen}
      options={{
        tabBarLabel: t('tabAccounts'),
        tabBarIcon: ({ color, size }) => (
          <CreditCard size={size - 1} color={color} strokeWidth={2.1} />
        ),
      }}
    />
    <Tab.Screen
      name="Lainnya"
      component={MoreScreen}
      options={{
        tabBarLabel: t('tabMore'),
        tabBarIcon: ({ color, size }) => (
          <Menu size={size - 1} color={color} strokeWidth={2.1} />
        ),
      }}
    />
  </Tab.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  const { session, loading } = useAppData();
  const { theme } = useTheme();
  const { colors, isDark } = theme;

  if (loading) {
    return (
      <View style={[styles.loadingWrap, { backgroundColor: colors.bg }]}>
        <View
          style={[
            styles.loadingLogo,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <Text style={[styles.loadingLetter, { color: colors.text }]}>D</Text>
        </View>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          MEMUAT SISTEM DOMPETKU...
        </Text>
      </View>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.bg,
      card: colors.bgSecondary,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <RootStack.Navigator
        screenOptions={{
          animation: 'none',
          headerTransparent: true,
          header: (props) => <GlassStackHeader {...props} />,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <RootStack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
        <RootStack.Screen
          name="Planning"
          component={PlanningScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="Budgets"
          component={BudgetsScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="Categories"
          component={CategoriesScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="MasterItems"
          component={MasterItemsScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="Assets"
          component={AssetsScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="Business"
          component={BusinessScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="SharedWallet"
          component={SharedWalletScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="Reports"
          component={ReportsScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="QuickTransaction"
          component={QuickTransactionScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="EditTransaction"
          component={EditTransactionScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="AccountDetail"
          component={AccountDetailScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="AccountForm"
          component={AccountFormScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="ReconcileAccount"
          component={ReconcileAccountScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="PlanningAction"
          component={PlanningActionScreen}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="ModuleForm"
          component={ModuleFormScreen}
          options={{ headerShown: false }}
        />
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  floatingOuter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  floatingBarWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pillContainer: {
    flex: 1,
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pillBlur: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: radius.pill,
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
  },
  fabWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fabBlur: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  loadingLogo: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingLetter: {
    fontFamily: appFonts.extrabold,
    fontSize: 26,
    fontWeight: '800',
  },
  loadingText: {
    fontFamily: appFonts.bold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
