import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
import { lesson4Parts } from '../domain/pcLesson4Model';
import { IconButton, Txt, styles, useColors } from './kit';

export type DreamCameraPresetKey = 'iso' | 'front' | 'left' | 'rear' | 'top';

export type DreamCameraPose = {
  yaw: number;
  pitch: number;
  zoom: number;
};

export const dreamCameraPresets: Record<
  DreamCameraPresetKey,
  { label: string; pose: DreamCameraPose }
> = {
  iso: { label: 'Góc 3/4', pose: { yaw: -0.58, pitch: 1.18, zoom: 1 } },
  front: { label: 'Mặt trước', pose: { yaw: -1.45, pitch: 1.42, zoom: 1.04 } },
  left: { label: 'Bên kính', pose: { yaw: 0.04, pitch: 1.44, zoom: 1.06 } },
  rear: { label: 'Mặt sau', pose: { yaw: 1.62, pitch: 1.42, zoom: 1.04 } },
  top: { label: 'Từ trên', pose: { yaw: -0.52, pitch: 0.42, zoom: 0.96 } },
};

type Vec3 = readonly [number, number, number];
type BlockDef = {
  stt: number;
  center: Vec3;
  explodeDelta: Vec3;
  size: Vec3;
  colors: readonly [string, string, string];
  glass?: boolean;
};

const VIEW_W = 560;
const VIEW_H = 420;

const sceneBlocks: readonly BlockDef[] = [
  { stt: 1, center: [0, 0, 0], explodeDelta: [0, 0, 0], size: [16, 14, 17], colors: ['#2B3330', '#141917', '#202724'] },
  { stt: 2, center: [-4, 0, -6.5], explodeDelta: [-6, -2, -1], size: [5, 5, 3], colors: ['#424B47', '#232A27', '#323A36'] },
  { stt: 3, center: [-2.5, 0, 0.5], explodeDelta: [-6, 1, 1], size: [1, 9, 11], colors: ['#1F4A39', '#10291F', '#183A2C'] },
  { stt: 4, center: [-2.2, 0, 2.5], explodeDelta: [-9, 2, 3], size: [0.6, 2.6, 2.6], colors: ['#CBD8D1', '#758B80', '#9BB1A6'] },
  { stt: 5, center: [-2.2, 0, -1.5], explodeDelta: [-9, -1, -2], size: [0.6, 3.2, 1.0], colors: ['#3E574D', '#1E2D27', '#2C4239'] },
  { stt: 6, center: [-2.0, 2.5, 2.5], explodeDelta: [-8, 5, 4], size: [1.4, 1.4, 5.2], colors: ['#62C370', '#2D7D3B', '#48A257'] },
  { stt: 7, center: [2.5, 3.8, 0.5], explodeDelta: [3, 6, -3], size: [1.0, 3.0, 2.2], colors: ['#27322E', '#131A17', '#1E2724'] },
  { stt: 8, center: [-0.5, 0.5, -2.5], explodeDelta: [-8, -2, 5], size: [8.0, 1.6, 4.2], colors: ['#4A5450', '#272E2B', '#38413D'] },
  { stt: 9, center: [5.5, 1.2, 0], explodeDelta: [6, 2, -4], size: [2.0, 4.0, 12.0], colors: ['#252E2A', '#111614', '#1B221F'] },
  { stt: 10, center: [4.2, 1.2, 0], explodeDelta: [5, 2, 4], size: [1.2, 3.8, 11.4], colors: ['#66D9B3', '#2E8A6E', '#48B591'] },
  { stt: 11, center: [1.8, 1.5, 0.5], explodeDelta: [-3, 4, 7], size: [3.2, 3.2, 9.0], colors: ['#5CD1F5', '#247BA0', '#38A3D1'] },
  { stt: 12, center: [0, -7.2, 0], explodeDelta: [0, -8, 4], size: [16, 0.4, 16.5], colors: ['#7FB5A8', '#528A7D', '#67A093'], glass: true },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function makeProjector(pose: DreamCameraPose, explode: number) {
  const sinY = Math.sin(pose.yaw);
  const cosY = Math.cos(pose.yaw);
  const sinP = Math.sin(pose.pitch);
  const cosP = Math.cos(pose.pitch);
  const scale = 10.6 * pose.zoom * (1 - explode * 0.16);
  return ([x, y, z]: Vec3) => {
    const ay = x * sinY + y * cosY;
    return {
      x: VIEW_W / 2 + (x * cosY - y * sinY) * scale,
      y: VIEW_H / 2 + (ay * cosP - z * sinP) * scale,
      depth: ay * sinP + z * cosP,
    };
  };
}

export function DreamPc3DScene({
  mode,
  explode,
  stepIndex,
  installedCount,
  selectedStt,
  showPins,
  showGlass,
  highlightedTargetStt,
  pose,
  onPoseChange,
  onSelectStt,
  onInspectStt,
  onClickTarget,
}: {
  mode: 'exploded' | 'guided';
  explode: number;
  fansRunning?: boolean;
  stepIndex: number;
  installedCount: number;
  animFraction?: number;
  selectedStt: number;
  showPins: boolean;
  showGlass: boolean;
  highlightedTargetStt?: number;
  pose: DreamCameraPose;
  onPoseChange(next: DreamCameraPose): void;
  onSelectStt(stt: number): void;
  onInspectStt?(stt: number): void;
  onDropPart?(draggedStt: number, droppedTargetStt: number | null): void;
  onClickTarget?(targetStt: number): void;
}) {
  const c = useColors();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const poseRef = useRef(pose);
  const dragStartRef = useRef(pose);
  poseRef.current = pose;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
        onPanResponderGrant: () => {
          dragStartRef.current = poseRef.current;
        },
        onPanResponderMove: (_, g) => {
          onPoseChange({
            ...dragStartRef.current,
            yaw: dragStartRef.current.yaw + g.dx * 0.012,
            pitch: clamp(dragStartRef.current.pitch + g.dy * 0.008, 0.34, 1.52),
          });
        },
      }),
    [onPoseChange],
  );

  const effExplode = mode === 'exploded' ? explode : 0.85;
  const project = makeProjector(pose, effExplode);
  const showRight = Math.sin(pose.yaw) >= 0;
  const showFront = Math.cos(pose.yaw) >= 0;

  const visibleBlocks = sceneBlocks.filter((b) => {
    if (b.glass && !showGlass && mode === 'exploded') return false;
    return true;
  });

  const faces = visibleBlocks
    .flatMap((b) => {
      const partExp = mode === 'exploded' ? effExplode : b.stt <= installedCount ? 0 : 0.85;
      const cx = b.center[0] + b.explodeDelta[0] * partExp;
      const cy = b.center[1] + b.explodeDelta[1] * partExp;
      const cz = b.center[2] + b.explodeDelta[2] * partExp;
      const [w, d, h] = b.size;
      const x0 = cx - w / 2;
      const y0 = cy - d / 2;
      const z0 = cz - h / 2;
      const corner = (ix: number, iy: number, iz: number) => project([x0 + ix * w, y0 + iy * d, z0 + iz * h]);
      const front = Number(showFront);
      const right = Number(showRight);
      return [
        [corner(0, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1)],
        [corner(0, front, 0), corner(1, front, 0), corner(1, front, 1), corner(0, front, 1)],
        [corner(right, 0, 0), corner(right, 1, 0), corner(right, 1, 1), corner(right, 0, 1)],
      ].map((pts, idx) => ({
        depth: pts.reduce((s, p) => s + p.depth, 0) / 4,
        points: pts.map((p) => `${p.x},${p.y}`).join(' '),
        color: b.colors[idx],
        highlight: b.stt === selectedStt,
        glass: Boolean(b.glass),
      }));
    })
    .sort((a, b) => a.depth - b.depth);

  const activePart = lesson4Parts.find((p) => p.stt === selectedStt) ?? lesson4Parts[0];

  return (
    <View style={styles.stack}>
      <View
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        {...pan.panHandlers}
        style={{
          width: '100%',
          aspectRatio: VIEW_W / VIEW_H,
          overflow: 'hidden',
          backgroundColor: c.hero,
          borderRadius: 16,
          borderColor: c.line,
          borderWidth: 1,
        }}
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} pointerEvents="none">
          {Array.from({ length: 10 }, (_, r) =>
            Array.from({ length: 14 }, (__, col) => (
              <Circle key={`${r}-${col}`} cx={20 + col * 40} cy={22 + r * 40} r={1} fill="#46725D" />
            )),
          )}
          {faces.map((f, idx) => (
            <Polygon
              key={idx}
              points={f.points}
              fill={f.color}
              fillOpacity={f.glass ? 0.34 : 1}
              stroke={f.highlight ? '#38BDF8' : '#183328'}
              strokeWidth={f.highlight ? 1.8 : 0.7}
            />
          ))}
        </Svg>

        {size.width > 0 &&
          showPins &&
          visibleBlocks.map((b) => {
            const pt = project([
              b.center[0] + b.explodeDelta[0] * effExplode,
              b.center[1] + b.explodeDelta[1] * effExplode,
              b.center[2] + b.explodeDelta[2] * effExplode,
            ]);
            const x = (pt.x / VIEW_W) * size.width;
            const y = (pt.y / VIEW_H) * size.height;
            const active = b.stt === selectedStt;
            return (
              <Pressable
                key={b.stt}
                accessibilityRole="button"
                onPress={() => {
                  onSelectStt(b.stt);
                  onInspectStt?.(b.stt);
                }}
                style={{
                  position: 'absolute',
                  left: clamp(x - 13, 4, Math.max(4, size.width - 30)),
                  top: clamp(y - 13, 4, Math.max(4, size.height - 30)),
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: active ? c.primary : 'rgba(18, 28, 24, 0.9)',
                  borderWidth: active ? 2 : 1.5,
                  borderColor: active ? '#38BDF8' : '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Txt kind="small" color="#FFFFFF" style={{ fontSize: 10, fontWeight: '800' }}>
                  {b.stt}
                </Txt>
              </Pressable>
            );
          })}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: c.hero,
          borderRadius: 12,
          paddingHorizontal: 8,
          paddingVertical: 6,
          gap: 6,
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => onSelectStt(selectedStt <= 1 ? 12 : selectedStt - 1)}
          style={{ minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' }}
        >
          <Txt kind="button" color="#FFFFFF">
            ◀
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => onInspectStt?.(activePart.stt)}
          style={{ flex: 1, alignItems: 'center' }}
        >
          <Txt kind="button" color="#F0FCF2" style={{ textAlign: 'center' }}>
            {activePart.stt}/12 · {activePart.vietnamese}
          </Txt>
          <Txt kind="small" color={c.heroText} style={{ textAlign: 'center' }}>
            {activePart.english} (Chạm để xem ảnh & mô tả)
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => onSelectStt(selectedStt >= 12 ? 1 : selectedStt + 1)}
          style={{ minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' }}
        >
          <Txt kind="button" color="#FFFFFF">
            ▶
          </Txt>
        </Pressable>
      </View>

      <View style={styles.spread}>
        <Txt kind="small" color={c.muted}>
          Kéo xoay mô hình · Chạm số 1–12
        </Txt>
        <View style={styles.row}>
          <IconButton icon="rotate-left" label="Xoay trái" onPress={() => onPoseChange({ ...pose, yaw: pose.yaw - 0.4 })} />
          <IconButton icon="rotate-right" label="Xoay phải" onPress={() => onPoseChange({ ...pose, yaw: pose.yaw + 0.4 })} />
          <IconButton icon="backup-restore" label="Đặt lại góc nhìn" onPress={() => onPoseChange(dreamCameraPresets.iso.pose)} />
        </View>
      </View>
    </View>
  );
}
