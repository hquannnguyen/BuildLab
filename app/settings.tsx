import { useState } from 'react';
import { useProgress } from '../src/data/progress';
import { ActionRow, Card, Chip, ErrorText, Screen, Txt } from '../src/ui/kit';

export default function Settings() {
  const { state, setTheme } = useProgress();
  const [error, setError] = useState(false);
  return <Screen back title="Cài đặt">
    <Card><Txt kind="heading">Giao diện</Txt><Txt kind="muted">Tùy chọn được lưu trên thiết bị.</Txt></Card>
    {error && <ErrorText>Không thể lưu giao diện. Thử lại.</ErrorText>}
    <ActionRow title="Sáng" icon="white-balance-sunny" trailing={state.theme === 'light' ? <Chip tone="green">Đang dùng</Chip> : undefined}
      onPress={() => { setError(false); void setTheme('light').catch(() => setError(true)); }} />
    <ActionRow title="Tối" icon="moon-waning-crescent" trailing={state.theme === 'dark' ? <Chip tone="green">Đang dùng</Chip> : undefined}
      onPress={() => { setError(false); void setTheme('dark').catch(() => setError(true)); }} />
  </Screen>;
}
