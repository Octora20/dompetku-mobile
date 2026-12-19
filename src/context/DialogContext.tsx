import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from './ThemeContext';
import { appFonts, radius, spacing } from '../theme/glass';

export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface DialogOptions {
  title: string;
  message?: string;
  buttons?: DialogButton[];
}

interface DialogContextValue {
  showDialog: (options: DialogOptions) => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

let globalShowDialog: ((options: DialogOptions) => void) | null = null;

/**
 * Drop-in replacement for React Native's `Alert.alert` that renders
 * a themed NeoUI modal dialog instead of the native OS alert.
 */
export const AppAlert = {
  alert(title: string, message?: string, buttons?: DialogButton[]) {
    if (globalShowDialog) {
      globalShowDialog({ title, message, buttons });
    }
  },
};

export const useDialog = () => {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used within a DialogProvider');
  }
  return ctx;
};

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme } = useTheme();
  const { colors } = theme;
  const [dialog, setDialog] = useState<DialogOptions | null>(null);

  const showDialog = useCallback((options: DialogOptions) => {
    setDialog(options);
  }, []);

  useEffect(() => {
    globalShowDialog = showDialog;
    const cardBg = theme.mode === 'light' ? '#FFFFFF' : '#1B1F30';

  return () => {
      if (globalShowDialog === showDialog) {
        globalShowDialog = null;
      }
    };
  }, [showDialog]);

  const handleClose = useCallback(() => {
    setDialog(null);
  }, []);

  const handleButtonPress = useCallback((btn: DialogButton) => {
    setDialog(null);
    if (btn.onPress) {
      btn.onPress();
    }
  }, []);

  const buttons: DialogButton[] =
    dialog?.buttons && dialog.buttons.length > 0
      ? dialog.buttons
      : [{ text: 'OK', style: 'default' }];

  const cardBg = theme.mode === 'light' ? '#FFFFFF' : '#1B1F30';

  return (
    <DialogContext.Provider value={{ showDialog }}>
      {children}
      <Modal
        visible={!!dialog}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleClose}
      >
        <Pressable
          style={[styles.backdrop, { backgroundColor: colors.modalBackdrop }]}
          onPress={handleClose}
        >
          <Pressable
            style={[
              styles.card,
              {
                backgroundColor: cardBg,
                borderColor: colors.borderStrong,
                shadowColor: colors.shadowColor,
              },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.title, { color: colors.text }]}>{dialog?.title}</Text>

            {!!dialog?.message && (
              <Text style={[styles.message, { color: colors.textSecondary }]}>
                {dialog.message}
              </Text>
            )}

            <View style={[styles.buttonRow, buttons.length === 1 && styles.buttonRowSingle]}>
              {buttons.map((btn, index) => {
                const isCancel = btn.style === 'cancel';
                const isDestructive = btn.style === 'destructive';

                const bgColor = isDestructive
                  ? colors.danger
                  : isCancel
                    ? colors.surfaceSubtle
                    : colors.primary;

                const textColor = isDestructive
                  ? '#FFFFFF'
                  : isCancel
                    ? colors.textSecondary
                    : '#FFFFFF';

                const borderColor = isCancel ? colors.border : 'transparent';

                const cardBg = theme.mode === 'light' ? '#FFFFFF' : '#1B1F30';

  return (
                  <TouchableOpacity
                    key={`${btn.text}-${index}`}
                    activeOpacity={0.8}
                    onPress={() => handleButtonPress(btn)}
                    style={[
                      styles.button,
                      buttons.length === 1 && styles.buttonSingle,
                      {
                        backgroundColor: bgColor,
                        borderColor,
                        borderWidth: isCancel ? 1 : 0,
                      },
                    ]}
                  >
                    <Text style={[styles.buttonText, { color: textColor }]} numberOfLines={1}>
                      {btn.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </DialogContext.Provider>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.xl,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  title: {
    fontFamily: appFonts.bold,
    fontSize: 16,
    marginBottom: 6,
  },
  message: {
    fontFamily: appFonts.regular,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    justifyContent: 'flex-end',
  },
  buttonRowSingle: {
    justifyContent: 'flex-end',
  },
  button: {
    flex: 1,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonSingle: {
    flex: 0,
    minWidth: 96,
  },
  buttonText: {
    fontFamily: appFonts.semibold,
    fontSize: 14,
  },
});
