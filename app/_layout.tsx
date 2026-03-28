import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import 'react-native-reanimated';

import { DreamSoundProvider } from '@/context/dreamsound-context';
import { LanguageProvider, useLanguage } from '@/context/i18n-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

function AppShell() {
  const colorScheme = useColorScheme();
  const { isLanguageLoaded, isLanguageSelected } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    if (isLanguageLoaded && !isLanguageSelected) {
      router.replace('/language');
    }
  }, [isLanguageLoaded, isLanguageSelected]);

  return (
    <DreamSoundProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="language" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        </Stack>
        <StatusBar style="light" />
      </ThemeProvider>
    </DreamSoundProvider>
  );
}

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  return (
    <LanguageProvider>
      <AppShell />
    </LanguageProvider>
  );
}
