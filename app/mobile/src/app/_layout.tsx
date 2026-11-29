import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme, View, ActivityIndicator } from 'react-native';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { DashboardDataProvider } from '@/context/DashboardDataContext';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';

SplashScreen.preventAutoHideAsync();

function Gate() {
  const { isReady } = useAuth();
  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#090E1A' }}>
        <ActivityIndicator color="#7E8EF7" />
      </View>
    );
  }
  return (
    <DashboardDataProvider>
      <AppTabs />
    </DashboardDataProvider>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <AuthProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <Gate />
      </ThemeProvider>
    </AuthProvider>
  );
}