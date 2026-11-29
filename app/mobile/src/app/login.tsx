import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
  Platform,
  StyleSheet,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';


import { useAuth } from '@/context/AuthContext';
import LoginError from '@/components/LoginError';

const COLORS = {
  bg: '#090E1A',
  panel: '#0F1629',
  border: '#1E2B48',
  accent: '#7E8EF7',
  danger: '#F85C70',
  text: '#FFFFFF',
  body: '#E2E8F0',
  muted: '#94A3B8',
  label: '#CBD5E1',
};

type ErrorBanner = { status: number | string; message: string };

type FieldProps = TextInputProps & {
  label: string;
  inputRef?: React.Ref<TextInput>;
  mono?: boolean;
  right?: React.ReactNode;
};

function Field({ label, inputRef, mono, right, ...inputProps }: FieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          {label} <Text style={{ color: COLORS.danger }}>*</Text>
        </Text>
        {right}
      </View>
      <TextInput
        ref={inputRef}
        placeholderTextColor="#64748B"
        selectionColor={COLORS.accent}
        style={[styles.input, mono && styles.mono]}
        {...inputProps}
      />
    </View>
  );
}

export default function LoginScreen() {
  const { login, isAuthenticated } = useAuth();
  const router = useRouter();
  // Set by the register screen after a successful sign-up.
  const { registered } = useLocalSearchParams<{ registered?: string }>();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<ErrorBanner | null>(null);
  const [registeredSuccess, setRegisteredSuccess] = useState<string | null>(null);

  const [failure, setFailure] = useState<{username: string; status: number; message: string } | null>(null);

  const passwordRef = useRef<TextInput>(null);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/');
    }
  }, [isAuthenticated]);

  // Tab screens stay mounted, so react to the param changing.
  useEffect(() => {
    if (registered) {
      setUsername(registered);
      setPassword('');
      setErrorBanner(null);
      setRegisteredSuccess(
        `Account "@${registered}" registered successfully. Enter your password below to sign in.`
      );
    }
  }, [registered]);

  const handleSubmit = async () => {
    if (loading) return;
    setErrorBanner(null);
    setRegisteredSuccess(null);

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setErrorBanner({ status: 400, message: 'Enter your username and password.' });
      return;
    }

    setLoading(true);
    try {
      await login({ username: cleanUsername, password });
      router.replace('/');
    } catch (e) {
      const err = e as { status?: number; message?: string };
      const status = err?.status ?? 401;
      const message = err?.message || 'Invalid username or password';
      if (status === 0) {
        // No response from the server (offline or timeout). That is not a failed
        // login, so stay on this screen and show the message inline.
        setErrorBanner({ status: 'Network', message });
      } else {
        setPassword('');
        setFailure({ username: cleanUsername, status, message});
      }
    } finally {
      setLoading(false);
    }
  };

  if(failure){
    return (
        <LoginError
        username={failure.username}
        status={failure.status}
        message={failure.message}
        onRetry={() => setFailure(null)}
        onRegister={() => {
            setFailure(null);
            router.replace('/Register');
        }}
        />
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.panel}>
            <View style={styles.header}>
              <Text style={styles.title}>Sign in to SpendSignal</Text>
              <Text style={styles.subtitle}>
                Enter your credentials to access your assigned portal.
              </Text>
            </View>

            {registeredSuccess && (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{registeredSuccess}</Text>
              </View>
            )}

            {errorBanner && (
              <View style={styles.errorBox} accessibilityLiveRegion="polite">
                <Text style={styles.errorTitle}>Sign-in error ({errorBanner.status})</Text>
                <Text style={styles.errorText}>{errorBanner.message}</Text>
              </View>
            )}

            <Field
              label="Username / Login"
              value={username}
              onChangeText={setUsername}
              placeholder="Enter your username"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <Field
              label="Password"
              inputRef={passwordRef}
              mono
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
              right={
                <Pressable onPress={() => setShowPassword((p) => !p)} hitSlop={12}>
                  <Text style={styles.showHide}>{showPassword ? 'Hide' : 'Show'}</Text>
                </Pressable>
              }
            />

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              style={({ pressed }) => [
                styles.primaryBtn,
                (pressed || loading) && { opacity: 0.7 },
              ]}
              accessibilityRole="button"
            >
              {loading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color={COLORS.bg} />
                  <Text style={styles.primaryBtnText}>Signing in...</Text>
                </View>
              ) : (
                <Text style={styles.primaryBtnText}>Sign in</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  panel: {
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 20,
    gap: 16,
  },
  header: {
    gap: 6,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.muted, lineHeight: 18 },

  successBox: {
    padding: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
  },
  successText: { fontSize: 13, color: '#6EE7B7', lineHeight: 18 },
  errorBox: {
    padding: 12,
    gap: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(248,92,112,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(248,92,112,0.4)',
  },
  errorTitle: { fontSize: 13, fontWeight: '600', color: COLORS.danger },
  errorText: { fontSize: 13, color: COLORS.body, lineHeight: 18 },

  field: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 13, fontWeight: '500', color: COLORS.label },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    color: COLORS.text,
    fontSize: 16,
  },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }) },
  showHide: { fontSize: 13, color: COLORS.muted },

  primaryBtn: {
    minHeight: 50,
    marginTop: 4,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.bg },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});