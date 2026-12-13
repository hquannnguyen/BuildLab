import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useProgress } from '../src/data/progress';
import type { ThemeMode } from '../src/domain/learning';
import {
  ActionRow,
  Card,
  Chip,
  ErrorText,
  Screen,
  SegmentedControl,
  Txt,
  styles,
  useColors,
} from '../src/ui/kit';

const themeOptions: readonly { key: ThemeMode; label: string }[] = [
  { key: 'light', label: 'Sáng' },
  { key: 'dark', label: 'Tối' },
];

export default function Settings() {
  const { state, setTheme } = useProgress();
  const [error, setError] = useState(false);
  const router = useRouter();
  const c = useColors();

  function handleTheme(next: ThemeMode) {
    setError(false);
    void setTheme(next).catch(() => setError(true));
  }

  return (
    <Screen back title="Cài đặt">
      <View style={styles.stack}>
        <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
          GIAO DIỆN
        </Txt>
        <Card style={styles.group}>
          <View style={styles.spread}>
            <View style={styles.flex}>
              <Txt kind="heading">Chủ đề hiển thị</Txt>
              <Txt kind="small">Tùy chọn được lưu cục bộ và khôi phục khi mở lại app.</Txt>
            </View>
            <Chip tone="primary">{state.theme === 'dark' ? 'Tối' : 'Sáng'}</Chip>
          </View>
          <SegmentedControl options={themeOptions} value={state.theme} onChange={handleTheme} />
          {error && <ErrorText>Không thể lưu giao diện. Thử lại.</ErrorText>}
        </Card>
      </View>

      <View style={styles.stack}>
        <Txt kind="caption" color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
          THÔNG TIN
        </Txt>
        <ActionRow
          icon="book-open-page-variant-outline"
          title="Nguồn ảnh & mô hình 3D"
          detail="Tài liệu Intel, MSI, Corsair, Sketchfab và bản quyền Wikimedia CC"
          onPress={() => router.push('/guides')}
        />
        <Card>
          <View style={styles.spread}>
            <Txt kind="button">Phiên bản ứng dụng</Txt>
            <Txt kind="mono" color={c.primary}>
              v2.0 · Đề tài 23
            </Txt>
          </View>
        </Card>
      </View>
    </Screen>
  );
}
