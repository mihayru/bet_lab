import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { SportsbookProvider } from '@/betting/SportsbookProvider';
import { SessionProvider, useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.accent,
    background: colors.bg,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
  },
};

/** Keeps the splash screen until the saved session is restored, so the first screen is final. */
function HideSplashWhenReady(): null {
  const { status } = useSession();
  useEffect(() => {
    if (status !== 'loading') {
      void SplashScreen.hideAsync();
    }
  }, [status]);
  return null;
}

export default function RootLayout(): ReactNode {
  return (
    <ThemeProvider value={theme}>
      <SessionProvider>
        <SportsbookProvider>
          <HideSplashWhenReady />
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.text,
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'BetLab' }} />
            <Stack.Screen name="login" options={{ title: 'Log in' }} />
            <Stack.Screen name="register" options={{ title: 'Sign up' }} />
            <Stack.Screen name="slip" options={{ title: 'Bet slip', presentation: 'modal' }} />
          </Stack>
        </SportsbookProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
