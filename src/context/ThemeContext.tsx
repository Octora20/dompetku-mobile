import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppTheme, ThemeMode, darkTheme, lightTheme } from '../theme/glass';

const THEME_STORAGE_KEY = 'dompetku_theme_mode';

export type ViewRef = React.RefObject<React.ComponentRef<typeof View> | null>;

interface ThemeContextValue {
  mode: ThemeMode;
  theme: AppTheme;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  isThemeLoaded: boolean;
  getBlurTarget: (key: string) => ViewRef;
  registerBlurTarget: (key: string, node: React.ComponentRef<typeof View> | null) => void;
}

const emptyRef: ViewRef = { current: null };

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'dark',
  theme: darkTheme,
  isDark: true,
  setThemeMode: () => {},
  toggleTheme: () => {},
  isThemeLoaded: false,
  getBlurTarget: () => emptyRef,
  registerBlurTarget: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>('dark');
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);
  const [blurTargets, setBlurTargets] = useState<Record<string, ViewRef>>({});

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (mounted && (saved === 'dark' || saved === 'light')) {
          setMode(saved);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsThemeLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setThemeMode = (nextMode: ThemeMode) => {
    setMode(nextMode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode).catch(() => {});
  };

  const toggleTheme = () => {
    setThemeMode(mode === 'dark' ? 'light' : 'dark');
  };

  const registerBlurTarget = useCallback(
    (key: string, node: React.ComponentRef<typeof View> | null) => {
      if (!node) return;
      setBlurTargets((prev) => {
        if (prev[key]?.current === node) return prev;
        return { ...prev, [key]: { current: node } };
      });
    },
    []
  );

  const getBlurTarget = useCallback(
    (key: string): ViewRef => {
      return blurTargets[key] || emptyRef;
    },
    [blurTargets]
  );

  const value = useMemo<ThemeContextValue>(() => {
    const theme = mode === 'dark' ? darkTheme : lightTheme;
    return {
      mode,
      theme,
      isDark: mode === 'dark',
      setThemeMode,
      toggleTheme,
      isThemeLoaded,
      getBlurTarget,
      registerBlurTarget,
    };
  }, [mode, isThemeLoaded, getBlurTarget, registerBlurTarget]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
