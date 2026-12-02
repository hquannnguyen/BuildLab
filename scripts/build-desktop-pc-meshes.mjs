import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates `assets/desktop-pc-meshes.json` modeled after the SolidWorks CAD assembly
 * shown in `desktop-pc/pc_cad.jpg` and `desktop-pc/pc_exploded.jpg`.
 *
 * Coordinate convention (upright tower PC):
 * - X: Rear (-X) to Front (+X)
 * - Y: Right Steel Panel (-Y) to Left Glass Panel (+Y)
 * - Z: Bottom / Feet (-Z) to Top Panel (+Z)
 *
 * All triangles use right-handed CCW outward-facing vertex order.
 */

class MeshBuilder {
  constructor() {
    this.vertices = [];
    this.triangles = [];
    this.colors = [];
    this.colorMap = new Map();
    this.vertexMap = new Map();
  }

  colorIndex(hex) {
    const key = hex.toUpperCase();
    if (!this.colorMap.has(key)) {
      this.colorMap.set(key, this.colors.length);
      this.colors.push(key);
    }
    return this.colorMap.get(key);
  }

  addVertex(x, y, z) {
    const rx = Math.round(x * 1000) / 1000;
    const ry = Math.round(y * 1000) / 1000;
    const rz = Math.round(z * 1000) / 1000;
    const key = `${rx},${ry},${rz}`;
    if (!this.vertexMap.has(key)) {
      this.vertexMap.set(key, this.vertices.length);
      this.vertices.push([rx, ry, rz]);
    }
    return this.vertexMap.get(key);
  }

  tri(p0, p1, p2, hex) {
    const a = this.addVertex(...p0);
    const b = this.addVertex(...p1);
    const c = this.addVertex(...p2);
    if (a === b || b === c || a === c) return;
    this.triangles.push([a, b, c, this.colorIndex(hex)]);
  }

  quad(p0, p1, p2, p3, hex) {
    this.tri(p0, p1, p2, hex);
    this.tri(p0, p2, p3, hex);
  }

  /**
   * Adds an axis-aligned box from (x0, y0, z0) to (x1, y1, z1) with outward CCW faces.
   * `faces` can hide internal/hidden faces or override per-face colors.
   */
  box(x0, y0, z0, x1, y1, z1, color, opts = {}) {
    const {
      top = color,
      bottom = color,
      front = color,
      back = color,
      left = color,
      right = color,
      skip = {},
    } = opts;

    const p000 = [x0, y0, z0];
    const p100 = [x1, y0, z0];
    const p110 = [x1, y1, z0];
    const p010 = [x0, y1, z0];
    const p001 = [x0, y0, z1];
    const p101 = [x1, y0, z1];
    const p111 = [x1, y1, z1];
    const p011 = [x0, y1, z1];

    if (!skip.top) this.quad(p001, p101, p111, p011, top);       // +Z
    if (!skip.bottom) this.quad(p000, p010, p110, p100, bottom); // -Z
    if (!skip.front) this.quad(p100, p110, p111, p101, front);   // +X
    if (!skip.back) this.quad(p010, p000, p001, p011, back);     // -X
    if (!skip.left) this.quad(p010, p011, p111, p110, left);     // +Y (glass side)
    if (!skip.right) this.quad(p000, p100, p101, p001, right);   // -Y (steel side)
  }

  /**
   * Adds a cylinder aligned along `axis` ('x' | 'y' | 'z') centered at (cx, cy, cz).
   */
  cylinder(cx, cy, cz, radius, length, axis, segments, color, capColor = color) {
    const half = length / 2;
    const ringA = [];
    const ringB = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const ca = Math.cos(a) * radius;
      const sa = Math.sin(a) * radius;
      if (axis === 'y') {
        // Outward normal around Y: (sa, 0, ca) -> step from ca to sa
        ringA.push([cx + sa, cy - half, cz + ca]);
        ringB.push([cx + sa, cy + half, cz + ca]);
      } else if (axis === 'x') {
        ringA.push([cx - half, cy + ca, cz + sa]);
        ringB.push([cx + half, cy + ca, cz + sa]);
      } else {
        ringA.push([cx + ca, cy + sa, cz - half]);
        ringB.push([cx + ca, cy + sa, cz + half]);
      }
    }
    const cA = axis === 'x' ? [cx - half, cy, cz] : axis === 'y' ? [cx, cy - half, cz] : [cx, cy, cz - half];
    const cB = axis === 'x' ? [cx + half, cy, cz] : axis === 'y' ? [cx, cy + half, cz] : [cx, cy, cz + half];
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      this.quad(ringA[i], ringA[j], ringB[j], ringB[i], color);
      this.tri(cA, ringA[j], ringA[i], capColor);
      this.tri(cB, ringB[i], ringB[j], capColor);
    }
  }

  /**
   * Builds a 120mm PC case fan (square outer frame + center hub + 6 swept blades).
   * `axis` = 'x' (front/rear) or 'y' (side/inner).
   */
  fan(cx, cy, cz, size, depth, axis, frameColor, bladeColor) {
    const r = size / 2;
    const t = size * 0.12;
    const h = depth / 2;
    if (axis === 'x') {
      // 4 outer bars forming the square housing around YZ
      this.box(cx - h, cy - r, cz + r - t, cx + h, cy + r, cz + r, frameColor);
      this.box(cx - h, cy - r, cz - r, cx + h, cy + r, cz - r + t, frameColor);
      this.box(cx - h, cy - r, cz - r + t, cx + h, cy - r + t, cz + r - t, frameColor);
      this.box(cx - h, cy + r - t, cz - r + t, cx + h, cy + r, cz + r - t, frameColor);
      this.cylinder(cx, cy, cz, r * 0.25, depth * 0.82, 'x', 8, frameColor);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const a2 = a + 0.42;
        const rIn = r * 0.23;
        const rOut = r * 0.78;
        const p0 = [cx - h * 0.35, cy + Math.cos(a) * rIn, cz + Math.sin(a) * rIn];
        const p1 = [cx - h * 0.15, cy + Math.cos(a) * rOut, cz + Math.sin(a) * rOut];
        const p2 = [cx + h * 0.35, cy + Math.cos(a2) * rOut, cz + Math.sin(a2) * rOut];
        const p3 = [cx + h * 0.2, cy + Math.cos(a2) * rIn, cz + Math.sin(a2) * rIn];
        this.quad(p0, p1, p2, p3, bladeColor);
        this.quad(p3, p2, p1, p0, bladeColor);
      }
    } else {
      // Fan facing Y axis (XZ plane)
      this.box(cx - r, cy - h, cz + r - t, cx + r, cy + h, cz + r, frameColor);
      this.box(cx - r, cy - h, cz - r, cx + r, cy + h, cz - r + t, frameColor);
      this.box(cx - r, cy - h, cz - r + t, cx - r + t, cy + h, cz + r - t, frameColor);
      this.box(cx + r - t, cy - h, cz - r + t, cx + r, cy + h, cz + r - t, frameColor);
      this.cylinder(cx, cy, cz, r * 0.25, depth * 0.82, 'y', 8, frameColor);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const a2 = a + 0.42;
        const rIn = r * 0.23;
        const rOut = r * 0.78;
        const p0 = [cx + Math.cos(a) * rIn, cy - h * 0.35, cz + Math.sin(a) * rIn];
        const p1 = [cx + Math.cos(a) * rOut, cy - h * 0.15, cz + Math.sin(a) * rOut];
        const p2 = [cx + Math.cos(a2) * rOut, cy + h * 0.35, cz + Math.sin(a2) * rOut];
        const p3 = [cx + Math.cos(a2) * rIn, cy + h * 0.2, cz + Math.sin(a2) * rIn];
        this.quad(p0, p1, p2, p3, bladeColor);
        this.quad(p3, p2, p1, p0, bladeColor);
      }
    }
  }

  build() {
    return {
      vertices: this.vertices,
      triangles: this.triangles,
      colors: this.colors,
    };
  }
}

function buildAllParts() {
  const parts = {};

  // 1. Bottom Panel + 4 angled feet (PC-P-001)
  {
    const m = new MeshBuilder();
    // Main chassis base plate
    m.box(-19.5, -9.5, -18.0, 19.5, 9.5, -16.8, '#2C3338', { top: '#374046', bottom: '#1D2226' });
    // PSU bottom intake grille detail
    m.box(-17.8, -4.5, -16.8, -7.2, 5.2, -16.65, '#1B2024', { skip: { bottom: true } });
    // Raised PSU support rails
    m.box(-18.2, -4.2, -16.8, -5.8, -3.5, -16.3, '#4B555D');
    m.box(-18.2, 4.5, -16.8, -5.8, 5.2, -16.3, '#4B555D');
    // 4 angled case feet (matching pc_cad.jpg)
    const footX = [-17.8, -11.5, 10.5, 16.8];
    const footY = [-8.6, 5.8];
    for (const fx of footX) {
      for (const fy of footY) {
        m.box(fx - 1.5, fy, -20.2, fx + 1.5, fy + 2.8, -18.0, '#1D2125', { bottom: '#121518' });
      }
    }
    parts.bottom = m.build();
  }

  // 2. Motherboard Mount Tray (PC-P-014)
  {
    const m = new MeshBuilder();
    // Constructed with cutouts (CPU backplate hole & cable pass-through)
    // Lower tray band
    m.box(-19.0, -5.6, -16.8, 17.5, -4.9, -4.0, '#323A40');
    // Rear vertical pillar
    m.box(-19.0, -5.6, -4.0, -10.5, -4.9, 18.8, '#323A40');
    // Top band above CPU cutout
    m.box(-10.5, -5.6, 13.0, 17.5, -4.9, 18.8, '#323A40');
    // Mid vertical strip between CPU cutout and cable grommets
    m.box(-2.5, -5.6, -4.0, 5.5, -4.9, 13.0, '#323A40');
    // Front tray band
    m.box(8.5, -5.6, -4.0, 17.5, -4.9, 13.0, '#323A40');
    // Cable management grommets
    m.box(5.6, -5.75, 1.0, 8.4, -4.75, 6.2, '#1A1E22');
    m.box(5.6, -5.75, 8.0, 8.4, -4.75, 12.2, '#1A1E22');
    // Horizontal PSU shroud shelf lip
    m.box(-19.0, -4.9, -7.8, 7.0, 8.8, -7.2, '#2B3237', { top: '#3B444B' });
    parts.moboMount = m.build();
  }

  // 3. Motherboard Standoffs x7 (PC-P-015)
  {
    const m = new MeshBuilder();
    const coords = [
      [-17.2, 16.0], [-7.5, 16.0], [3.5, 16.0],
      [-17.2, 5.5], [3.5, 5.5],
      [-17.2, -5.0], [3.5, -5.0],
    ];
    for (const [sx, sz] of coords) {
      m.cylinder(sx, -4.4, sz, 0.35, 1.0, 'y', 6, '#D4A84F', '#E7C26B');
    }
    parts.standoffs = m.build();
  }

  // 4. Rear Panel + PCIe Brackets (PC-P-019 & PC-P-002)
  {
    const m = new MeshBuilder();
    // Outer frame strips around I/O, rear fan, PCIe slots, and PSU opening
    m.box(-19.8, -9.5, 16.6, -19.0, 9.5, 18.8, '#2C3338'); // top bridge
    m.box(-19.8, -9.5, -16.8, -19.0, -4.9, 16.6, '#2C3338'); // right cable column
    m.box(-19.8, 5.8, -16.8, -19.0, 9.5, 16.6, '#2C3338'); // left edge column
    m.box(-19.8, -4.9, -8.0, -19.0, 5.8, -6.4, '#2C3338'); // divider above PSU
    m.box(-19.8, -4.9, 5.2, -19.0, 5.8, 6.4, '#2C3338'); // divider above PCIe
    m.box(-19.8, 2.2, 6.4, -19.0, 5.8, 16.6, '#2C3338'); // I/O shield divider
    // PCIe Brackets (PC-P-002)
    m.box(-19.7, -3.5, 2.0, -19.1, 4.8, 3.0, '#6B7680');
    m.box(-19.7, -3.5, -0.8, -19.1, 4.8, 0.2, '#6B7680');
    m.box(-19.7, -3.5, -3.4, -19.1, 4.8, -2.4, '#505961');
    parts.rear = m.build();
  }

  // 5. Power Supply Unit - PSU (PC-P-017)
  {
    const m = new MeshBuilder();
    m.box(-18.6, -4.4, -16.2, -5.2, 5.4, -8.3, '#22272B', {
      top: '#2F363C',
      left: '#2A3036',
      front: '#1D2226',
    });
    // Modular connector sockets on glass-facing side (matching pc_cad.jpg)
    for (let i = 0; i < 4; i++) {
      m.box(-16.2 + i * 2.2, 5.4, -14.8, -14.6 + i * 2.2, 5.65, -12.6, '#14171A', { left: '#3D464E' });
    }
    // Larger 24-pin socket + label accent
    m.box(-7.8, 5.4, -14.6, -6.0, 5.65, -11.4, '#14171A', { left: '#49545E' });
    m.box(-16.4, 5.4, -10.8, -6.2, 5.55, -9.2, '#347A61'); // subtle BuildLab green PSU accent strip
    // Rear AC inlet + rocker switch
    m.box(-18.85, -1.6, -13.6, -18.6, 1.2, -11.4, '#111417');
    m.box(-18.85, 2.2, -13.2, -18.6, 3.8, -11.8, '#8E3228');
    parts.psu = m.build();
  }

  // 6. Motherboard (PC-P-016)
  {
    const m = new MeshBuilder();
    // Main PCB (ATX/mATX vertical board)
    m.box(-18.4, -3.9, -6.2, 4.6, -3.2, 16.8, '#1B2A25', { left: '#21362F', right: '#15201C' });
    // Rear I/O shield + VRM armor shroud (left)
    m.box(-18.3, -3.2, 6.2, -14.2, -1.2, 16.3, '#4B555D', { left: '#5D6973' });
    // Top VRM heatsink
    m.box(-13.4, -3.2, 13.6, -3.2, -1.5, 16.2, '#5D6872', { left: '#73808C' });
    // CPU Socket frame & retention plate
    m.box(-11.4, -3.2, 6.4, -4.6, -2.5, 12.6, '#89939B', { left: '#A4B0B9' });
    m.box(-10.8, -2.5, 7.0, -5.2, -2.25, 12.0, '#363C42');
    // 4 DIMM Slots (vertical slots to the right of CPU socket)
    for (let i = 0; i < 4; i++) {
      const dx = -2.4 + i * 1.15;
      m.box(dx, -3.2, 5.2, dx + 0.62, -2.2, 15.2, i % 2 === 1 ? '#398A6C' : '#1E2429');
    }
    // M.2 NVMe Connector & mounting standoff
    m.box(-11.0, -3.2, 2.8, -9.8, -2.4, 4.5, '#252B30');
    m.box(-3.6, -3.2, 3.4, -3.0, -2.5, 3.9, '#C7B06B');
    // Reinforced PCIe x16 Slot
    m.box(-14.6, -3.2, 0.2, -3.2, -2.2, 1.3, '#A9B6BF', { left: '#CFDCE6' });
    // Secondary PCIe x4 slot
    m.box(-14.6, -3.2, -2.8, -7.2, -2.3, -2.0, '#1B2024');
    // Chipset heatsink (bottom right)
    m.box(-1.6, -3.2, -5.2, 3.6, -1.7, -0.4, '#444F57', { left: '#5D6B75' });
    // 24-pin ATX power connector (front edge)
    m.box(3.4, -3.2, 4.6, 4.4, -2.1, 10.6, '#181C20', { left: '#374048' });
    // 8-pin EPS CPU power header (top rear)
    m.box(-16.8, -3.2, 15.4, -14.8, -2.2, 16.5, '#181C20');
    parts.motherboard = m.build();
  }

  // 7. CPU (PC-P-004)
  {
    const m = new MeshBuilder();
    // Green package substrate
    m.box(-10.4, -2.25, 7.4, -5.6, -1.9, 11.6, '#2A6E4E');
    // Stepped nickel-plated IHS
    m.box(-9.9, -1.9, 7.9, -6.1, -1.4, 11.1, '#B8C2C8', { left: '#D4DEE4' });
    // Gold orientation triangle (corner indicator)
    m.tri([-10.35, -1.88, 7.45], [-9.7, -1.88, 7.45], [-10.35, -1.88, 8.1], '#E4B84A');
    parts.cpu = m.build();
  }

  // 8. NVMe M.2 SSD
  {
    const m = new MeshBuilder();
    m.box(-10.0, -2.4, 2.9, -3.2, -1.95, 4.4, '#182420', { left: '#23362F' });
    // Controller + NAND packages + label
    m.box(-9.2, -1.95, 3.1, -7.4, -1.72, 4.2, '#40484F');
    m.box(-6.8, -1.95, 3.05, -4.0, -1.72, 4.25, '#34896A');
    m.box(-10.3, -2.35, 3.0, -10.0, -2.05, 4.3, '#D7B04D'); // M-key gold pins
    parts.nvme = m.build();
  }

  // 9. RAM x4 (PC-P-018)
  {
    const m = new MeshBuilder();
    for (let i = 0; i < 4; i++) {
      const dx = -2.35 + i * 1.15;
      // Gold edge PCB base
      m.box(dx, -2.2, 5.4, dx + 0.52, -1.6, 15.0, '#C8A348');
      // Sculpted dark heatspreader
      m.box(dx - 0.04, -1.6, 5.3, dx + 0.56, 0.7, 15.1, '#2D343B', { left: '#4E5B66' });
      // Light metallic top spine (matching pc_cad.jpg & pc_exploded.jpg)
      m.box(dx + 0.05, 0.7, 5.4, dx + 0.47, 1.05, 15.0, '#A7B5BE', { left: '#CBE0D6' });
    }
    parts.ram = m.build();
  }

  // 10. Dual-Tower CPU Heatsink (PC-P-013 - matching pc_cad.jpg & pc_exploded.jpg)
  {
    const m = new MeshBuilder();
    // Coldplate base + mounting bridge
    m.box(-10.1, -1.4, 7.6, -5.9, -0.3, 11.4, '#9AA4AC');
    // Copper heatpipe rails (top & bottom loops)
    m.box(-9.8, -0.4, 6.2, -6.2, 5.4, 6.7, '#B87246');
    m.box(-9.8, -0.4, 12.2, -6.2, 5.4, 12.7, '#B87246');
    // Rear heatsink fin tower (6 crisp fin plates)
    for (let i = 0; i < 6; i++) {
      const z = 5.4 + i * 1.6;
      m.box(-12.6, 0.2, z, -8.4, 5.8, z + 0.9, '#6C757D', { left: '#859099' });
    }
    // Front heatsink fin tower
    for (let i = 0; i < 6; i++) {
      const z = 5.4 + i * 1.6;
      m.box(-7.2, 0.2, z, -3.0, 5.8, z + 0.9, '#6C757D', { left: '#859099' });
    }
    // Top cap plates on both towers
    m.box(-12.7, 0.1, 14.3, -8.3, 5.9, 14.8, '#2F363C');
    m.box(-7.3, 0.1, 14.3, -2.9, 5.9, 14.8, '#2F363C');
    // Center 120mm cooling fan between towers
    m.fan(-7.8, 3.0, 9.8, 7.4, 1.0, 'x', '#22272C', '#475159');
    parts.cooler = m.build();
  }

  // 11. GPU Subassembly (PC-A-002 - matching pc_cad.jpg & pc_exploded.jpg)
  {
    const m = new MeshBuilder();
    // Top brushed backplate (FP_GPU_TopPlate)
    m.box(-18.2, -2.5, 0.65, 5.6, 5.8, 1.1, '#2D343B', { top: '#434E57' });
    // PCB & PCIe connector tongue
    m.box(-13.5, -3.2, 0.35, -3.4, -2.4, 0.85, '#C9A449');
    // Fin stack core (FP_GPU_FinStack)
    for (let i = 0; i < 6; i++) {
      const fx = -17.0 + i * 3.8;
      m.box(fx, -2.1, -1.4, fx + 2.8, 5.3, 0.65, '#8A949D');
    }
    // Sculpted GPU shroud cover (FP_GPU_Cover)
    m.box(-18.3, 5.2, -1.8, 5.7, 6.0, 0.75, '#333B42', { left: '#46515A' });
    m.box(-18.3, -2.4, -2.0, 5.7, 5.4, -1.4, '#2A3137');
    // Accent bar on glass-facing side (like "GIGABYTE" bar in pc_cad.jpg)
    m.box(-12.5, 5.9, -1.1, 0.5, 6.18, 0.25, '#8293A0', { left: '#BAC9D4' });
    // 8-pin PCIe power header on front-top edge
    m.box(1.8, 4.2, 0.7, 4.4, 5.8, 1.6, '#171A1D');
    // Rear I/O metal bracket
    m.box(-19.0, -2.4, -2.0, -18.2, 5.6, 1.3, '#88949E');
    parts.gpu = m.build();
  }

  // 12. Case Fan Subassembly x4 (PC-A-001 - matching pc_exploded.jpg)
  {
    const m = new MeshBuilder();
    // 2 Front intake fans
    m.fan(17.6, 0.0, 8.8, 9.6, 1.9, 'x', '#22282D', '#434E57');
    m.fan(17.6, 0.0, -2.2, 9.6, 1.9, 'x', '#22282D', '#434E57');
    // 1 Rear exhaust fan
    m.fan(-17.8, 0.5, 11.4, 9.2, 1.9, 'x', '#22282D', '#434E57');
    // 1 Lower chamber/airflow fan (as seen in pc_exploded.jpg item 2)
    m.fan(9.5, 4.4, -11.4, 8.6, 1.9, 'y', '#22282D', '#434E57');
    parts.fans = m.build();
  }

  // 13. Front Panel with honeycomb grille + angled top I/O pod (PC-P-007)
  {
    const m = new MeshBuilder();
    // Main front bezel frame (left/right pillars + bottom)
    m.box(19.3, -9.5, -18.0, 21.0, -7.8, 14.2, '#2B3238');
    m.box(19.3, 7.8, -18.0, 21.0, 9.5, 14.2, '#2B3238');
    m.box(19.3, -7.8, -18.0, 21.0, 7.8, -12.5, '#2B3238');
    // Perforated front mesh intake zone (dark grille strips)
    for (let z = -11.8; z <= 13.0; z += 2.6) {
      m.box(19.5, -7.7, z, 20.6, 7.7, z + 1.1, '#1B2024', { front: '#39424A' });
    }
    // Distinctive angled top-front I/O & power pod (exact silhouette from pc_cad.jpg)
    m.box(19.3, -9.5, 14.2, 21.8, 9.5, 17.8, '#343C43', { front: '#434D56', top: '#4B5660' });
    // Angled upper hood
    m.quad([19.3, -9.5, 18.8], [21.8, -9.5, 17.8], [21.8, 9.5, 17.8], [19.3, 9.5, 18.8], '#4C5761');
    m.quad([19.3, -9.5, 17.8], [19.3, -9.5, 18.8], [19.3, 9.5, 18.8], [19.3, 9.5, 17.8], '#2F363C');
    m.tri([19.3, 9.5, 17.8], [21.8, 9.5, 17.8], [19.3, 9.5, 18.8], '#3D474F');
    m.tri([19.3, -9.5, 17.8], [19.3, -9.5, 18.8], [21.8, -9.5, 17.8], '#3D474F');
    // Power button square on the pod face
    m.box(21.65, -1.1, 15.6, 22.0, 1.1, 17.1, '#68B892');
    parts.front = m.build();
  }

  // 14. Top Panel (PC-P-022)
  {
    const m = new MeshBuilder();
    m.box(-19.8, -9.5, 18.8, 19.3, 9.5, 19.9, '#313940', { top: '#3E4850', bottom: '#23282D' });
    // Top ventilation mesh insert
    m.box(-13.5, -5.8, 19.85, 13.5, 5.8, 20.05, '#1D2226', { top: '#272E34', skip: { bottom: true } });
    parts.top = m.build();
  }

  // 15. Right Steel Side Panel (PC-P-021)
  {
    const m = new MeshBuilder();
    m.box(-19.5, -10.1, -17.6, 19.2, -9.5, 18.8, '#2C3338', { right: '#374047', left: '#21262A' });
    parts.sidePanel = m.build();
  }

  // 16. Tempered Glass Side Panel + 4 Thumb Screws (PC-P-008 & PC-P-003)
  {
    const m = new MeshBuilder();
    // Dark metal perimeter frame around the glass window
    m.box(-19.4, 9.45, 16.2, 19.2, 9.95, 18.7, '#252B30', { left: '#343C43' }); // top frame
    m.box(-19.4, 9.45, -17.5, 19.2, 9.95, -15.0, '#252B30', { left: '#343C43' }); // bottom frame
    m.box(-19.4, 9.45, -15.0, -16.8, 9.95, 16.2, '#252B30', { left: '#343C43' }); // rear frame
    m.box(16.6, 9.45, -15.0, 19.2, 9.95, 16.2, '#252B30', { left: '#343C43' }); // front frame
    // Glass pane (special color #7FB5A8 handled with semi-transparency in renderer)
    m.box(-16.8, 9.6, -15.0, 16.6, 9.8, 16.2, '#7FB5A8');
    // 4 Corner Thumb Screws (PC-P-003)
    const screws = [
      [-18.0, 17.4], [17.8, 17.4],
      [-18.0, -16.2], [17.8, -16.2],
    ];
    for (const [sx, sz] of screws) {
      m.cylinder(sx, 10.2, sz, 0.72, 0.75, 'y', 8, '#4D5760', '#707D8A');
    }
    parts.glassPanel = m.build();
  }

  return parts;
}

const output = buildAllParts();
const outPath = path.resolve(process.cwd(), 'assets/desktop-pc-meshes.json');
fs.writeFileSync(outPath, JSON.stringify(output));

let totalVerts = 0;
let totalTris = 0;
for (const [id, mesh] of Object.entries(output)) {
  totalVerts += mesh.vertices.length;
  totalTris += mesh.triangles.length;
  for (const [a, b, c, mat] of mesh.triangles) {
    if (a >= mesh.vertices.length || b >= mesh.vertices.length || c >= mesh.vertices.length || mat >= mesh.colors.length) {
      throw new Error(`Invalid index in ${id}`);
    }
  }
  console.log(`${id.padEnd(12)} verts=${String(mesh.vertices.length).padStart(4)} tris=${String(mesh.triangles.length).padStart(4)}`);
}
console.log(`TOTAL        verts=${String(totalVerts).padStart(4)} tris=${String(totalTris).padStart(4)} bytes=${fs.statSync(outPath).size}`);
