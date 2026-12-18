import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Path, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';
import { slotText } from '../domain/assembly';
import type { AssetId, SceneFocus, SlotId } from '../domain/assembly';
import type { Selection } from '../domain/catalog';
import { useI18n } from './i18n';
import { IconButton, Txt, styles, useColors } from './kit';


import type { Vec, Mesh, Placement } from './sceneShared';
type Pose = { yaw: number; pitch: number; zoom: number };
type Face = { points: Vec[]; color: string; cull?: boolean; opacity?: number; top?: boolean; lit?: boolean };


const meshes: Partial<Record<AssetId, Mesh>> = require('../../assets/lab-meshes.json');

const width = 560, height = 470;
const initial: Pose = { yaw: .45, pitch: .69, zoom: 1 };
const boardTrace: Vec[] = [[-17, 4, .78], [-15, 2, .78], [-12, 2, .78], [-8, .9, .78]];
const targets: Record<SlotId, Vec> = {
  tray: [-3.8, -2, .1], socket: [-10.2, -6.3, 1.28], dimm: [7.5, -4.4, 1.6],
  cooler: [-10.2, -6.3, 2.03], nvme: [-5.4, 3.9, 1.02],
  sata: [17.1, -.8, .04], power: [-8.0, 15, .1], cables: [9.5, 5.5, .85],
  pcie: [-4.8, 5.75, 1.3], panel: [-.5, 1, 3.7],
};
// Pixel nudges (in SVG units) that keep nearby pins from covering each other
const pinNudge: Partial<Record<SlotId, [number, number]>> = { pcie: [-14, 40], nvme: [10, -6] };
const sizes: Record<AssetId, Vec> = {
  board: [31, 23, 1.1], cpu: [7.5, 7.4, 1], ram: [1.05, 12, 2.42],
  cooler: [10.1, 9.8, 5.2], nvme: [10.3, 2.75, .65], sata: [8.2, 6.8, .9], psu: [12.5, 7.1, 5.4], cables: [10, 8, 2],
  gpu: [24, 4.4, 7.2], panel: [47, 40, .5],
};

function box(x: number, y: number, z: number, w: number, d: number, h: number, top: string, side: string, side2 = side): Face[] {
  const a: Vec = [x, y, z], b: Vec = [x+w, y, z], c: Vec = [x+w, y+d, z], e: Vec = [x, y+d, z];
  const lift = (p: Vec): Vec => [p[0], p[1], p[2] + h];
  const aa = lift(a), bb = lift(b), cc = lift(c), ee = lift(e);
  return [
    { points: [aa, bb, cc, ee], color: top },
    { points: [a,b,bb,aa], color: side },
    { points: [c,e,ee,cc], color: side },
    { points: [b,c,cc,bb], color: side2 },
    { points: [e,a,aa,ee], color: side2 },
  ].map((face) => ({ ...face, cull: true }));
}

const caseBase: Face[] = [
  // Bottom chassis & tray base
  ...box(-23, -18.6, -1.5, 45, 39, 1, '#345046', '#1B3129'),
  // Rear wall & I/O / fan frame
  ...box(-24, -18.6, -.5, 1, 39, 3.4, '#699286', '#395D52'),
  ...box(-24, -14.2, 2.9, .9, 12.2, .9, '#516E63', '#2E4A40'),
  // Front wall + angled top-front I/O bezel pod (matching desktop-pc)
  ...box(22, -18.6, -.5, 1, 39, 3.4, '#53786C', '#395D52'),
  ...box(23, -18.6, -.5, 1.4, 8.6, 2.5, '#3E5E53', '#263E36'),
  ...box(23.1, -15.5, 2.0, 1.1, 2.4, .45, '#9CE3B8', '#549674'),
  // Side rails
  ...box(-24, -19.6, -.5, 47, 1, 3.4, '#66877C', '#365548'),
  ...box(-24, 20.4, -.5, 47, 1, 2.6, '#709186', '#395D52'),
  // Internal PSU shroud & cable-management divider
  ...box(11.2, -10, -.47, .5, 19, .55, '#5C796D', '#2B4138'),
  ...box(-20.5, 10.8, -.47, 41, .55, .95, '#5C796D', '#2B4138'),
  // SSD tray & PSU bay pads
  ...box(13, -4.7, -.40, 8.4, 8.1, .3, '#516D62', '#223B31'),
  ...box(-16, 11.4, -.40, 16, 7.2, .3, '#516D62', '#223B31'),
  // 7 Brass motherboard standoffs
  ...[[-17, -11], [-4, -11], [8, -11], [-17, 7], [8, 7], [-17, -2], [8, -2]].flatMap(([x, y]) =>
    box(x, y, -.50, .5, .49, .58, '#D7BA6B', '#8A6F38')),
];

const boardBase: Face[] = [
  ...box(-19.3, -13.5, 0, 31, 23, .72, '#2B6E56', '#1B493A', '#245B47'),
  // CPU Socket & IHS contact pad
  ...box(-14, -10.2, .72, 7.8, 7.8, .55, '#B4C6B6', '#687E71'),
  ...box(-13.4, -9.6, 1.27, 6.6, 6.6, .10, '#E0DAC0', '#897E65'),
  // 4 DIMM slots
  ...[4.5, 6.1, 7.7, 9.3].flatMap((x, i) => box(x, -11, .73, .82, 13.9, .85, i % 2 === 1 ? '#3C8E6E' : '#21362E', '#14231E')),
  // Reinforced PCIe x16 & secondary PCIe slot
  ...box(-11.5, 5.4, .73, 13.5, .7, .58, '#B8C6BA', '#6F9080'),
  ...box(-11.5, 7.8, .73, 7.5, .6, .42, '#2E443B', '#1C2C25'),
  // M.2 connector + standoff
  ...box(-10.6, 3.1, .72, 1.1, 1.6, .41, '#3D493E', '#292D29'),
  ...box(-0.6, 3.6, .72, .55, .55, .4, '#D6B869', '#8B7036'),
  // Rear I/O shroud & top VRM heatsink
  ...box(-17.8, -12.8, .74, 2.2, 8.2, 1.55, '#8FA89E', '#4F6A5E'),
  ...[-14, -12, -10, -8, -6, -4, -2, 0].flatMap((x) => box(x, -12.2, .75, 1.0, .85, .76, '#A6BDB0', '#648474')),
  // Chipset heatsink & 24-pin ATX header
  ...box(3.8, 5.2, .73, 5.8, 3.8, .68, '#4F6C60', '#2E453B'),
  ...box(10.5, -1.5, .73, .9, 5.2, .75, '#22332C', '#15201B'),
  ...box(-18.5, 7.2, .72, 9.9, 1, .36, '#406D5A', '#274D40'),
];

function projection(focus: SceneFocus, pose: Pose) {
  const sinY = Math.sin(pose.yaw), cosY = Math.cos(pose.yaw);
  const sinP = Math.sin(pose.pitch), cosP = Math.cos(pose.pitch);
  const scale = (focus === 'case' ? 7.7 : 10.3) * pose.zoom;
  const centerX = focus === 'case' ? 0 : -3.8;
  const centerY = focus === 'case' ? 1 : -2;
  return ([x, y, z]: Vec) => {
    const baseX = x - centerX, baseY = y - centerY;
    const ay = baseX * sinY + baseY * cosY;
    return { x: width / 2 + (baseX * cosY - baseY * sinY) * scale,
      y: height / 2 + (ay * cosP - z * sinP) * scale, depth: ay * sinP + z * cosP };
  };
}

function meshFaces(asset: AssetId, position: Vec): Face[] {
  if (asset === 'gpu') {
    const [x, y, z] = position;
    return [
      ...box(x - 12, y - 2.2, z, 24, 4.4, 7.2, '#3C464F', '#242A30', '#2E363D'),
      ...box(x - 11, y - 1.7, z + 7.2, 22, .8, .3, '#76E0AA', '#3F8F6C'),
      ...box(x - 8.5, y - .6, z + 7.2, 6, 3.4, .25, '#1B2025', '#12161A'),
      ...box(x + 1.5, y - .6, z + 7.2, 6, 3.4, .25, '#1B2025', '#12161A'),
      ...box(x - 12.7, y - 2.2, z, .7, 4.4, 6.6, '#A9B4BD', '#6C7781'),
      ...box(x - 3.5, y - .3, z - .55, 8.5, .7, .6, '#D6B04D', '#8A6F2E'),
    ];
  }
  if (asset === 'panel') {
    const [x, y, z] = position;
    const dx = x - targets.panel[0], dy = y - targets.panel[1];
    const shift = (faces: Face[]): Face[] => faces.map((face) => ({ ...face, top: true,
      points: face.points.map((p): Vec => [p[0] + dx, p[1] + dy, p[2] - targets.panel[2] + z]) }));
    const zz = targets.panel[2];
    return shift([
      { points: [[-24, -19.6, zz], [23, -19.6, zz], [23, 21.4, zz], [-24, 21.4, zz]], color: '#9FDCC4', cull: true, opacity: .34 },
      ...box(-24, -19.6, zz - .1, 47, 1, .5, '#DDF7EA', '#7FA896'),
      ...box(-24, 20.4, zz - .1, 47, 1, .5, '#DDF7EA', '#7FA896'),
      ...box(-24, -19.6, zz - .1, 1, 41, .5, '#DDF7EA', '#7FA896'),
      ...box(22, -19.6, zz - .1, 1, 41, .5, '#DDF7EA', '#7FA896'),
    ]);
  }
  if (asset === 'cables') {
    const [x, y, z] = position;
    return [
      ...box(x - 1, y - 1, z, 2.2, 2.0, .6, '#2DB87A', '#1B5E42'),
      ...box(x - 4, y + 1, z, 6.5, .7, .45, '#1F4B38', '#153226'),
      ...box(x - 5, y - 3, z, 1.6, 4.2, .45, '#2DB87A', '#1B5E42'),
    ];
  }
  if (asset === 'board') {
    const [x, y, z] = position, [tx, ty, tz] = targets.tray;
    return boardBase.map((face) => ({ ...face, points: face.points.map((point) =>
      [point[0] + x - tx, point[1] + y - ty, point[2] + z - tz]) }));
  }
  const mesh = meshes[asset];
  if (!mesh) return [];
  const size = sizes[asset];
  const points = mesh.vertices.map((vertex): Vec =>
    [vertex[0] * size[0] + position[0], vertex[1] * size[1] + position[1], vertex[2] * size[2] + position[2]]);
  return mesh.triangles.map(([a, b, c, material]) => ({ points: [points[a], points[b], points[c]], color: mesh.colors[material], cull: true, lit: true }));
}

// Key light from above-left-front plus a cool fill from the opposite side, so curved parts read as 3D
const keyLight = norm([-.38, -.5, .78]), fillLight = norm([.6, .35, .25]);
function norm(v: Vec): Vec { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function shadeColor(hex: string, points: Vec[]) {
  const [a, b, c] = points;
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const n = norm([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
  const key = Math.max(0, n[0] * keyLight[0] + n[1] * keyLight[1] + n[2] * keyLight[2]);
  const fill = Math.max(0, n[0] * fillLight[0] + n[1] * fillLight[1] + n[2] * fillLight[2]);
  const k = .5 + .62 * key + .16 * fill;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const v = parseInt(m[1], 16);
  const ch = (shift: number, tint: number) => Math.min(255, Math.round(((v >> shift) & 255) * k + tint * fill * 14));
  return `rgb(${ch(16, 0)},${ch(8, 1)},${ch(0, 2)})`;
}

function viewFaces(faces: Face[], project: ReturnType<typeof projection>) {
  return faces.flatMap((item) => {
    const points = item.points.map(project);
    const [a, b, c] = points;
    const winding = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (item.cull && winding < .025) return [];
    const path = points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L');
    const depth = points.reduce((total, point) => total + point.depth, 0) / points.length;
    return [{ path: 'M' + path + 'Z', color: item.lit ? shadeColor(item.color, item.points) : item.color, depth: depth + (item.top ? 1000 : 0), opacity: item.opacity }];
  }).sort((a, b) => a.depth - b.depth);
}

export function WorkshopScene({ focus, currentAsset: _currentAsset, placed, flight, choices, selected, correct, highlighted, onTarget }: {
  focus: SceneFocus; currentAsset?: AssetId; placed: Placement[]; flight?: Placement & { fraction: number };
  choices: SlotId[]; selected?: SlotId; correct?: boolean; highlighted?: SlotId; selection?: Selection;
  onTarget(target: SlotId): void;
  onInspectPart?(asset: AssetId): void;
  onDropPart?(asset: AssetId, target: SlotId | null): void;
}) {
  const { t, locale } = useI18n();
  const c = useColors();
  const [pose, setPose] = useState(initial);
  const storedPose = useRef(initial);
  const drag = useRef(initial);
  const [size, setSize] = useState(0);
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  function change(next: Pose) { storedPose.current = next; setPose(next); }
  const gestures = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, state) => Math.abs(state.dx) > 6 && Math.abs(state.dx) >= Math.abs(state.dy) * .65,
    onPanResponderGrant: () => { drag.current = storedPose.current; },
    onPanResponderMove: (_, state) => change({ ...drag.current, yaw: drag.current.yaw + state.dx * .012,
      pitch: clamp(drag.current.pitch + state.dy * .007, .29, 1.21) }),
  }), []);
  const project = projection(focus, pose);
  const components = placed.filter((entry) => entry.asset !== flight?.asset)
    .filter((entry) => focus === 'case' || (entry.target !== 'sata' && entry.target !== 'power' && entry.target !== 'cables' && entry.target !== 'panel'))
    .flatMap((entry) => meshFaces(entry.asset, targets[entry.target]));
  if (flight) {
    const [x, y, z] = targets[flight.target];
    const remaining = 1 - flight.fraction;
    components.push(...meshFaces(flight.asset, [x + remaining * (flight.asset === 'board' ? 3 : 8), y - 4 * remaining, z + 8 * remaining]));
  }
  const shadowAt = project(focus === 'case' ? [0, 1, -1.6] : [-3.8, -2, -.4]);
  const shadow = { x: shadowAt.x, y: shadowAt.y + 6, rx: (focus === 'case' ? 29 : 20) * (focus === 'case' ? 7.7 : 10.3) * pose.zoom };
  const visible = viewFaces([...(focus === 'case' ? caseBase : []), ...components], project);
  const boardPlaced = placed.some((entry) => entry.asset === 'board') && flight?.asset !== 'board';
  return <View style={styles.stack}>
    <View onLayout={(event) => setSize(event.nativeEvent.layout.width)} {...gestures.panHandlers}
      style={{ aspectRatio: width / height, width: '100%', backgroundColor: '#153C30', overflow: 'hidden', borderRadius: 15 }}>
      <Svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <RadialGradient id="bg" cx="50%" cy="46%" r="72%">
            <Stop offset="0" stopColor="#226F55" /><Stop offset="1" stopColor="#0D281F" />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#bg)" />
        <Ellipse cx={shadow.x} cy={shadow.y} rx={shadow.rx} ry={shadow.rx * .36} fill="#04130E" fillOpacity={.34} />
        {Array.from({ length: 11 }, (_, row) => Array.from({ length: 16 }, (_, col) =>
          <Circle cx={17 + col * 35} cy={15 + row * 37} r={1.05} fill="#4A7763" key={`${row}:${col}`} />))}
        {visible.map((face, index) => <Path key={index} d={face.path} fill={face.color} fillOpacity={face.opacity ?? 1}
          stroke={face.opacity ? 'none' : face.color} strokeWidth={.22} />)}
        {boardPlaced && focus === 'board' && <Polyline points={boardTrace.map(project).map((p) => `${p.x},${p.y}`).join(' ')}
          stroke="#7BB193" strokeWidth={1.1} fill="none" />}
      </Svg>
      {size > 0 && choices.map((id) => {
        const base = project(targets[id]), [nx, ny] = pinNudge[id] ?? [0, 0];
        const p = { x: base.x + nx, y: base.y + ny };
        const pressedWrong = selected === id && correct === false;
        const strong = highlighted === id || (selected === id && correct);
        return <Pressable key={id} accessibilityRole="button" accessibilityLabel={t('workshop.pickSlotA11y', { label: slotText(id, locale).label })}
          accessibilityState={{ selected: selected === id }} onPress={() => onTarget(id)}
          style={({ pressed }) => ({ position: 'absolute', left: clamp(p.x * size / width - 31, 0, size - 63),
            top: clamp(p.y * size / width - 22, 0, height * size / width - 46), minWidth: 62, minHeight: 44,
            paddingHorizontal: 3, justifyContent: 'center', alignItems: 'center', borderRadius: 9, borderWidth: 2,
            backgroundColor: pressedWrong ? '#F6B9A4' : strong ? '#BDECCB' : '#1C5941',
            borderColor: pressedWrong ? '#FFE0CD' : '#BDECCB', opacity: pressed ? .70 : 1 })}>
          <Txt kind="small" color={pressedWrong || strong ? '#17392A' : '#F1FCF3'} style={{ fontWeight: '800', fontSize: 11.5 }}>{slotText(id, locale).short}</Txt>
        </Pressable>;
      })}
    </View>
    <View style={styles.spread}>
      <Txt kind="small" color={c.muted} style={{ flexShrink: 1 }}>Kéo ngang để xoay</Txt>
      <View style={styles.wrap}>
        <IconButton icon="rotate-left" label="Xoay trái" onPress={() => change({ ...pose, yaw: pose.yaw - .32 })} />
        <IconButton icon="rotate-right" label="Xoay phải" onPress={() => change({ ...pose, yaw: pose.yaw + .32 })} />
        <IconButton icon="magnify-plus-outline" label="Phóng to" onPress={() => change({ ...pose, zoom: clamp(pose.zoom + .12, .76, 1.28) })} />
        <IconButton icon="restore" label="Đặt lại góc nhìn" onPress={() => change(initial)} />
      </View>
    </View>
  </View>;
}

export function AssetPreview({ asset }: { asset: AssetId }) {
  if (asset === 'cables') {
    return <Svg width="100%" height="100%" viewBox="0 0 120 76" pointerEvents="none">
      <Path d="M18 52 C42 52, 46 22, 76 22 L102 22" stroke="#2DB87A" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Path d="M18 38 C46 38, 52 54, 82 54 L102 54" stroke="#7AE8B4" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Path d="M14 45 L26 45 M96 18 L108 18 L108 26 L96 26 Z M96 50 L108 50 L108 58 L96 58 Z" stroke="#DDF7EA" strokeWidth={2.5} fill="#214E3C" />
    </Svg>;
  }
  const project = projection('board', { yaw: .55, pitch: .59, zoom: asset === 'board' ? .95 : asset === 'panel' ? .5 : asset === 'gpu' ? .92 : 1.62 });
  const point: Vec = asset === 'board' ? targets.tray : asset === 'panel' ? [-3.8, -2, targets.panel[2]] : asset === 'gpu' ? [-3.8, -2, 1.3] : [-3.8, -2, 0];
  return <Svg width="100%" height="100%" viewBox={asset === 'board' ? '40 28 480 358' : '110 75 340 258'} pointerEvents="none">
    {viewFaces(meshFaces(asset, point), project).map((face, i) => <Path key={i} d={face.path} fill={face.color}
      fillOpacity={face.opacity ?? 1} stroke={face.opacity ? 'none' : face.color} strokeWidth={.2} />)}
  </Svg>;
}
