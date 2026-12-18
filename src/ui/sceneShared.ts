// Types shared by the native (SVG) and web (three.js) scene implementations.
import type { AssetId, SlotId } from '../domain/assembly';

export type Vec = readonly [number, number, number];

export type Mesh = { vertices: Vec[]; triangles: [number, number, number, number][]; colors: string[] };

export type Placement = { asset: AssetId; target: SlotId };
