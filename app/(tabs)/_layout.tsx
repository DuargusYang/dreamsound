import { Tabs } from 'expo-router';
import React from 'react';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useLanguage } from '@/context/i18n-context';

export default function TabLayout() {
  const { t } = useLanguage();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#d9d4ff',
        tabBarInactiveTintColor: '#7e87b2',
        tabBarStyle: {
          position: 'absolute',
          height: 84,
          backgroundColor: 'rgba(10,16,40,0.86)',
          borderTopColor: 'rgba(135,149,214,0.2)',
          borderTopWidth: 1,
          borderRadius: 24,
          marginHorizontal: 14,
          marginBottom: 12,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginBottom: 8,
        },
        headerShown: false,
        tabBarButton: HapticTab,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabHome'),
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: t('tabMixer'),
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="slider.horizontal.3" color={color} />,
        }}
      />
      <Tabs.Screen
        name="mixes"
        options={{
          title: t('tabMyMixes'),
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="music.note.list" color={color} />,
        }}
      />
    </Tabs>
  );
}
