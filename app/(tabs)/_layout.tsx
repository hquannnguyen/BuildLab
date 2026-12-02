import { Tabs } from 'expo-router';
import { Glyph, useColors } from '../../src/ui/kit';

export default function TabsLayout() {
  const c = useColors();
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.primary,
    tabBarInactiveTintColor: c.muted, tabBarStyle: { backgroundColor: c.surface, borderColor: c.line },
    tabBarLabelStyle: { fontSize: 12, fontWeight: '700' }, sceneStyle: { backgroundColor: c.bg } }}>
    <Tabs.Screen name="index" options={{ title: 'Trang chính', tabBarIcon: ({ color }) => <Glyph name="view-dashboard-outline" color={color} /> }} />
    <Tabs.Screen name="catalog" options={{ title: 'Linh kiện', tabBarIcon: ({ color }) => <Glyph name="cpu-64-bit" color={color} /> }} />
    <Tabs.Screen name="builds" options={{ title: 'Cấu hình', tabBarIcon: ({ color }) => <Glyph name="layers-outline" color={color} /> }} />
    <Tabs.Screen name="practice" options={{ title: 'Luyện tập', tabBarIcon: ({ color }) => <Glyph name="clipboard-check-outline" color={color} /> }} />
  </Tabs>;
}
