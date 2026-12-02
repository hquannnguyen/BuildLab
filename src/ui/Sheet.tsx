import type { PropsWithChildren } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { IconButton, Txt, styles, useColors } from './kit';

export function Sheet({ title, children, close }: PropsWithChildren<{ title: string; close: () => void }>) {
  const c = useColors();
  return <Modal animationType="none" transparent visible onRequestClose={close}>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,24,18,.60)', padding: 18 }}>
      <View accessibilityViewIsModal style={{ maxWidth: 530, width: '100%', maxHeight: '84%', backgroundColor: c.bg,
        padding: 16, borderRadius: 21, gap: 14 }}>
        <View style={styles.spread}><Txt kind="heading" style={styles.flex}>{title}</Txt><IconButton icon="close" label="Đóng" onPress={close} /></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.stack}>{children}</ScrollView>
      </View>
    </View>
  </Modal>;
}
