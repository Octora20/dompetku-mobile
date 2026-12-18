import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  LayoutDashboard,
  ReceiptText,
  CreditCard,
  Target,
  Menu,
} from 'lucide-react-native';
import { useAppData } from '../context/AppDataContext';
import { neoColors, neoFonts } from '../theme/neo';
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
import { AccountFormScreen } from '../screens/AccountFormScreen';
import { ReconcileAccountScreen } from '../screens/ReconcileAccountScreen';
import { PlanningActionScreen } from '../screens/PlanningActionScreen';
import { ModuleFormScreen } from '../screens/ModuleFormScreen';
import { navigationRef } from './navigationRef';

const Tab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();

const MainTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      lazy: false,
      tabBarStyle: {
        backgroundColor: neoColors.card,
        borderTopWidth: 2,
        borderTopColor: neoColors.black,
        height: 64,
        paddingTop: 6,
        paddingBottom: 8,
      },
      tabBarActiveTintColor: neoColors.black,
      tabBarInactiveTintColor: neoColors.muted,
      tabBarLabelStyle: {
        fontFamily: neoFonts.black,
        fontSize: 10,
        fontWeight: '900',
      },
    }}
  >
    <Tab.Screen
      name="Beranda"
      component={DashboardScreen}
      options={{
        tabBarIcon: ({ color, size }) => (
          <LayoutDashboard size={size - 2} color={color} strokeWidth={2.5} />
        ),
      }}
    />
    <Tab.Screen
      name="Transaksi"
      component={TransactionsScreen}
      options={{
        tabBarIcon: ({ color, size }) => (
          <ReceiptText size={size - 2} color={color} strokeWidth={2.5} />
        ),
      }}
    />
    <Tab.Screen
      name="Rekening"
      component={AccountsScreen}
      options={{
        tabBarIcon: ({ color, size }) => (
          <CreditCard size={size - 2} color={color} strokeWidth={2.5} />
        ),
      }}
    />
    <Tab.Screen
      name="Rencana"
      component={PlanningScreen}
      options={{
        tabBarIcon: ({ color, size }) => (
          <Target size={size - 2} color={color} strokeWidth={2.5} />
        ),
      }}
    />
    <Tab.Screen
      name="Lainnya"
      component={MoreScreen}
      options={{
        tabBarIcon: ({ color, size }) => (
          <Menu size={size - 2} color={color} strokeWidth={2.5} />
        ),
      }}
    />
  </Tab.Navigator>
);

export const AppNavigator: React.FC = () => {
  const { session, loading } = useAppData();

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <View style={styles.loadingLogo}>
          <Text style={styles.loadingLetter}>D</Text>
        </View>
        <Text style={styles.loadingText}>MEMUAT SISTEM DOMPETKU...</Text>
      </View>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <RootStack.Navigator
        screenOptions={{
          animation: 'none',
          headerStyle: { backgroundColor: neoColors.card },
          headerTitleStyle: {
            fontFamily: neoFonts.black,
            fontWeight: '900',
            fontSize: 15,
            color: neoColors.black,
          },
          headerTintColor: neoColors.black,
          headerShadowVisible: false,
        }}
      >
        <RootStack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
          <RootStack.Screen
            name="Budgets"
            component={BudgetsScreen}
            options={{ title: 'Anggaran Bulanan' }}
          />
          <RootStack.Screen
            name="Categories"
            component={CategoriesScreen}
            options={{ title: 'Kategori Keuangan' }}
          />
          <RootStack.Screen
            name="MasterItems"
            component={MasterItemsScreen}
            options={{ title: 'Master Barang Rencana' }}
          />
          <RootStack.Screen
            name="Assets"
            component={AssetsScreen}
            options={{ title: 'Aset & Kekayaan' }}
          />
          <RootStack.Screen
            name="Business"
            component={BusinessScreen}
            options={{ title: 'Keuangan Usaha' }}
          />
          <RootStack.Screen
            name="SharedWallet"
            component={SharedWalletScreen}
            options={{ title: 'Dompet Bersama' }}
          />
          <RootStack.Screen
            name="Reports"
            component={ReportsScreen}
            options={{ title: 'Laporan & Analisis' }}
          />
          <RootStack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ title: 'Pengaturan Akun' }}
          />
          <RootStack.Screen
            name="QuickTransaction"
            component={QuickTransactionScreen}
            options={{ title: 'Catat Transaksi' }}
          />
          <RootStack.Screen
            name="EditTransaction"
            component={EditTransactionScreen}
            options={{ title: 'Edit Transaksi' }}
          />
          <RootStack.Screen
            name="AccountForm"
            component={AccountFormScreen}
            options={({ route }: any) => ({
              title: route.params?.account ? 'Edit Rekening' : 'Tambah Rekening Baru',
            })}
          />
          <RootStack.Screen
            name="ReconcileAccount"
            component={ReconcileAccountScreen}
            options={{ title: 'Rekonsiliasi Saldo' }}
          />
          <RootStack.Screen
            name="PlanningAction"
            component={PlanningActionScreen}
            options={{ title: 'Perencanaan Keuangan' }}
          />
          <RootStack.Screen
            name="ModuleForm"
            component={ModuleFormScreen}
            options={{ title: 'Formulir' }}
          />
        </RootStack.Navigator>
      </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    backgroundColor: neoColors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingLogo: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: neoColors.yellow,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRightWidth: 4,
    borderColor: neoColors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingLetter: {
    fontFamily: neoFonts.black,
    fontSize: 24,
    fontWeight: '900',
    color: neoColors.black,
  },
  loadingText: {
    fontFamily: neoFonts.black,
    fontSize: 11,
    fontWeight: '900',
    color: neoColors.black,
    letterSpacing: 0.6,
  },
});
