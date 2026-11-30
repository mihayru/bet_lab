import { Tabs } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, type ColorValue } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { colors } from '@/theme';

function tabIcon(symbol: string): (props: { color: ColorValue }) => ReactNode {
  return function TabIcon({ color }: { color: ColorValue }): ReactNode {
    return <Text style={[styles.icon, { color }]}>{symbol}</Text>;
  };
}

export default function TabsLayout(): ReactNode {
  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Events', tabBarButtonTestID: 'nav-events', tabBarIcon: tabIcon('◉') }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: 'My bets', tabBarButtonTestID: 'nav-history', tabBarIcon: tabIcon('☰') }}
      />
      <Tabs.Screen
        name="wallet"
        options={{ title: 'Wallet', tabBarButtonTestID: 'nav-wallet', tabBarIcon: tabIcon('€') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: {
    fontSize: 18,
    fontWeight: '700',
  },
});
