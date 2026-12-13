import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgressProvider, useProgress } from '../src/data/progress';
import { FloatingChatbot } from '../src/ui/FloatingChatbot';
import { Button, Txt, useColors } from '../src/ui/kit';

function Navigation() {
  const { ready, loadError, retry, state } = useProgress();
  const colors = useColors();

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById('buildlab-google-fonts')) return;
    const link = document.createElement('link');
    link.id = 'buildlab-google-fonts';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap';
    document.head.appendChild(link);
  }, []);

  return (
    <>
      <StatusBar style={state.theme === 'dark' ? 'light' : 'dark'} />
      {ready ? (
        <View style={{ flex: 1 }}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
          <FloatingChatbot />
        </View>
      ) : (
        <View
          style={{
            flex: 1,
            backgroundColor: colors.bg,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: 22,
          }}
        >
          {loadError ? (
            <>
              <Txt kind="heading">Không mở được dữ liệu</Txt>
              <Button label="Thử lại" onPress={retry} />
            </>
          ) : (
            <>
              <ActivityIndicator color={colors.primary} />
              <Txt kind="muted">Đang mở BuildLab</Txt>
            </>
          )}
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ProgressProvider>
        <Navigation />
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
