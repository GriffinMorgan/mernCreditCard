import React, { useCallback, useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';

import {
  fetchAdminUsers,
  createCompanyAccount,
  createAdminAccount,
  adminChangeUserPassword,
} from '@/services/api';
import { COLORS, Txt, Panel, SectionHeader, Banner, Button, Input } from './Ui';

const EMPTY_COMPANY = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  companyName: '',
  password: '',
};
const EMPTY_ADMIN = { firstName: '', lastName: '', username: '', email: '', password: '' };

export default function AdminPortal() {
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [companyForm, setCompanyForm] = useState(EMPTY_COMPANY);
  const [adminForm, setAdminForm] = useState(EMPTY_ADMIN);
  const [resetForm, setResetForm] = useState({ userId: '', password: '' });

  const loadAdminAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminUsers();
      setAdminUsers(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setError((e as Error).message || 'Could not load accounts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminAccounts();
  }, [loadAdminAccounts]);

  const allFilled = (values: Record<string, string>) =>
    Object.values(values).every((v) => v.trim() !== '');

  const handleCreateCompany = async () => {
    setError(null);
    setSuccess(null);
    if (!allFilled(companyForm)) return setError('Fill in every field to create a company account.');
    try {
      const res = await createCompanyAccount({
        ...companyForm,
        firstName: companyForm.firstName.trim(),
        lastName: companyForm.lastName.trim(),
        username: companyForm.username.trim(),
        email: companyForm.email.trim(),
        companyName: companyForm.companyName.trim(),
      });
      setSuccess(res.data?.message || 'Credit Card Company account created.');
      setCompanyForm(EMPTY_COMPANY);
      await loadAdminAccounts();
    } catch (e) {
      setError((e as Error).message || 'Failed to create company account');
    }
  };

  const handleCreateAdmin = async () => {
    setError(null);
    setSuccess(null);
    if (!allFilled(adminForm)) return setError('Fill in every field to create an admin account.');
    try {
      const res = await createAdminAccount({
        ...adminForm,
        firstName: adminForm.firstName.trim(),
        lastName: adminForm.lastName.trim(),
        username: adminForm.username.trim(),
        email: adminForm.email.trim(),
      });
      setSuccess(res.data?.message || 'Admin account created.');
      setAdminForm(EMPTY_ADMIN);
      await loadAdminAccounts();
    } catch (e) {
      setError((e as Error).message || 'Failed to create admin account');
    }
  };

  const handleResetPassword = async () => {
    setError(null);
    setSuccess(null);
    if (!resetForm.userId.trim() || !resetForm.password)
      return setError('Enter a user ID and a new password.');
    try {
      const res = await adminChangeUserPassword(resetForm.userId.trim(), resetForm.password);
      setSuccess(res.data?.message || 'Password updated successfully.');
      setResetForm({ userId: '', password: '' });
    } catch (e) {
      setError((e as Error).message || 'Failed to update password');
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <Panel>
        <SectionHeader
          title="Admin Account Management"
          subtitle="Manage Cardholder, Credit Card Company, and Admin accounts"
        />
        <Button
          small
          variant="secondary"
          label={loading ? 'Loading...' : 'Refresh Accounts'}
          onPress={loadAdminAccounts}
          style={{ alignSelf: 'flex-start' }}
        />
        {error && <Banner tone="error">{error}</Banner>}
        {success && <Banner tone="success">{success}</Banner>}
      </Panel>

      <Panel>
        <Txt size={14} weight="700" color={COLORS.text}>
          Create Credit Card Company Account
        </Txt>
        <View style={styles.twoCol}>
          <Input
            style={{ flex: 1 }}
            autoCapitalize="words"
            placeholder="First name"
            value={companyForm.firstName}
            onChangeText={(v) => setCompanyForm({ ...companyForm, firstName: v })}
          />
          <Input
            style={{ flex: 1 }}
            autoCapitalize="words"
            placeholder="Last name"
            value={companyForm.lastName}
            onChangeText={(v) => setCompanyForm({ ...companyForm, lastName: v })}
          />
        </View>
        <Input
          autoCapitalize="words"
          placeholder="Company Name (e.g. Chase, Amex)"
          value={companyForm.companyName}
          onChangeText={(v) => setCompanyForm({ ...companyForm, companyName: v })}
        />
        <Input
          placeholder="Username"
          value={companyForm.username}
          onChangeText={(v) => setCompanyForm({ ...companyForm, username: v })}
        />
        <Input
          keyboardType="email-address"
          placeholder="Email"
          value={companyForm.email}
          onChangeText={(v) => setCompanyForm({ ...companyForm, email: v })}
        />
        <Input
          mono
          secureTextEntry
          placeholder="Password (8+ chars & special char)"
          value={companyForm.password}
          onChangeText={(v) => setCompanyForm({ ...companyForm, password: v })}
        />
        <Button label="Create Company Account" onPress={handleCreateCompany} />
      </Panel>

      <Panel>
        <Txt size={14} weight="700" color={COLORS.text}>
          Create Admin Account
        </Txt>
        <View style={styles.twoCol}>
          <Input
            style={{ flex: 1 }}
            autoCapitalize="words"
            placeholder="First name"
            value={adminForm.firstName}
            onChangeText={(v) => setAdminForm({ ...adminForm, firstName: v })}
          />
          <Input
            style={{ flex: 1 }}
            autoCapitalize="words"
            placeholder="Last name"
            value={adminForm.lastName}
            onChangeText={(v) => setAdminForm({ ...adminForm, lastName: v })}
          />
        </View>
        <Input
          placeholder="Username"
          value={adminForm.username}
          onChangeText={(v) => setAdminForm({ ...adminForm, username: v })}
        />
        <Input
          keyboardType="email-address"
          placeholder="Email"
          value={adminForm.email}
          onChangeText={(v) => setAdminForm({ ...adminForm, email: v })}
        />
        <Input
          mono
          secureTextEntry
          placeholder="Password (8+ chars & special char)"
          value={adminForm.password}
          onChangeText={(v) => setAdminForm({ ...adminForm, password: v })}
        />
        <Button label="Create Admin Account" onPress={handleCreateAdmin} />
      </Panel>

      <Panel>
        <Txt size={14} weight="700" color={COLORS.text}>
          Reset User Password
        </Txt>
        <Input
          mono
          placeholder="Tap a user below or enter User ID"
          value={resetForm.userId}
          onChangeText={(v) => setResetForm({ ...resetForm, userId: v })}
        />
        <Input
          mono
          secureTextEntry
          placeholder="New Password (8+ chars & special char)"
          value={resetForm.password}
          onChangeText={(v) => setResetForm({ ...resetForm, password: v })}
        />
        <Button label="Update Password" onPress={handleResetPassword} />
      </Panel>

      {adminUsers.length > 0 && (
        <Panel>
          <SectionHeader title="Accounts" subtitle="Tap an account to fill in its ID above" />
          <View style={{ gap: 8 }}>
            {adminUsers.map((u) => (
              <Pressable
                key={u._id}
                onPress={() => setResetForm((prev) => ({ ...prev, userId: u._id }))}
                style={({ pressed }) => [styles.userRow, pressed && { opacity: 0.8 }]}
              >
                <View style={styles.spread}>
                  <Txt size={13} mono weight="600" color={COLORS.text}>
                    @{u.username}
                  </Txt>
                  <Txt size={12} mono color={COLORS.accent}>
                    {u.role}
                  </Txt>
                </View>
                <Txt size={12} color={COLORS.body}>
                  {u.firstName} {u.lastName}
                </Txt>
                <Txt size={12} color={COLORS.muted}>
                  {u.email}
                </Txt>
              </Pressable>
            ))}
          </View>
        </Panel>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  twoCol: { flexDirection: 'row', gap: 10 },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  userRow: {
    gap: 4,
    padding: 12,
    borderRadius: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});