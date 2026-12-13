import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatbotPanel } from '../src/ui/FloatingChatbot';
import { useI18n } from '../src/ui/i18n';
import { IconButton, Txt, styles, useColors } from '../src/ui/kit';

export default function ChatbotScreen() {
  const c = useColors();
  const router = useRouter();
  const { t } = useI18n();

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1, alignItems: 'center' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{ width: '100%', maxWidth: 660, paddingHorizontal: 19, paddingVertical: 10 }}>
          <View style={styles.header}>
            <IconButton
              icon="arrow-left"
              label={t('common.back')}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            />
            <View style={styles.flex}>
              <Txt kind="heading">{t('chat.screenTitle')}</Txt>
            </View>
          </View>
        </View>
        <View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 660,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            overflow: 'hidden',
          }}
        >
          <ChatbotPanel />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
