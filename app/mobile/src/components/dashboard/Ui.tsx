import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  StyleSheet,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';

export const COLORS = {
  bg: '#090E1A',
  panel: '#0F1629',
  header: '#0D1426',
  inset: '#0B1120',
  card: '#11192E',
  border: '#1E2B48',
  accent: '#7E8EF7',
  danger: '#F85C70',
  success: '#34D399',
  warn: '#FBBF24',
  text: '#FFFFFF',
  body: '#CBD5E1',
  value: '#E2E8F0',
  muted: '#94A3B8',
  faint: '#64748B',
};

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace' });

/** Text with a readable default color (RN text defaults to black). */
export function Txt({
  size = 14,
  color = COLORS.value,
  weight,
  mono,
  style,
  children,
  numberOfLines,
  selectable,
}: {
  size?: number;
  color?: string;
  weight?: TextStyle['fontWeight'];
  mono?: boolean;
  style?: StyleProp<TextStyle>;
  children?: React.ReactNode;
  numberOfLines?: number;
  selectable?: boolean;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      selectable={selectable}
      style={[
        { fontSize: size, color },
        weight ? { fontWeight: weight } : null,
        mono ? { fontFamily: MONO } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Panel({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[s.panel, style]}>{children}</View>;
}

export function SectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={s.sectionHeader}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt size={15} weight="700" color={COLORS.text}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt size={12} color={COLORS.muted}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Banner({
  tone,
  children,
}: {
  tone: 'error' | 'success';
  children: React.ReactNode;
}) {
  const isError = tone === 'error';
  return (
    <View style={[s.banner, isError ? s.bannerError : s.bannerSuccess]} accessibilityLiveRegion="polite">
      <Txt size={13} color={isError ? COLORS.danger : '#6EE7B7'}>
        {children}
      </Txt>
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  small,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    variant === 'primary' ? s.btnPrimary : variant === 'danger' ? s.btnDanger : s.btnSecondary;
  const fg =
    variant === 'primary' ? COLORS.bg : variant === 'danger' ? COLORS.danger : COLORS.value;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        bg,
        (pressed || disabled) && { opacity: 0.6 },
        style,
      ]}
    >
      <Txt size={small ? 12 : 15} weight="700" color={fg}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[s.chip, selected && s.chipSelected]} accessibilityRole="button">
      <Txt size={12} color={selected ? COLORS.text : COLORS.body} weight={selected ? '600' : '400'}>
        {label}
      </Txt>
    </Pressable>
  );
}

const BADGE_TONES = {
  good: { bg: 'rgba(16,185,129,0.15)', fg: '#6EE7B7' },
  warn: { bg: 'rgba(245,158,11,0.15)', fg: '#FCD34D' },
  bad: { bg: 'rgba(248,92,112,0.15)', fg: COLORS.danger },
  info: { bg: '#16213B', fg: COLORS.value },
};

export function Badge({ label, tone }: { label: string; tone: keyof typeof BADGE_TONES }) {
  const t = BADGE_TONES[tone];
  return (
    <View style={[s.badge, { backgroundColor: t.bg }]}>
      <Txt size={11} weight="500" color={t.fg}>
        {label}
      </Txt>
    </View>
  );
}

export function Input({ mono, style, ...rest }: TextInputProps & { mono?: boolean }) {
  return (
    <TextInput
      placeholderTextColor={COLORS.faint}
      selectionColor={COLORS.accent}
      autoCapitalize="none"
      autoCorrect={false}
      style={[s.input, mono && { fontFamily: MONO }, style]}
      {...rest}
    />
  );
}

export function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Txt size={12} color={COLORS.muted}>
        {label}
        {required ? <Txt size={12} color={COLORS.danger}> *</Txt> : null}
      </Txt>
      {children}
    </View>
  );
}

export function KeyValue({
  label,
  value,
  color,
  mono,
}: {
  label: string;
  value: string;
  color?: string;
  mono?: boolean;
}) {
  return (
    <View style={s.kv}>
      <Txt size={12} color={COLORS.muted}>
        {label}
      </Txt>
      <Txt size={13} color={color} mono={mono} style={{ flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Txt>
    </View>
  );
}

const s = StyleSheet.create({
  panel: {
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 16,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  banner: { padding: 12, borderRadius: 6, borderWidth: 1 },
  bannerError: { backgroundColor: 'rgba(248,92,112,0.1)', borderColor: 'rgba(248,92,112,0.4)' },
  bannerSuccess: { backgroundColor: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.4)' },
  btn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSmall: { minHeight: 36, paddingHorizontal: 12 },
  btnPrimary: { backgroundColor: COLORS.accent },
  btnSecondary: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  btnDanger: { backgroundColor: 'rgba(248,92,112,0.15)' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  chipSelected: { backgroundColor: '#182442', borderColor: COLORS.accent },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start' },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    color: COLORS.text,
    fontSize: 15,
  },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
});