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
import { useRouter } from 'expo-router';

// Adjust these paths to wherever your files live (e.g. '@/context/AuthContext').
import { useAuth } from '../context/AuthContext';
import { validatePasswordRules } from '../services/api';

const COLORS = {
  bg: '#090E1A',
  panel: '#0F1629',
  inset: '#0B1120',
  border: '#1E2B48',
  accent: '#7E8EF7',
  danger: '#F85C70',
  success: '#34D399',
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

function Rule({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  const color = ok ? COLORS.success : COLORS.muted;
  return (
    <View style={styles.ruleRow}>
      <Text style={{ color, fontSize: 12 }}>{ok ? '✓' : '○'}</Text>
      <Text style={{ color, fontSize: 12, flex: 1 }}>{children}</Text>
    </View>
  );
}

export default function RegisterScreen() {
  const { register, isAuthenticated } = useAuth();
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<ErrorBanner | null>(null);

  const lastNameRef = useRef<TextInput>(null);
  const usernameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated]);

  const passwordCheck = validatePasswordRules(password);

  const handleSubmit = async () => {
    if (loading) return;
    setErrorBanner(null);

    const cleanUsername = username.trim();

    // Fields that were marked `required` in the web form
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !cleanUsername || !password) {
      setErrorBanner({ status: 400, message: 'Fill in all required fields.' });
      return;
    }
    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      setErrorBanner({ status: 400, message: 'Username must be between 3 and 30 characters.' });
      return;
    }
    if (!passwordCheck.valid) {
      setErrorBanner({ status: 400, message: passwordCheck.error });
      return;
    }

    setLoading(true);
    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: cleanUsername,
        password,
        email: email.trim(),
      });

      // Tab screens stay mounted, so clear the form before leaving.
      setFirstName('');
      setLastName('');
      setUsername('');
      setEmail('');
      setPassword('');

      // Hand the username to the login screen, which shows the success message.
      router.replace({ pathname: '/login', params: { registered: cleanUsername } });
    } catch (e) {
      const err = e as { status?: number; message?: string };
      setErrorBanner({
        status: err?.status ?? 'Error',
        message: err?.message || 'Could not register account.',
      });
    } finally {
      setLoading(false);
    }
  };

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
              <Text style={styles.title}>Create a New Account</Text>
              <Text style={styles.subtitle}>
                Complete the fields below to register your account.
              </Text>
            </View>

            {errorBanner && (
              <View style={styles.errorBox} accessibilityLiveRegion="polite">
                <Text style={styles.errorTitle}>Registration error ({errorBanner.status})</Text>
                <Text style={styles.errorText}>{errorBanner.message}</Text>
              </View>
            )}

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Field
                  label="First name"
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="First name"
                  autoComplete="given-name"
                  textContentType="givenName"
                  returnKeyType="next"
                  onSubmitEditing={() => lastNameRef.current?.focus()}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="Last name"
                  inputRef={lastNameRef}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Last name"
                  autoComplete="family-name"
                  textContentType="familyName"
                  returnKeyType="next"
                  onSubmitEditing={() => usernameRef.current?.focus()}
                />
              </View>
            </View>

            <Field
              label="Username / Login"
              inputRef={usernameRef}
              value={username}
              onChangeText={setUsername}
              placeholder="3–30 characters"
              maxLength={30}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username-new"
              textContentType="username"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
            />

            <Field
              label="Email address"
              inputRef={emailRef}
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <Field
              label="Password"
              inputRef={passwordRef}
              mono
              value={password}
              onChangeText={setPassword}
              placeholder="Min 8 chars + 1 special character (e.g. #!@)"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
              right={
                <Pressable onPress={() => setShowPassword((p) => !p)} hitSlop={12}>
                  <Text style={styles.showHide}>{showPassword ? 'Hide' : 'Show'}</Text>
                </Pressable>
              }
            />

            <View style={styles.rules}>
              <Text style={styles.rulesTitle}>Password Requirements:</Text>
              <Rule ok={passwordCheck.minLengthOk}>At least 8 characters long</Rule>
              <Rule ok={passwordCheck.hasSpecialChar}>
                Contains at least one special character (e.g. ! @ # $ %)
              </Rule>
            </View>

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
                  <Text style={styles.primaryBtnText}>Registering account...</Text>
                </View>
              ) : (
                <Text style={styles.primaryBtnText}>Register new account</Text>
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

  row: { flexDirection: 'row', gap: 12 },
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

  rules: {
    gap: 4,
    padding: 10,
    borderRadius: 6,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rulesTitle: { fontSize: 12, fontWeight: '500', color: COLORS.muted },
  ruleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },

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