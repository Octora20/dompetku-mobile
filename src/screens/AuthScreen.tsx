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
import { neoColors, neoCardStyle } from '../theme/neo';
import { NeoButton, NeoInput } from '../components/ui/NeoUI';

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
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[neoCardStyle, styles.card]}>
            <View style={styles.logoWrap}>
              <View style={styles.logoBadge}>
                <Text style={styles.logoLetter}>D</Text>
              </View>
              <Text style={styles.brandTitle}>DompetKu</Text>
              <Text style={styles.brandSub}>
                Platform Manajemen Keuangan Terpadu
              </Text>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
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
              variant="yellow"
              onPress={handleSubmit}
              loading={loading}
              disabled={googleLoading}
              style={{ marginTop: 6 }}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>ATAU</Text>
              <View style={styles.dividerLine} />
            </View>

            <NeoButton
              title="Masuk dengan Google"
              variant="secondary"
              onPress={handleGoogleLogin}
              loading={googleLoading}
              disabled={loading}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>
                {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setIsRegister((p) => !p);
                  setErrorMsg('');
                }}
              >
                <Text style={styles.switchAction}>
                  {isRegister ? ' Masuk' : ' Daftar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: neoColors.bg,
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
    marginBottom: 20,
  },
  logoBadge: {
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
    marginBottom: 10,
  },
  logoLetter: {
    fontSize: 24,
    fontWeight: '900',
    color: neoColors.black,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: neoColors.black,
    letterSpacing: -0.5,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '700',
    color: neoColors.muted,
    marginTop: 2,
  },
  errorBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: neoColors.roseBg,
    borderWidth: 2,
    borderColor: neoColors.black,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#881337',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 2,
    borderTopColor: neoColors.black,
  },
  switchLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  switchAction: {
    fontSize: 12,
    fontWeight: '900',
    color: neoColors.indigo,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
  },
  dividerLine: {
    flex: 1,
    height: 2,
    backgroundColor: neoColors.black,
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 11,
    fontWeight: '900',
    color: neoColors.muted,
    letterSpacing: 0.8,
  },
});
