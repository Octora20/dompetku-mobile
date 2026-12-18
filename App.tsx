import React from 'react';
import { View, Text, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
} from '@expo-google-fonts/inter';
import { AppDataProvider } from './src/context/AppDataContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { neoColors } from './src/theme/neo';

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
  });

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.body.style.fontFamily = "'Inter_400Regular', 'Inter', sans-serif";
  }

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: neoColors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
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
          }}
        >
          <Text style={{ fontSize: 24, fontWeight: '900', color: neoColors.black }}>D</Text>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppDataProvider>
        <StatusBar style="dark" />
        <AppNavigator />
      </AppDataProvider>
    </SafeAreaProvider>
  );
}
