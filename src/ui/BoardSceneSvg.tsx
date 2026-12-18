import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import Svg, { Circle, Polygon, Polyline } from 'react-native-svg';
import { IconButton, Txt, styles, useColors } from './kit';

import type { BoardTarget } from './sceneShared';
export type { BoardTarget } from './sceneShared';
type Position = [number, number, number];
type Block = { x: number; y: number; z: number; w: number; d: number; h: number; colors: [string, string, string] };

type Pose = { yaw: number; pitch: number; scale: number };
const width = 560;
const height = 395;
const initial: Pose = { yaw: 0.55, pitch: 0.72, scale: 1 };
const targets: Record<BoardTarget, { position: Position; text: string; label: string }> = {
  cpu: { position: [-6.2, -4.4, 2.55], text: 'CPU', label: 'Chọn socket CPU trên mô hình' },
  memory: { position: [10.9, -1.3, 2.3], text: 'RAM', label: 'Chọn khe RAM trên mô hình' },
};
const board: Block = { x: -17, y: -14, z: 0, w: 34, d: 28, h: .53, colors: ['#428F71', '#225C48', '#327059'] };
const blocks: Block[] = [
  { x: -12, y: -10, z: .53, w: 11, d: 11, h: 1.1, colors: ['#B8D0C3', '#658778', '#90A99D'] },
  { x: -10.6, y: -8.7, z: 1.63, w: 8.1, d: 8.3, h: .38, colors: ['#EDF2DD', '#B5BB99', '#CAD1AB'] },
  ...[6.4, 8.7, 11, 13.3].map((x): Block => ({ x, y: -10.6, z: .53, w: 1.31, d: 18.7, h: 1.21, colors: ['#1F3938', '#0E2828', '#17423B'] })),
  ...[-13, -10, -7, -4, -1, 2].map((x): Block => ({ x, y: -12.6, z: .53, w: 1.3, d: 1.7, h: 1.4, colors: ['#9DB2A9', '#526F64', '#6C8F82'] })),
  { x: -12, y: 4.5, z: .53, w: 15.5, d: 1.45, h: .85, colors: ['#B6CDB9', '#688978', '#84A48C'] },
  { x: -12, y: 8.1, z: .53, w: 13, d: 1.38, h: .85, colors: ['#8DBBAC', '#446B61', '#6B9388'] },
  { x: 5.2, y: 9.2, z: .53, w: 9.0, d: 3.2, h: 1.0, colors: ['#6A9B8A', '#446D61', '#558677'] },
];
const traces: Position[][] = Array.from({ length: 11 }, (_, i) => {
  const y = -11 + 2.2 * i;
  return [[-15.5, y, .55], [-8 + i * .55, y, .55], [-6 + i * .55, y + .9, .55], [15.2, y + .9, .55]];
});

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
function projection(pose: Pose) {
  const sinY = Math.sin(pose.yaw), cosY = Math.cos(pose.yaw);
  const sinP = Math.sin(pose.pitch), cosP = Math.cos(pose.pitch);
  const scale = 9.05 * pose.scale;
  return ([x, y, z]: Position) => {
    const ay = x * sinY + y * cosY;
    return { x: width / 2 + (x * cosY - y * sinY) * scale,
      y: height / 2 + (ay * cosP - z * sinP) * scale, depth: ay * sinP + z * cosP };
  };
}

function faces(items: Block[], pose: Pose) {
  const project = projection(pose);
  const showRight = Math.sin(pose.yaw) >= 0;
  const showFront = Math.cos(pose.yaw) >= 0;
  return items.flatMap((b) => {
    const corner = (x: number, y: number, z: number) => project([b.x + x * b.w, b.y + y * b.d, b.z + z * b.h]);
    const front = Number(showFront), right = Number(showRight);
    return [
      [corner(0, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1)],
      [corner(0, front, 0), corner(1, front, 0), corner(1, front, 1), corner(0, front, 1)],
      [corner(right, 0, 0), corner(right, 1, 0), corner(right, 1, 1), corner(right, 0, 1)],
    ].map((points, index) => ({ depth: points.reduce((sum, p) => sum + p.depth, 0) / 4,
      points: points.map((p) => `${p.x},${p.y}`).join(' '), color: b.colors[index] }));
  }).sort((a, b) => a.depth - b.depth);
}

export function BoardScene({ onTarget, marked, correct }: {
  onTarget(target: BoardTarget): void; marked: BoardTarget | null; correct: boolean;
}) {
  const c = useColors();
  const [pose, setPose] = useState(initial);
  const poseAtDrag = useRef(initial);
  const poseRef = useRef(initial);
  const [size, setSize] = useState(0);
  function update(next: Pose) { poseRef.current = next; setPose(next); }
  const touch = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 6 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * .62,
    onPanResponderGrant: () => { poseAtDrag.current = poseRef.current; },
    onPanResponderMove: (_, gesture) => {
      update({ ...poseAtDrag.current, yaw: poseAtDrag.current.yaw + gesture.dx * .013,
        pitch: clamp(poseAtDrag.current.pitch + gesture.dy * .006, .34, 1.16) });
    },
  }), []);
  const project = projection(pose);
  const base = faces([board], pose);
  const content = faces(blocks, pose);
  return <View style={styles.stack}>
    <View onLayout={(event) => setSize(event.nativeEvent.layout.width)} {...touch.panHandlers}
      style={{ width: '100%', aspectRatio: width / height, overflow: 'hidden',
        backgroundColor: c.hero, borderRadius: 16, borderColor: c.line, borderWidth: 1 }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} pointerEvents="none">
        {Array.from({ length: 10 }, (_, row) => Array.from({ length: 15 }, (_, col) =>
          <Circle key={`${row}-${col}`} cx={21 + col * 37} cy={22 + row * 39} r={1} fill="#507C66" />))}
        {base.map((face, i) => <Polygon key={i} points={face.points} fill={face.color} stroke="#386B55" strokeWidth={1} />)}
        {traces.map((trace, i) => <Polyline key={i} points={trace.map(project).map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none" stroke="#76AF88" strokeWidth="1.2" />)}
        {content.map((face, i) => <Polygon key={i} points={face.points} fill={face.color} stroke="#294F44" strokeWidth={.6} />)}
      </Svg>
      {size > 0 && (Object.keys(targets) as BoardTarget[]).map((key) => {
        const target = targets[key];
        const position = project(target.position);
        const selected = marked === key;
        return <Pressable accessibilityRole="button" accessibilityLabel={target.label} key={key}
          onPress={() => onTarget(key)} style={({ pressed }) => [{
            position: 'absolute', left: clamp(position.x * size / width - 25, 1, size - 52),
            top: clamp(position.y * size / width - 21, 1, size * height / width - 44),
            minHeight: 44, minWidth: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 10,
            borderWidth: 2, borderColor: selected && !correct ? '#ECAB68' : c.accent,
            backgroundColor: selected ? (correct ? '#A9E8BD' : '#F5BF86') : '#1F563F',
            opacity: pressed ? .65 : 1,
          }]}>
          <Txt kind="small" color={selected ? '#183B2C' : '#EEFBEF'} style={{ fontWeight: '800' }}>{target.text}</Txt>
        </Pressable>;
      })}
    </View>
    <View style={styles.wrap}>
      <IconButton icon="rotate-left" label="Xoay trái" onPress={() => update({ ...pose, yaw: pose.yaw - .36 })} />
      <IconButton icon="rotate-right" label="Xoay phải" onPress={() => update({ ...pose, yaw: pose.yaw + .36 })} />
      <IconButton icon="magnify-plus-outline" label="Phóng to" onPress={() => update({ ...pose, scale: clamp(pose.scale + .15, .7, 1.3) })} />
      <IconButton icon="magnify-minus-outline" label="Thu nhỏ" onPress={() => update({ ...pose, scale: clamp(pose.scale - .15, .7, 1.3) })} />
      <IconButton icon="restore" label="Đặt lại góc nhìn" onPress={() => update(initial)} />
    </View>
  </View>;
}
