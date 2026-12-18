// Types and constants shared by the native (SVG) and web (three.js) scene implementations.
import type { AssetId, SlotId } from '../domain/assembly';

export type Lesson3CameraPresetKey = 'iso' | 'front' | 'board' | 'peripherals' | 'top';

export type Lesson3CameraPose = {
  yaw: number;
  pitch: number;
  zoom: number;
};

export type DreamCameraPresetKey = 'iso' | 'front' | 'left' | 'rear' | 'top';

export type DreamCameraPose = {
  yaw: number;
  pitch: number;
  zoom: number;
};

export type CameraPose = { yaw: number; pitch: number; zoom: number };

export const cameraPresets: Record<'iso' | 'left' | 'front' | 'rear' | 'top', { label: string; pose: CameraPose }> = {
  iso: { label: 'Góc 3/4', pose: { yaw: -0.58, pitch: 1.18, zoom: 1 } },
  left: { label: 'Mặt kính', pose: { yaw: 0.04, pitch: 1.52, zoom: 1.08 } },
  front: { label: 'Mặt trước', pose: { yaw: -1.48, pitch: 1.44, zoom: 1.04 } },
  rear: { label: 'Mặt sau', pose: { yaw: 1.62, pitch: 1.44, zoom: 1.04 } },
  top: { label: 'Từ trên', pose: { yaw: -0.52, pitch: 0.42, zoom: 0.96 } },
};

export type BoardTarget = 'cpu' | 'memory';

export type ManualPdfId = 'intel' | 'msi' | 'corsair';

export type Vec = readonly [number, number, number];

export type Mesh = { vertices: Vec[]; triangles: [number, number, number, number][]; colors: string[] };

export type Placement = { asset: AssetId; target: SlotId };

// Poses follow the three.js scene, which now runs on web and (inside a DOM component) on phones.
export const lesson3CameraPresets: Record<
  Lesson3CameraPresetKey,
  { label: string; pose: Lesson3CameraPose }
> = {
  iso: { label: 'Góc mẫu', pose: { yaw: 0.58, pitch: 1.22, zoom: 0.62 } },
  board: { label: 'Bo mạch', pose: { yaw: 0.16, pitch: 1.32, zoom: 1.05 } },
  front: { label: 'Chính diện', pose: { yaw: 0.02, pitch: 1.36, zoom: 0.66 } },
  peripherals: { label: 'Màn hình & Phím', pose: { yaw: 1.55, pitch: 1.22, zoom: 0.78 } },
  top: { label: 'Từ trên', pose: { yaw: 0.55, pitch: 0.36, zoom: 0.62 } },
};

// Poses follow the three.js scene, which now runs on web and (inside a DOM component) on phones.
export const dreamCameraPresets: Record<
  DreamCameraPresetKey,
  { label: string; pose: DreamCameraPose }
> = {
  iso: { label: 'Góc 3/4', pose: { yaw: 0.66, pitch: 1.22, zoom: 0.70 } },
  front: { label: 'Mặt trước', pose: { yaw: 0.08, pitch: 1.38, zoom: 0.76 } },
  left: { label: 'Bên kính', pose: { yaw: 1.48, pitch: 1.38, zoom: 0.78 } },
  rear: { label: 'Mặt sau', pose: { yaw: -1.62, pitch: 1.36, zoom: 0.76 } },
  top: { label: 'Từ trên', pose: { yaw: 0.62, pitch: 0.36, zoom: 0.72 } },
};

export type SceneName = 'workshop' | 'board' | 'lesson3' | 'desktop' | 'dream' | 'part';

/** The SVG fallback measures yaw/pitch/zoom differently; shift a three.js pose into its range and back. */
export function svgPoseAdapter(isoWeb: CameraPose, isoSvg: CameraPose) {
  return {
    toSvg: (p: CameraPose): CameraPose => ({
      yaw: p.yaw - isoWeb.yaw + isoSvg.yaw, pitch: p.pitch - isoWeb.pitch + isoSvg.pitch, zoom: p.zoom / isoWeb.zoom * isoSvg.zoom,
    }),
    fromSvg: (p: CameraPose): CameraPose => ({
      yaw: p.yaw - isoSvg.yaw + isoWeb.yaw, pitch: p.pitch - isoSvg.pitch + isoWeb.pitch, zoom: p.zoom / isoSvg.zoom * isoWeb.zoom,
    }),
  };
}
