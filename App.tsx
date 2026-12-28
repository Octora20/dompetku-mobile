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
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { DialogProvider } from './src/context/DialogContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { radius } from './src/theme/glass';

const AppRoot: React.FC<{ fontsLoaded: boolean }> = ({ fontsLoaded }) => {
  const { theme } = useTheme();
  const { colors } = theme;

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 58,
            height: 58,
            borderRadius: radius.lg,
            backgroundColor: colors.surfaceElevated,
            borderWidth: 1,
            borderColor: colors.borderStrong,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text }}>D</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.statusBarStyle} />
      <AppNavigator />
    </>
  );
};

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

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <DialogProvider>
            <AppDataProvider>
              <AppRoot fontsLoaded={fontsLoaded} />
            </AppDataProvider>
          </DialogProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
