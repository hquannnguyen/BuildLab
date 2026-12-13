import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useI18n } from '../../src/ui/i18n';
import { Glyph, useColors } from '../../src/ui/kit';
import type { IconName } from '../../src/ui/kit';

function TabIcon({
  name,
  color,
  focused,
  pillColor,
}: {
  name: IconName;
  color: string;
  focused: boolean;
  pillColor: string;
}) {
  return (
    <View
      style={{
        width: 56,
        height: 30,
        borderRadius: 15,
        backgroundColor: focused ? pillColor : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Glyph name={name} color={color} size={22} />
    </View>
  );
}

export default function TabsLayout() {
  const c = useColors();
  const { t } = useI18n();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.line,
          borderTopWidth: 1,
          height: 70,
          paddingTop: 6,
          paddingBottom: 10,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tab.home'),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="home-variant-outline" color={color} focused={focused} pillColor={c.primarySoft} />
          ),
        }}
      />
      <Tabs.Screen
        name="catalog"
        options={{
          title: t('tab.catalog'),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="cpu-64-bit" color={color} focused={focused} pillColor={c.primarySoft} />
          ),
        }}
      />
      <Tabs.Screen
        name="builds"
        options={{
          title: t('tab.builds'),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="layers-outline" color={color} focused={focused} pillColor={c.primarySoft} />
          ),
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          title: t('tab.learn'),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="book-open-variant-outline" color={color} focused={focused} pillColor={c.primarySoft} />
          ),
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: t('tab.practice'),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="target" color={color} focused={focused} pillColor={c.primarySoft} />
          ),
        }}
      />
    </Tabs>
  );
}
