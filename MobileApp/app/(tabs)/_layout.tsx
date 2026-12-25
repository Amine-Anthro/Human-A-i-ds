import type { ReactNode } from 'react';
import { Tabs } from 'expo-router';
import { View, Text, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HA, haFonts } from '../../theme/ha';
import { IconHome, IconImpact, IconCauses, IconProfile } from '../../components/ha/TabIcons';

// Tab layout — styled to match the custom HATabBar in the design bundle
// (screens-app.jsx). The active indicator is a small terra bar above the icon,
// labels switch from muted brown to terra, and the bar background is the
// cream paper card color with a brown top border.
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: HA.terra,
        tabBarInactiveTintColor: HA.mu,
        tabBarStyle: {
          backgroundColor: HA.card,
          borderTopColor: HA.brown,
          borderTopWidth: 1.5,
          paddingTop: 8,
          height: 64 + insets.bottom, // sinon les libellés passent sous la barre système
          paddingBottom: insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontFamily: haFonts.body,
          letterSpacing: 0.2,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Accueil</TabLabel>,
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused}><IconHome color={color}/></TabIcon>,
        }}
      />
      <Tabs.Screen
        name="challenges"
        options={{
          title: 'Défis',
          tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Défis</TabLabel>,
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused}><IconImpact color={color}/></TabIcon>,
        }}
      />
      <Tabs.Screen
        name="ong"
        options={{
          title: 'Causes',
          tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Causes</TabLabel>,
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused}><IconCauses color={color}/></TabIcon>,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarLabel: ({ color, focused }) => <TabLabel color={color} focused={focused}>Profil</TabLabel>,
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused}><IconProfile color={color}/></TabIcon>,
        }}
      />
    </Tabs>
  );
}

// Small terra indicator bar above the active icon — design detail from
// screens-app.jsx ("on && <div style={{ position: 'absolute', top: -12, ... }}").
function TabIcon({ focused, children }: { focused: boolean; children: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      {focused && (
        <View style={{
          position: 'absolute', top: -10,
          width: 30, height: 3, borderRadius: 2,
          backgroundColor: HA.terra,
        }}/>
      )}
      {children}
    </View>
  );
}

function TabLabel({
  color, focused, children,
}: { color: ColorValue; focused: boolean; children: string }) {
  return (
    <Text style={{
      fontSize: 10.5, color,
      fontWeight: focused ? '600' : '500',
      fontFamily: haFonts.body,
    }}>{children}</Text>
  );
}
