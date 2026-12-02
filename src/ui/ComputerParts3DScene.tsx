import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
import { lesson3Annotations, lesson3AssemblySteps } from '../domain/pcLesson3Model';
import { IconButton, Txt, styles, useColors } from './kit';

export type Lesson3CameraPresetKey = 'iso' | 'front' | 'board' | 'peripherals' | 'top';

export type Lesson3CameraPose = {
  yaw: number;
  pitch: number;
  zoom: number;
};

export const lesson3CameraPresets: Record<
  Lesson3CameraPresetKey,
  { label: string; pose: Lesson3CameraPose }
> = {
  iso: { label: 'Góc mẫu', pose: { yaw: -0.58, pitch: 1.18, zoom: 1 } },
  board: { label: 'Bo mạch', pose: { yaw: -0.25, pitch: 1.32, zoom: 1.28 } },
  front: { label: 'Chính diện', pose: { yaw: -1.45, pitch: 1.42, zoom: 1.05 } },
  peripherals: { label: 'Màn hình & Phím', pose: { yaw: 0.72, pitch: 1.24, zoom: 1.02 } },
  top: { label: 'Từ trên', pose: { yaw: -0.52, pitch: 0.42, zoom: 0.96 } },
};

type Vec3 = readonly [number, number, number];
type BlockDef = {
  stt: number;
  center: Vec3;
  explodeDelta: Vec3;
  size: Vec3;
  colors: readonly [string, string, string];
  stepOrder: number;
};

const VIEW_W = 560;
const VIEW_H = 420;

const sceneBlocks: readonly BlockDef[] = [
  // Monitor (#17) & Input devices (#16) on right
  { stt: 17, center: [14, -4, 4], explodeDelta: [0, 0, 0], size: [2, 12, 16], colors: ['#2C3E38', '#141D1A', '#22312B'], stepOrder: 8 },
  { stt: 16, center: [15, 7, -7], explodeDelta: [0, 0, 0], size: [6, 12, 1.2], colors: ['#354741', '#1D2824', '#293933'], stepOrder: 8 },
  // Case chassis (#1)
  { stt: 1, center: [0, 0, 0], explodeDelta: [0, 0, 0], size: [12, 14, 15], colors: ['#3A4B44', '#1E2A25', '#2B3A34'], stepOrder: 1 },
  // PSU (#15)
  { stt: 15, center: [-1, 0, 5], explodeDelta: [0, 8, 5], size: [6.5, 5.5, 4.2], colors: ['#9CA8A3', '#5C6863', '#7B8782'], stepOrder: 7 },
  // HDD (#13) & SSD (#14)
  { stt: 13, center: [2, 4, 1], explodeDelta: [4, 7, 1], size: [4.6, 5.6, 1.4], colors: ['#CBD5CF', '#73827A', '#99A8A0'], stepOrder: 5 },
  { stt: 14, center: [2, 4, -2], explodeDelta: [4, 7, -3], size: [3.8, 4.4, 0.8], colors: ['#253A33', '#101C18', '#1A2B25'], stepOrder: 6 },
  // Motherboard (#2)
  { stt: 2, center: [-2.5, -1, 0], explodeDelta: [-12, 3, -1], size: [0.8, 9.5, 11.5], colors: ['#2D6A52', '#174031', '#225641'], stepOrder: 2 },
  // CPU (#11) & RAM (#12)
  { stt: 11, center: [-2.8, -1, 2.5], explodeDelta: [-19, 3, 2.5], size: [1.6, 3.2, 3.2], colors: ['#CBD8D1', '#6E8579', '#9AB0A4'], stepOrder: 3 },
  { stt: 12, center: [-2.6, 2.2, 1.5], explodeDelta: [-17, 7, 3.5], size: [0.6, 1.4, 6.0], colors: ['#62C370', '#2D7D3B', '#48A257'], stepOrder: 4 },
];

const pinOffsets3D: Record<number, { base: Vec3; explode: Vec3 }> = {
  1: { base: [0, 0, 7.6], explode: [0, 0, 7.6] },
  2: { base: [-2.5, 2.5, 3.5], explode: [-12, 6, 3.2] },
  3: { base: [-2.5, 2.2, 0.5], explode: [-12, 5.5, 0.2] },
  4: { base: [-2.5, -1.5, -2.5], explode: [-12, 1.8, -2.8] },
  5: { base: [-2.5, 2.0, -4.5], explode: [-12, 5.0, -4.8] },
  6: { base: [-2.5, 3.2, -3.2], explode: [-12, 6.2, -3.5] },
  7: { base: [-2.5, 3.5, -1.5], explode: [-12, 6.6, -1.8] },
  8: { base: [-2.5, 0.5, -2.2], explode: [-12, 3.5, -2.5] },
  9: { base: [-2.5, -0.5, 0.5], explode: [-12, 2.5, 0.4] },
  10: { base: [-2.5, -4.5, 2.5], explode: [-12, -1.8, 2.4] },
  11: { base: [-3.2, -1, 2.5], explode: [-19.5, 3, 2.5] },
  12: { base: [-2.8, 2.2, 1.5], explode: [-17, 7, 3.5] },
  13: { base: [2, 4, 1], explode: [4, 7, 1] },
  14: { base: [2, 4, -2], explode: [4, 7, -3] },
  15: { base: [-1, 0, 5], explode: [0, 8, 5] },
  16: { base: [15, 7, -7], explode: [15, 7, -7] },
  17: { base: [14, -4, 4], explode: [14, -4, 4] },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function makeProjector(pose: Lesson3CameraPose, explode: number) {
  const sinY = Math.sin(pose.yaw);
  const cosY = Math.cos(pose.yaw);
  const sinP = Math.sin(pose.pitch);
  const cosP = Math.cos(pose.pitch);
  const scale = 11.5 * pose.zoom * (1 - explode * 0.14);
  return ([x, y, z]: Vec3) => {
    const ay = x * sinY + y * cosY;
    return {
      x: VIEW_W / 2 + (x * cosY - y * sinY) * scale,
      y: VIEW_H / 2 + (ay * cosP - z * sinP) * scale,
      depth: ay * sinP + z * cosP,
    };
  };
}

export function ComputerParts3DScene({
  mode,
  explode,
  stepIndex,
  installedCount,
  selectedStt,
  showPins,
  highlightedStepIdx,
  pose,
  onPoseChange,
  onSelectStt,
  onInspectStt,
  onClickTarget,
}: {
  mode: 'exploded' | 'guided';
  explode: number;
  playing?: boolean;
  stepIndex: number;
  installedCount: number;
  animFraction?: number;
  selectedStt: number;
  showPins: boolean;
  showCover?: boolean;
  highlightedStepIdx?: number;
  pose: Lesson3CameraPose;
  onPoseChange(next: Lesson3CameraPose): void;
  onSelectStt(stt: number): void;
  onInspectStt?(stt: number): void;
  onPlayProgress?(fraction: number): void;
  onDropPart?(draggedStt: number, droppedStepIdx: number | null): void;
  onClickTarget?(targetStepIdx: number): void;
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

  const effExplode = mode === 'exploded' ? explode : 0.72;
  const project = makeProjector(pose, effExplode);
  const showRight = Math.sin(pose.yaw) >= 0;
  const showFront = Math.cos(pose.yaw) >= 0;

  // Showcase all blocks in guided mode: installed sit inside (0), pending wait outside (1)
  const visibleBlocks = sceneBlocks;

  const isBlockInstalled = (stepOrder: number) => {
    if (mode === 'exploded') return false;
    // Match Lesson 3 step order mapping: 2->1, 3->2, 4->3, 5->4, 6->5, 7->6, 1->7, 8->8
    const orderIdx = stepOrder === 1 ? 6 : stepOrder === 8 ? 7 : stepOrder - 2;
    return orderIdx < installedCount;
  };

  const faces = visibleBlocks
    .flatMap((b) => {
      const partExplode = mode === 'exploded' ? effExplode : isBlockInstalled(b.stepOrder) ? 0 : 0.88;
      const cx = b.center[0] + b.explodeDelta[0] * partExplode;
      const cy = b.center[1] + b.explodeDelta[1] * partExplode;
      const cz = b.center[2] + b.explodeDelta[2] * partExplode;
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
      }));
    })
    .sort((a, b) => a.depth - b.depth);

  const activeItem = lesson3Annotations.find((a) => a.stt === selectedStt) ?? lesson3Annotations[0];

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
              stroke={f.highlight ? '#38BDF8' : '#183328'}
              strokeWidth={f.highlight ? 1.8 : 0.7}
            />
          ))}
        </Svg>

        {size.width > 0 &&
          showPins &&
          lesson3Annotations.map((item) => {
            const p = pinOffsets3D[item.stt];
            if (!p) return null;
            const pt = project([
              p.base[0] + (p.explode[0] - p.base[0]) * effExplode,
              p.base[1] + (p.explode[1] - p.base[1]) * effExplode,
              p.base[2] + (p.explode[2] - p.base[2]) * effExplode,
            ]);
            const x = (pt.x / VIEW_W) * size.width;
            const y = (pt.y / VIEW_H) * size.height;
            const active = item.stt === selectedStt;
            return (
              <Pressable
                key={item.stt}
                accessibilityRole="button"
                accessibilityLabel={`${item.stt}. ${item.vietnamese}`}
                onPress={() => {
                  onSelectStt(item.stt);
                  onInspectStt?.(item.stt);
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
                  {item.stt}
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
          onPress={() => onSelectStt(selectedStt <= 1 ? 17 : selectedStt - 1)}
          style={{ minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' }}
        >
          <Txt kind="button" color="#FFFFFF">
            ◀
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => onInspectStt?.(activeItem.stt)}
          style={{ flex: 1, alignItems: 'center' }}
        >
          <Txt kind="button" color="#F0FCF2" style={{ textAlign: 'center' }}>
            {activeItem.stt}/17 · {activeItem.vietnamese}
          </Txt>
          <Txt kind="small" color={c.heroText} style={{ textAlign: 'center' }}>
            {activeItem.english} (Chạm để xem ảnh & mô tả)
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => onSelectStt(selectedStt >= 17 ? 1 : selectedStt + 1)}
          style={{ minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' }}
        >
          <Txt kind="button" color="#FFFFFF">
            ▶
          </Txt>
        </Pressable>
      </View>

      <View style={styles.spread}>
        <Txt kind="small" color={c.muted}>
          Kéo xoay mô hình · Chạm số 1–17
        </Txt>
        <View style={styles.row}>
          <IconButton icon="rotate-left" label="Xoay trái" onPress={() => onPoseChange({ ...pose, yaw: pose.yaw - 0.4 })} />
          <IconButton icon="rotate-right" label="Xoay phải" onPress={() => onPoseChange({ ...pose, yaw: pose.yaw + 0.4 })} />
          <IconButton icon="backup-restore" label="Đặt lại góc nhìn" onPress={() => onPoseChange(lesson3CameraPresets.iso.pose)} />
        </View>
      </View>
    </View>
  );
}
