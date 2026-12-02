import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { BoardScene } from '../src/ui/BoardScene';
import type { BoardTarget } from '../src/ui/BoardScene';
import { Button, Card, Chip, Glyph, Screen, Txt, styles, useColors } from '../src/ui/kit';

const reference = 'https://sketchfab.com/3d-models/computer-parts-built-pc-bd6fb0ed93f3475b890a099fedecf351';
export default function Board() {
  const { part } = useLocalSearchParams<{ part?: string }>();
  const [component, setComponent] = useState<BoardTarget>(part === 'memory' ? 'memory' : 'cpu');
  const [target, setTarget] = useState<BoardTarget | null>(null);
  const c = useColors();
  const correct = target === component;
  return <Screen back title="Bo mạch 3D" detail="Kéo để xoay. Chạm vào vị trí lắp dành cho linh kiện đang chọn.">
    <View style={styles.wrap}>
      <Button label="Tìm socket CPU" icon="cpu-64-bit" secondary={component !== 'cpu'} onPress={() => { setComponent('cpu'); setTarget(null); }} />
      <Button label="Tìm khe RAM" icon="memory" secondary={component !== 'memory'} onPress={() => { setComponent('memory'); setTarget(null); }} />
    </View>
    <BoardScene onTarget={setTarget} marked={target} correct={correct} />
    {target && <Card style={{ borderColor: correct ? c.primary : c.error }}>
      <View style={styles.row}><Glyph name={correct ? 'check-circle-outline' : 'information-outline'} color={correct ? c.primary : c.error} />
        <Chip tone={correct ? 'green' : 'warn'}>{correct ? 'Đúng vị trí' : 'Thử lại'}</Chip></View>
      <Txt>{correct ? (component === 'cpu' ? 'Đây là socket để đặt CPU trên bo mạch.' : 'Đây là vùng khe DIMM dành cho thanh RAM.')
        : (component === 'cpu' ? 'Khe dài là vị trí của RAM. Hãy tìm socket vuông ở gần giữa bo mạch.' : 'Vùng vuông là socket CPU. Hãy tìm các khe dài cạnh socket.')}</Txt>
    </Card>}
    <Card><Txt kind="heading">Chọn bằng nút</Txt>
      <View style={styles.wrap}><Button label="Socket CPU" secondary onPress={() => setTarget('cpu')} />
        <Button label="Khe RAM" secondary onPress={() => setTarget('memory')} /></View>
    </Card>
    <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(reference).catch(() => {}); }}>
      <Txt kind="small" color={c.primary}>Tham khảo hình dáng linh kiện: Computer Parts (Built PC), Daniel Cardona trên Sketchfab.</Txt>
    </Pressable>
  </Screen>;
}
