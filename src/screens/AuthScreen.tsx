import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from '../lib/supabase';
import { useTheme } from '../context/ThemeContext';
import { appFonts, radius } from '../theme/glass';
import { GlassBackdrop, NeoButton, NeoCard, NeoInput } from '../components/ui/NeoUI';

WebBrowser.maybeCompleteAuthSession();

function extractAuthParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const queryIndex = url.indexOf('?');
  const hashIndex = url.indexOf('#');

  const collect = (raw: string) => {
    raw.split('&').forEach((pair) => {
      if (!pair) return;
      const [k, ...rest] = pair.split('=');
      if (k) {
        params[decodeURIComponent(k)] = decodeURIComponent(rest.join('=') || '');
      }
    });
  };

  if (queryIndex !== -1) {
    const end = hashIndex !== -1 && hashIndex > queryIndex ? hashIndex : url.length;
    collect(url.slice(queryIndex + 1, end));
  }
  if (hashIndex !== -1) {
    collect(url.slice(hashIndex + 1));
  }
  return params;
}

export const AuthScreen: React.FC = () => {
  const { theme } = useTheme();
  const { colors } = theme;

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleGoogleLogin() {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      if (Platform.OS === 'web') {
        const redirectTo =
          typeof window !== 'undefined' ? window.location.origin : undefined;
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo },
        });
        if (error) throw error;
        return;
      }

      const redirectTo = makeRedirectUri({
        scheme: 'dompetku',
        path: 'auth/callback',
      });

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;
      if (!data?.url) {
        throw new Error('URL login Google tidak tersedia');
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== 'success' || !result.url) {
        return;
      }

      const params = extractAuthParams(result.url);
      if (params.error_description || params.error) {
        throw new Error(params.error_description || params.error);
      }

      if (params.code) {
        const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(
          params.code
        );
        if (exchangeErr) throw exchangeErr;
      } else if (params.access_token && params.refresh_token) {
        const { error: sessionErr } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (sessionErr) throw sessionErr;
      } else {
        throw new Error('Token sesi Google tidak ditemukan pada callback');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal masuk dengan Google');
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleSubmit() {
    if (!email.trim() || !password) {
      setErrorMsg('Email dan kata sandi wajib diisi');
      return;
    }
    setLoading(true);
    setErrorMsg('');

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() || email.trim().split('@')[0] },
          },
        });
        if (error) throw error;
        if (!data?.session) {
          const { error: loginErr } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (loginErr) throw loginErr;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Terjadi kesalahan saat masuk');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <GlassBackdrop />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <NeoCard blur style={styles.card}>
            <View style={styles.logoWrap}>
              <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.logoLetter}>D</Text>
              </View>
              <Text style={[styles.brandTitle, { color: colors.text }]}>DompetKu</Text>
              <Text style={[styles.brandSub, { color: colors.textSecondary }]}>
                Platform Manajemen Keuangan Terpadu
              </Text>
            </View>

            {errorMsg ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.danger,
                  },
                ]}
              >
                <Text style={[styles.errorText, { color: colors.dangerText }]}>{errorMsg}</Text>
              </View>
            ) : null}

            {isRegister ? (
              <NeoInput
                label="Nama Lengkap"
                placeholder="Yohan Octora"
                value={name}
                onChangeText={setName}
              />
            ) : null}

            <NeoInput
              label="Email"
              placeholder="nama@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <NeoInput
              label="Kata Sandi"
              placeholder="••••••"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <NeoButton
              title={isRegister ? 'Daftar Sekarang' : 'Masuk ke DompetKu'}
              variant="primary"
              onPress={handleSubmit}
              loading={loading}
              disabled={googleLoading}
              style={{ marginTop: 6 }}
            />

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: colors.divider }]} />
              <Text style={[styles.dividerText, { color: colors.textMuted }]}>ATAU</Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.divider }]} />
            </View>

            <NeoButton
              title="Masuk dengan Google"
              variant="secondary"
              onPress={handleGoogleLogin}
              loading={googleLoading}
              disabled={loading}
            />

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.textSecondary }]}>
                {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setIsRegister((p) => !p);
                  setErrorMsg('');
                }}
              >
                <Text style={[styles.switchAction, { color: colors.primary }]}>
                  {isRegister ? ' Masuk' : ' Daftar'}
                </Text>
              </TouchableOpacity>
            </View>
          </NeoCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    padding: 22,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoLetter: {
    fontFamily: appFonts.black,
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  brandTitle: {
    fontFamily: appFonts.black,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  brandSub: {
    fontFamily: appFonts.medium,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
  errorBox: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: {
    fontFamily: appFonts.semibold,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontFamily: appFonts.bold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  switchLabel: {
    fontFamily: appFonts.medium,
    fontSize: 13,
    fontWeight: '500',
  },
  switchAction: {
    fontFamily: appFonts.bold,
    fontSize: 13,
    fontWeight: '700',
  },
});
