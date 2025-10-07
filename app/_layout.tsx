import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../utils/theme';
import { Text } from 'react-native';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.colors.surface,
          },
          headerTintColor: theme.colors.text,
          headerTitleStyle: {
            fontWeight: '700',
          },
          tabBarStyle: {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            borderTopWidth: 1,
            height: 60,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarActiveTintColor: theme.colors.accent,
          tabBarInactiveTintColor: theme.colors.textMuted,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Dashboard',
            tabBarLabel: 'Início',
          }}
        />
        <Tabs.Screen
          name="wallet"
          options={{
            title: 'Carteira',
            tabBarLabel: 'Carteira',
          }}
        />
        <Tabs.Screen
          name="trade"
          options={{
            title: 'Plano de Trade',
            tabBarLabel: 'Trade',
          }}
        />
        <Tabs.Screen
          name="chart"
          options={{
            title: 'Gráfico',
            tabBarLabel: 'Gráfico',
          }}
        />
        <Tabs.Screen
  name="dashboard"
  options={{
    title: 'Dashboard',
  }}
/>
        <Tabs.Screen
          name="history"
          options={{
            title: 'Histórico',
            tabBarLabel: 'Histórico',
          }}
        />
      </Tabs>
    </>
  );
}