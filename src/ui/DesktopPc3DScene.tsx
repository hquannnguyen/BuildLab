import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { desktopPcParts, partTransform } from '../domain/desktopPcModel';
import type { DesktopPcPart, PcBuildProfile, PcPartId, Vec3 } from '../domain/desktopPcModel';
import { IconButton, Txt, styles, useColors } from './kit';

type MeshAsset = {
  vertices: Vec3[];
  triangles: [number, number, number, number][];
  colors: string[];
};

const rawMeshes: Record<PcPartId, MeshAsset> = require('../../assets/desktop-pc-meshes.json');

export type CameraPose = { yaw: number; pitch: number; zoom: number };

export const cameraPresets: Record<'iso' | 'left' | 'front' | 'rear' | 'top', { label: string; pose: CameraPose }> = {
  iso: { label: 'Góc 3/4', pose: { yaw: -0.58, pitch: 1.18, zoom: 1 } },
  left: { label: 'Mặt kính', pose: { yaw: 0.04, pitch: 1.52, zoom: 1.08 } },
  front: { label: 'Mặt trước', pose: { yaw: -1.48, pitch: 1.44, zoom: 1.04 } },
  rear: { label: 'Mặt sau', pose: { yaw: 1.62, pitch: 1.44, zoom: 1.04 } },
  top: { label: 'Từ trên', pose: { yaw: -0.52, pitch: 0.42, zoom: 0.96 } },
};

const VIEW_W = 560;
const VIEW_H = 420;
const GLASS_HEX = '#7FB5A8';

const LIGHT_KEY: Vec3 = [0.42, 0.72, 0.55];
const LIGHT_RIM: Vec3 = [-0.52, -0.38, 0.62];

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

const KEY_N = normalize(LIGHT_KEY);
const RIM_N = normalize(LIGHT_RIM);

function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function shadeHex(hex: string, factor: number, highlight = false): string {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const num = parseInt(clean, 16);
  const r0 = (num >> 16) & 255;
  const g0 = (num >> 8) & 255;
  const b0 = num & 255;
  const r = Math.min(255, Math.max(0, Math.round(r0 * factor + (highlight ? 16 : 0))));
  const g = Math.min(255, Math.max(0, Math.round(g0 * factor + (highlight ? 36 : 0))));
  const b = Math.min(255, Math.max(0, Math.round(b0 * factor + (highlight ? 24 : 0))));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

type PreparedMesh = {
  vertices: Vec3[];
  faces: { a: number; b: number; c: number; hex: string; glass: boolean; shade: number }[];
};

const preparedMeshes: Record<PcPartId, PreparedMesh> = Object.fromEntries(
  (Object.keys(rawMeshes) as PcPartId[]).map((id) => {
    const asset = rawMeshes[id];
    const faces = asset.triangles.map(([a, b, c, mat]) => {
      const p0 = asset.vertices[a];
      const p1 = asset.vertices[b];
      const p2 = asset.vertices[c];
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      const n = normalize([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
      const k = Math.max(0, dot(n, KEY_N));
      const r = Math.max(0, dot(n, RIM_N));
      const shade = 0.56 + 0.44 * k + 0.14 * r;
      const hex = asset.colors[mat] ?? '#40484F';
      return { a, b, c, hex, glass: hex.toUpperCase() === GLASS_HEX, shade };
    });
    return [id, { vertices: asset.vertices, faces }];
  }),
) as Record<PcPartId, PreparedMesh>;

function makeProjector(pose: CameraPose, explode: number) {
  const sinY = Math.sin(pose.yaw);
  const cosY = Math.cos(pose.yaw);
  const sinP = Math.sin(pose.pitch);
  const cosP = Math.cos(pose.pitch);
  // Automatically scale down slightly as explode approaches 100% so outer panels stay inside the viewport
  const explodeScale = 1 - explode * 0.24;
  const scale = 8.4 * pose.zoom * explodeScale;
  return ([x, y, z]: Vec3) => {
    const ay = x * sinY + y * cosY;
    return {
      x: VIEW_W / 2 + (x * cosY - y * sinY) * scale,
      y: VIEW_H / 2 + (ay * cosP - z * sinP) * scale,
      depth: ay * sinP + z * cosP,
    };
  };
}

export function DesktopPc3DScene({
  profile: _profile = 'standard',
  workbench: _workbench = false,
  visibleIds,
  selectedId,
  activeId,
  activeFraction = 1,
  explode,
  showGlass,
  showPins,
  pose,
  onPoseChange,
  onSelectPart,
}: {
  profile?: PcBuildProfile;
  workbench?: boolean;
  visibleIds: readonly string[];
  selectedId?: string;
  activeId?: string;
  activeFraction?: number;
  explode: number;
  showGlass: boolean;
  showPins: boolean;
  pose: CameraPose;
  onPoseChange(next: CameraPose): void;
  onSelectPart(id: string): void;
}) {
  const c = useColors();
  const [boxWidth, setBoxWidth] = useState(0);
  const poseRef = useRef(pose);
  poseRef.current = pose;
  const dragOrigin = useRef(pose);

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  const gestures = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, s) => Math.abs(s.dx) > 5 && Math.abs(s.dx) >= Math.abs(s.dy) * 0.5,
        onPanResponderGrant: () => {
          dragOrigin.current = poseRef.current;
        },
        onPanResponderMove: (_, s) => {
          onPoseChange({
            ...dragOrigin.current,
            yaw: dragOrigin.current.yaw + s.dx * 0.011,
            pitch: clamp(dragOrigin.current.pitch + s.dy * 0.007, 0.28, 2.05),
          });
        },
      }),
    [onPoseChange],
  );

  const project = useMemo(() => makeProjector(pose, explode), [pose, explode]);

  const { renderedFaces, guideLine, pins } = useMemo(() => {
    const visibleSet = new Set(visibleIds);
    const facesOut: {
      path: string;
      fill: string;
      stroke: string;
      opacity: number;
      depth: number;
    }[] = [];

    const pinOut: { part: DesktopPcPart; x: number; y: number; depth: number }[] = [];

    for (const part of desktopPcParts) {
      if (!visibleSet.has(part.id)) continue;
      if (part.id === 'glassPanel' && !showGlass) continue;

      const [ox, oy, oz] = partTransform(part, explode, activeId as PcPartId | undefined, activeFraction);
      const mesh = preparedMeshes[part.id];
      const projectedVerts = mesh.vertices.map(([vx, vy, vz]) => project([vx + ox, vy + oy, vz + oz]));
      const isSelected = selectedId === part.id || activeId === part.id;
      const dimOthers = Boolean(activeId && activeId !== part.id && activeFraction < 1);

      for (const face of mesh.faces) {
        const a = projectedVerts[face.a];
        const b = projectedVerts[face.b];
        const pC = projectedVerts[face.c];
        const winding = (b.x - a.x) * (pC.y - a.y) - (b.y - a.y) * (pC.x - a.x);
        if (!face.glass && winding < 0.02) continue;

        const depth = (a.depth + b.depth + pC.depth) / 3;
        const fill = face.glass
          ? '#82C7B4'
          : shadeHex(face.hex, dimOthers ? face.shade * 0.78 : face.shade, isSelected);
        const stroke = isSelected ? '#7CF0B4' : fill;
        facesOut.push({
          path: `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}L${pC.x.toFixed(1)} ${pC.y.toFixed(1)}Z`,
          fill,
          stroke,
          opacity: face.glass ? 0.28 : 1,
          depth,
        });
      }

      const [ax, ay, az] = part.anchor;
      const anchorProj = project([ax + ox, ay + oy, az + oz]);
      pinOut.push({ part, x: anchorProj.x, y: anchorProj.y, depth: anchorProj.depth });
    }

    facesOut.sort((f1, f2) => f1.depth - f2.depth);
    pinOut.sort((p1, p2) => p1.depth - p2.depth);

    let line: { x1: number; y1: number; x2: number; y2: number } | undefined;
    if (activeId) {
      const activePart = desktopPcParts.find((p) => p.id === activeId);
      if (activePart) {
        const [ax, ay, az] = activePart.anchor;
        const [ox, oy, oz] = partTransform(activePart, explode, activeId as PcPartId | undefined, activeFraction);
        const start = project([ax + ox, ay + oy, az + oz]);
        const end = project([ax, ay, az]);
        if (Math.hypot(start.x - end.x, start.y - end.y) > 4) {
          line = { x1: start.x, y1: start.y, x2: end.x, y2: end.y };
        }
      }
    }

    return { renderedFaces: facesOut, guideLine: line, pins: pinOut };
  }, [visibleIds, showGlass, explode, activeId, activeFraction, selectedId, project]);

  return (
    <View style={styles.stack}>
      <View
        onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}
        {...gestures.panHandlers}
        style={{
          aspectRatio: VIEW_W / VIEW_H,
          width: '100%',
          backgroundColor: '#132D24',
          borderRadius: 16,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: c.line,
        }}
      >
        <Svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} width="100%" height="100%" pointerEvents="none">
          {Array.from({ length: 11 }, (_, row) =>
            Array.from({ length: 15 }, (_, col) => (
              <Circle key={`${row}:${col}`} cx={20 + col * 37} cy={18 + row * 38} r={1} fill="#365D4E" />
            )),
          )}
          {renderedFaces.map((f, idx) => (
            <Path
              key={idx}
              d={f.path}
              fill={f.fill}
              fillOpacity={f.opacity}
              stroke={f.stroke}
              strokeOpacity={f.opacity}
              strokeWidth={f.opacity < 1 ? 0.45 : 0.25}
            />
          ))}
          {guideLine && (
            <Line
              x1={guideLine.x1}
              y1={guideLine.y1}
              x2={guideLine.x2}
              y2={guideLine.y2}
              stroke="#84F2BE"
              strokeWidth={2}
              strokeDasharray="6 4"
            />
          )}
        </Svg>

        {boxWidth > 0 &&
          showPins &&
          pins.map(({ part, x, y }) => {
            const active = selectedId === part.id || activeId === part.id;
            const left = clamp((x * boxWidth) / VIEW_W - 26, 4, boxWidth - 78);
            const top = clamp((y * boxWidth) / VIEW_W - 16, 4, (VIEW_H * boxWidth) / VIEW_W - 36);
            return (
              <Pressable
                key={part.id}
                accessibilityRole="button"
                accessibilityLabel={`Xem bộ phận ${part.order}. ${part.name}`}
                accessibilityState={{ selected: active }}
                onPress={() => onSelectPart(part.id)}
                style={({ pressed }) => ({
                  position: 'absolute',
                  left,
                  top,
                  minHeight: 30,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 9,
                  borderWidth: 1.5,
                  backgroundColor: active ? '#BDECCB' : 'rgba(18, 49, 38, 0.88)',
                  borderColor: active ? '#FFFFFF' : '#7AC4A1',
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <Txt kind="small" color={active ? '#123325' : '#EEFBF3'} style={{ fontWeight: '800', fontSize: 11 }}>
                  {part.order}. {part.short}
                </Txt>
              </Pressable>
            );
          })}
      </View>

      <View style={styles.spread}>
        <Txt kind="small" color={c.muted} style={{ flexShrink: 1 }}>
          Kéo ngang/chéo để xoay 360°
        </Txt>
        <View style={styles.wrap}>
          <IconButton
            icon="rotate-left"
            label="Xoay trái"
            onPress={() => onPoseChange({ ...pose, yaw: pose.yaw - 0.35 })}
          />
          <IconButton
            icon="rotate-right"
            label="Xoay phải"
            onPress={() => onPoseChange({ ...pose, yaw: pose.yaw + 0.35 })}
          />
          <IconButton
            icon="magnify-plus-outline"
            label="Phóng to"
            onPress={() => onPoseChange({ ...pose, zoom: clamp(pose.zoom + 0.14, 0.65, 1.55) })}
          />
          <IconButton
            icon="magnify-minus-outline"
            label="Thu nhỏ"
            onPress={() => onPoseChange({ ...pose, zoom: clamp(pose.zoom - 0.14, 0.65, 1.55) })}
          />
          <IconButton
            icon="restore"
            label="Đặt lại góc nhìn"
            onPress={() => onPoseChange(cameraPresets.iso.pose)}
          />
        </View>
      </View>
    </View>
  );
}
