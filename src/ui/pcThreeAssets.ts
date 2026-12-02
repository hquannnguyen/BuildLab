import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Part } from '../domain/catalog';

export type ModelAssetKey =
  | 'case'
  | 'cpu'
  | 'ram'
  | 'cooler'
  | 'nvme'
  | 'sata'
  | 'psu';

const modelModules: Record<ModelAssetKey, unknown> = {
  case: require('../../assets/models/pc-case.glb'),
  cpu: require('../../assets/models/desktop-processor.glb'),
  ram: require('../../assets/models/ram-kit.glb'),
  cooler: require('../../assets/models/cpu-with-cooler.glb'),
  nvme: require('../../assets/models/nvme-ssd.glb'),
  sata: require('../../assets/models/sata-ssd.glb'),
  psu: require('../../assets/models/power-supply.glb'),
};

function resolveModuleUri(mod: unknown): string {
  if (typeof mod === 'string') return mod;
  if (mod && typeof mod === 'object') {
    const record = mod as { uri?: string; default?: string };
    if (typeof record.uri === 'string') return record.uri;
    if (typeof record.default === 'string') return record.default;
  }
  throw new Error('Could not resolve GLB asset URI');
}

const loader = new GLTFLoader();
const cache = new Map<ModelAssetKey, Promise<GLTF>>();

export function loadModelGltf(key: ModelAssetKey): Promise<GLTF> {
  let pending = cache.get(key);
  if (!pending) {
    const uri = resolveModuleUri(modelModules[key]);
    pending = loader.loadAsync(uri);
    cache.set(key, pending);
  }
  return pending;
}

function matchesHierarchy(obj: THREE.Object3D, pred: (name: string) => boolean): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.name && pred(curr.name.replace(/_/g, ' '))) return true;
    curr = curr.parent;
  }
  return false;
}

export function cloneGlbSubtree(
  gltf: GLTF,
  include?: (name: string) => boolean,
  exclude?: (name: string) => boolean,
): THREE.Group {
  const root = new THREE.Group();
  const source = gltf.scene.clone(true);
  if (!include && !exclude) {
    source.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    root.add(source);
    return root;
  }

  source.updateMatrixWorld(true);
  const picked: THREE.Object3D[] = [];
  source.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    if (include && !matchesHierarchy(obj, include)) return;
    if (exclude && matchesHierarchy(obj, exclude)) return;
    picked.push(obj);
  });
  for (const meshObj of picked) {
    const clone = meshObj.clone();
    clone.applyMatrix4(meshObj.matrixWorld);
    clone.castShadow = true;
    clone.receiveShadow = true;
    root.add(clone);
  }
  return root;
}

function makePcbTextures(boardPart?: Extract<Part, { category: 'board' }>) {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const isMsiB660 = boardPart?.id === 'BOARD_MSI_B660M';
  const isDdr5 = boardPart?.memory.includes('DDR5') ?? false;
  const isAm4 = boardPart?.socket === 'AM4';
  const baseColor = isMsiB660 || isDdr5 ? '#16191D' : isAm4 ? '#1B1A22' : '#13211B';
  const traceColor = isMsiB660 ? '#2C333B' : isDdr5 ? '#263342' : isAm4 ? '#352B3B' : '#244A39';
  const boardTitle = boardPart?.name?.toUpperCase() ?? 'ATLAS B660M-PRO';

  // Matte PCB base
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#555555';
  bctx.fillRect(0, 0, size, size);

  // Subtle fiberglass grid weave
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Copper signal traces (socket -> DIMM, socket -> M.2/PCIe, chipset -> SATA)
  const drawTrace = (pts: [number, number][], color = traceColor) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    bctx.strokeStyle = '#999999';
    bctx.lineWidth = 2.2;
    bctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? bctx.moveTo(x, y) : bctx.lineTo(x, y)));
    bctx.stroke();
  };

  for (let i = 0; i < 18; i++) {
    const y = 260 + i * 16;
    drawTrace([[420, y], [580, y], [610, y - 14], [690, y - 14]]);
  }
  for (let i = 0; i < 12; i++) {
    const x = 310 + i * 13;
    drawTrace([[x, 450], [x, 580], [x - 24, 620], [x - 24, 710]]);
  }
  for (let i = 0; i < 10; i++) {
    const y = 730 + i * 14;
    drawTrace([[660, y], [780, y], [820, y + 18], [930, y + 18]]);
  }

  // Silkscreen outlines & labels
  ctx.strokeStyle = 'rgba(220, 238, 228, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  ctx.fillStyle = 'rgba(232, 244, 238, 0.85)';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(boardTitle, 470, 930);
  ctx.font = 'bold 14px monospace';
  ctx.fillText('DIMMA1  A2  B1  B2', 645, 190);
  ctx.fillText(boardPart?.interfaces.includes('NVMe') ? 'M2_1 NVMe' : 'SATA_PORT', 280, 560);
  ctx.fillText('PCI_E1 x16', 180, 675);
  ctx.fillText('CPU_FAN1', 485, 118);
  ctx.fillText('ATX_PWR1', 855, 430);

  // Gold-plated mounting hole pads
  const holes: [number, number][] = [
    [45, 45], [495, 45], [965, 45],
    [45, 510], [495, 510], [965, 510],
    [45, 975], [495, 975], [965, 975],
  ];
  for (const [hx, hy] of holes) {
    ctx.fillStyle = '#C8A348';
    ctx.beginPath();
    ctx.arc(hx, hy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0D1512';
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = 4;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  return { colorTex, bumpTex };
}

/**
 * Builds a realistic mATX/ATX motherboard in local coordinates:
 * - PCB plane on XZ (0.244m x 0.244m), component side facing +Y
 * - -Z = Rear I/O edge, +Z = Front 24-pin edge
 * - +X = Top edge, -X = Bottom PCIe edge
 *
 * Child anchor coordinates in this local space:
 * - CPU Socket center: (0.012, 0.004, -0.028)
 * - DIMM A2 slot center: (0.012, 0.002, 0.0555)
 * - M.2 NVMe slot center: (-0.046, 0.002, -0.028)
 * - PCIe x16 slot center: (-0.072, 0.002, -0.044)
 */
export function buildMotherboardGroup(boardPart?: Extract<Part, { category: 'board' }>): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Motherboard_Root';

  const { colorTex, bumpTex } = makePcbTextures(boardPart);
  const pcbMat = new THREE.MeshStandardMaterial({
    map: colorTex,
    bumpMap: bumpTex,
    bumpScale: 0.0008,
    roughness: 0.48,
    metalness: 0.18,
  });

  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.244, 0.0024, 0.244), pcbMat);
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  group.add(pcb);

  const isMsi = boardPart?.id === 'BOARD_MSI_B660M' || boardPart?.id === 'BOARD_MSI_B650M';
  const isAm4 = boardPart?.socket === 'AM4';
  const isDdr5 = boardPart?.memory.includes('DDR5') ?? false;
  const supportsNvme = boardPart?.interfaces.includes('NVMe') ?? true;

  const darkMetal = new THREE.MeshStandardMaterial({ color: isMsi ? 0x2c3238 : 0x353d44, metalness: 0.78, roughness: 0.34 });
  const brushedAlu = new THREE.MeshStandardMaterial({ color: isMsi ? 0xa3aeb8 : 0x8d99a4, metalness: 0.85, roughness: 0.28 });
  const darkPlastic = new THREE.MeshStandardMaterial({ color: 0x1a1f24, metalness: 0.1, roughness: 0.6 });
  const accentPlastic = new THREE.MeshStandardMaterial({
    color: isDdr5 ? 0x4b6399 : isAm4 ? 0x996038 : 0x2f7d60,
    metalness: 0.15,
    roughness: 0.5,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd6b04d, metalness: 0.9, roughness: 0.25 });

  // Rear I/O Aluminum Armor Shroud + Ports (-Z edge)
  const ioShroud = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.028, 0.036), isMsi ? brushedAlu : darkMetal);
  ioShroud.position.set(0.034, 0.015, -0.102);
  ioShroud.castShadow = true;
  group.add(ioShroud);

  // VRM Heatsink fins (Top +X edge)
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.011), brushedAlu);
    fin.position.set(0.095, 0.010, -0.072 + i * 0.016);
    fin.castShadow = true;
    group.add(fin);
  }

  // VRM Chokes & Capacitors around CPU socket
  const capGeo = new THREE.CylinderGeometry(0.0032, 0.0032, 0.0085, 12);
  const chokeGeo = new THREE.BoxGeometry(0.009, 0.006, 0.009);
  for (let i = 0; i < 7; i++) {
    const choke = new THREE.Mesh(chokeGeo, darkMetal);
    choke.position.set(0.068, 0.004, -0.072 + i * 0.014);
    group.add(choke);
    const cap = new THREE.Mesh(capGeo, brushedAlu);
    cap.position.set(0.056, 0.0055, -0.072 + i * 0.014);
    group.add(cap);
  }

  // CPU Socket (LGA ILM frame for LGA1700/AM5 vs ZIF PGA + twin retention brackets for AM4)
  const socketGroup = new THREE.Group();
  socketGroup.position.set(0.012, 0.002, -0.028);
  const socketBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.003, 0.044),
    isAm4 ? new THREE.MeshStandardMaterial({ color: 0xd8d3c2, roughness: 0.55 }) : darkPlastic,
  );
  socketGroup.add(socketBed);

  if (isAm4) {
    // Classic AM4 twin plastic cooler retention brackets above & below socket
    for (const dx of [-0.033, 0.033]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.008, 0.056), darkPlastic);
      bracket.position.set(dx, 0.004, 0);
      socketGroup.add(bracket);
    }
  } else {
    const ilmFrame = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.0035, 0.050), brushedAlu);
    ilmFrame.position.y = 0.0012;
    socketGroup.add(ilmFrame);
    const ilmInner = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0042, 0.036), new THREE.MeshStandardMaterial({
      color: 0x26292d,
      metalness: 0.45,
      roughness: 0.4,
    }));
    ilmInner.position.y = 0.0015;
    socketGroup.add(ilmInner);
  }
  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0011, 0.048, 8), brushedAlu);
  lever.rotation.x = Math.PI / 2;
  lever.position.set(0.027, 0.0035, 0);
  socketGroup.add(lever);
  group.add(socketGroup);

  // 4 DIMM Slots running along X, stacked along Z (+Z side of socket)
  for (let i = 0; i < 4; i++) {
    const zPos = 0.045 + i * 0.0105;
    const slotMat = i === 1 || i === 3 ? accentPlastic : darkPlastic;
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.0075, 0.0052), slotMat);
    slot.position.set(0.012, 0.005, zPos);
    slot.castShadow = true;
    group.add(slot);
    for (const dir of [-1, 1]) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.009, 0.0065), brushedAlu);
      latch.position.set(0.012 + dir * 0.072, 0.0055, zPos);
      group.add(latch);
    }
  }

  // M.2 NVMe Slot & Standoff (omitted if SATA-only board like Board Cedar)
  if (supportsNvme) {
    const m2Header = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.0045, 0.007), darkPlastic);
    m2Header.position.set(-0.046, 0.003, -0.068);
    group.add(m2Header);
    const m2Standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.005, 8), goldMat);
    m2Standoff.position.set(-0.046, 0.0035, 0.012);
    group.add(m2Standoff);

    if (isMsi) {
      // M.2 Shield Frozr accent strip outline next to M2_1
      const shieldBar = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.004, 0.078), brushedAlu);
      shieldBar.position.set(-0.032, 0.003, -0.028);
      group.add(shieldBar);
    }
  }

  // Reinforced PCIe x16 Slot + Secondary PCIe x4
  const pcie16 = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.008, 0.092), brushedAlu);
  pcie16.position.set(-0.072, 0.005, -0.044);
  pcie16.castShadow = true;
  group.add(pcie16);
  const pcieSlotInner = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0085, 0.086), darkPlastic);
  pcieSlotInner.position.set(-0.072, 0.0052, -0.044);
  group.add(pcieSlotInner);

  const pcie4 = new THREE.Mesh(new THREE.BoxGeometry(0.0075, 0.0065, 0.048), darkPlastic);
  pcie4.position.set(-0.098, 0.004, -0.062);
  group.add(pcie4);

  // Chipset Heatsink (bottom-front quadrant)
  const chipset = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.010, 0.052), isMsi ? brushedAlu : darkMetal);
  chipset.position.set(-0.075, 0.006, 0.068);
  chipset.castShadow = true;
  group.add(chipset);

  // CR2032 CMOS Battery
  const cmosHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 20), darkPlastic);
  cmosHolder.position.set(-0.045, 0.003, 0.032);
  group.add(cmosHolder);
  const cmosCell = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.0046, 20), brushedAlu);
  cmosCell.position.set(-0.045, 0.0034, 0.032);
  group.add(cmosCell);

  // 24-Pin ATX Power Header (+Z edge) & 8-Pin EPS Header (+X rear)
  const atx24 = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.010), darkPlastic);
  atx24.position.set(0.015, 0.007, 0.112);
  group.add(atx24);
  const eps8 = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.011, 0.022), darkPlastic);
  eps8.position.set(0.110, 0.0065, -0.098);
  group.add(eps8);

  // CPU_FAN1, PUMP_FAN1, SATA5~6, JFP1 & JUSB3 headers
  const cpuFanHdr = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.005), darkPlastic);
  cpuFanHdr.position.set(0.068, 0.004, 0.025);
  const pumpFanHdr = cpuFanHdr.clone();
  pumpFanHdr.position.set(0.095, 0.004, 0.045);
  const sataHdr = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.012), darkPlastic);
  sataHdr.position.set(-0.092, 0.005, 0.110);
  const jfp1Hdr = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.018), goldMat);
  jfp1Hdr.position.set(-0.110, 0.004, 0.032);
  const jusb3Hdr = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.009, 0.024), accentPlastic);
  jusb3Hdr.position.set(-0.108, 0.0055, 0.072);
  group.add(cpuFanHdr, pumpFanHdr, sataHdr, jfp1Hdr, jusb3Hdr);

  return group;
}

/**
 * Builds a socket-accurate 3D CPU model (Intel LGA1700 rectangular IHS,
 * AMD AM4 PGA with visible gold pin array underneath, or AMD AM5 notched IHS).
 */
export function buildCpuVariantGroup(cpuPart: Part | undefined, cpuGltf?: GLTF): THREE.Group {
  const socket = cpuPart?.category === 'cpu' ? cpuPart.socket : 'LGA1700';

  if (socket === 'LGA1700' && cpuGltf) {
    const group = cloneGlbSubtree(cpuGltf, (n) => n === 'Processor');
    if (cpuPart?.id === 'CPU_I7_13700K') {
      // Slightly cooler platinum/titanium tint for i7
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material && (mesh.material as THREE.MeshStandardMaterial).metalness > 0.4) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.color.setHex(0xd2dce6);
          mesh.material = mat;
        }
      });
    }
    return group;
  }

  const group = new THREE.Group();
  const substrateMat = new THREE.MeshStandardMaterial({
    color: socket === 'AM5' ? 0x1b4738 : 0x1c593c,
    roughness: 0.45,
    metalness: 0.2,
  });
  const ihsMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd2,
    metalness: 0.88,
    roughness: 0.24,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd8b34e,
    metalness: 0.92,
    roughness: 0.22,
  });

  // Substrate (40mm x 40mm)
  const sub = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.0018, 0.040), substrateMat);
  sub.position.y = 0.0014;
  sub.castShadow = true;
  group.add(sub);

  // Gold alignment triangle on corner
  const triGeo = new THREE.ConeGeometry(0.0022, 0.0005, 3);
  const tri = new THREE.Mesh(triGeo, goldMat);
  tri.position.set(-0.017, 0.0024, 0.017);
  group.add(tri);

  if (socket === 'AM5') {
    // Signature AM5 notched octopus-cutout IHS
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.0026, 0.025), ihsMat);
    core.position.y = 0.0036;
    group.add(core);
    for (const [ax, az] of [[0, 0.014], [0, -0.014], [0.014, 0], [-0.014, 0]]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(ax === 0 ? 0.012 : 0.008, 0.0026, az === 0 ? 0.012 : 0.008), ihsMat);
      arm.position.set(ax, 0.0036, az);
      group.add(arm);
    }
  } else {
    // AM4 square IHS + gold PGA pin grid underneath
    const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.033, 0.0025, 0.033), ihsMat);
    ihs.position.y = 0.0035;
    ihs.castShadow = true;
    group.add(ihs);

    const pinGeo = new THREE.CylinderGeometry(0.00035, 0.00035, 0.0020, 4);
    const count = 9;
    const pins = new THREE.InstancedMesh(pinGeo, goldMat, count * count);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let ix = 0; ix < count; ix++) {
      for (let iz = 0; iz < count; iz++) {
        if (ix >= 3 && ix <= 5 && iz >= 3 && iz <= 5) {
          dummy.scale.setScalar(0);
        } else {
          dummy.scale.setScalar(1);
          dummy.position.set(-0.015 + ix * 0.00375, -0.0003, -0.015 + iz * 0.00375);
        }
        dummy.updateMatrix();
        pins.setMatrixAt(idx++, dummy.matrix);
      }
    }
    group.add(pins);
  }

  return group;
}

/**
 * Builds a detailed Dual-Fan Graphics Card (GPU) in local coordinates:
 * - Length along Z (rear -0.115 to front +0.115)
 * - Thickness along Y, Width extending in -X (from motherboard at +X toward glass at -X)
 */
export function buildGpuGroup(tripleFan = false): THREE.Group {
  const group = new THREE.Group();
  group.name = 'GPU_Subassembly';

  const shroudMat = new THREE.MeshStandardMaterial({ color: 0x262c32, metalness: 0.45, roughness: 0.42 });
  const backplateMat = new THREE.MeshStandardMaterial({ color: 0x353e46, metalness: 0.72, roughness: 0.34 });
  const finMat = new THREE.MeshStandardMaterial({ color: 0x9ba6b0, metalness: 0.88, roughness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x76e0aa, metalness: 0.3, roughness: 0.35, emissive: 0x164a33 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd6b04d, metalness: 0.9, roughness: 0.25 });

  const totalLen = tripleFan ? 0.286 : 0.228;
  const rearZ = -0.114;
  const frontZ = rearZ + totalLen;
  const zCenter = (rearZ + frontZ) / 2;
  const finCount = tripleFan ? 22 : 18;

  // Backplate
  const backplate = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.003, totalLen - 0.002), backplateMat);
  backplate.position.set(-0.045, 0.018, zCenter);
  backplate.castShadow = true;
  group.add(backplate);

  // Fin stack
  for (let i = 0; i < finCount; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.024, 0.0022), finMat);
    const z = rearZ + 0.012 + (i * (totalLen - 0.024)) / (finCount - 1);
    fin.position.set(-0.044, 0.004, z);
    group.add(fin);
  }

  // Shroud & glass-facing side fascia
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.009, totalLen + 0.002), shroudMat);
  shroud.position.set(-0.046, -0.011, zCenter);
  shroud.castShadow = true;
  group.add(shroud);

  // Cooling fans visible under shroud (-Y)
  const fanCount = tripleFan ? 3 : 2;
  for (let f = 0; f < fanCount; f++) {
    const zFan = rearZ + ((f + 0.5) * totalLen) / fanCount;
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.005, 18), backplateMat);
    fanHub.position.set(-0.046, -0.0145, zFan);
    group.add(fanHub);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0022, 8, 28), shroudMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-0.046, -0.0155, zFan);
    group.add(ring);

    for (let b = 0; b < 7; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0018, 0.024), shroudMat);
      const ang = (b * Math.PI * 2) / 7;
      blade.position.set(-0.046 + Math.cos(ang) * 0.021, -0.0145, zFan + Math.sin(ang) * 0.021);
      blade.rotation.y = -ang + 0.35;
      blade.rotation.z = 0.22;
      group.add(blade);
    }
  }

  const sideFascia = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.028, totalLen), shroudMat);
  sideFascia.position.set(-0.094, 0.003, zCenter);
  group.add(sideFascia);

  // Accent light bar facing glass (-X)
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.0045, tripleFan ? 0.13 : 0.09), accentMat);
  bar.position.set(-0.097, 0.008, zCenter - 0.01);
  group.add(bar);

  // PCIe x16 gold edge connector plugging into motherboard (+X), fixed relative to rear I/O bracket
  const pcieTongue = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0025, 0.085), goldMat);
  pcieTongue.position.set(0.006, 0.015, rearZ + 0.102);
  group.add(pcieTongue);

  // Auxiliary PCIe power socket on top edge near front end
  const auxSocket = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, tripleFan ? 0.026 : 0.018), shroudMat);
  auxSocket.position.set(-0.082, 0.019, frontZ - 0.042);
  group.add(auxSocket);

  // Rear PCIe I/O bracket (-Z), fixed at rearZ so longer cards only extend forward (+Z)
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.036, 0.003), finMat);
  bracket.position.set(-0.044, 0.002, rearZ - 0.002);
  group.add(bracket);

  return group;
}

/** Builds a 120mm PWM case fan with frame, curved blades, hub, rubber pads, and 4-pin cable. */
export function buildCaseFanGroup(size = 0.12): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1e23, roughness: 0.45, metalness: 0.25 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x262d34, roughness: 0.35, metalness: 0.3 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x2d8a64, roughness: 0.65 });
  const depth = 0.025;
  const half = size / 2;
  const wall = 0.01;

  const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(size, depth, wall), frameMat);
  hBar1.position.set(0, 0, -half + wall / 2);
  const hBar2 = hBar1.clone();
  hBar2.position.set(0, 0, half - wall / 2);
  const vBar1 = new THREE.Mesh(new THREE.BoxGeometry(wall, depth, size - wall * 2), frameMat);
  vBar1.position.set(-half + wall / 2, 0, 0);
  const vBar2 = vBar1.clone();
  vBar2.position.set(half - wall / 2, 0, 0);
  group.add(hBar1, hBar2, vBar1, vBar2);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.012, depth + 0.002, 0.012), padMat);
      pad.position.set(sx * (half - 0.006), 0, sz * (half - 0.006));
      group.add(pad);
    }
  }

  const shroudRing = new THREE.Mesh(new THREE.TorusGeometry(half - 0.01, 0.0045, 10, 32), frameMat);
  shroudRing.rotation.x = Math.PI / 2;
  group.add(shroudRing);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, depth * 0.72, 24), frameMat);
  group.add(hub);

  for (let i = 0; i < 7; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.003, half - 0.022), bladeMat);
    const angle = (i * Math.PI * 2) / 7;
    blade.position.set(Math.sin(angle) * (half * 0.52), 0, Math.cos(angle) * (half * 0.52));
    blade.rotation.y = angle;
    blade.rotation.z = 0.42;
    group.add(blade);
  }

  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(half - 0.005, 0, half - 0.02),
    new THREE.Vector3(half + 0.025, -0.008, half + 0.012),
    new THREE.Vector3(half + 0.038, -0.012, half + 0.035),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 12, 0.0022, 8, false), frameMat);
  group.add(cable);
  const headerPlug = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.005, 0.008), frameMat);
  headerPlug.position.set(half + 0.04, -0.012, half + 0.037);
  group.add(headerPlug);

  return group;
}

/** Builds a Dual-Tower 6-heatpipe CPU air cooler with two fin stacks, copper pipes, and dual 120mm fans. */
export function buildDualTowerCoolerGroup(): THREE.Group {
  const group = new THREE.Group();
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xc97341, metalness: 0.88, roughness: 0.28 });
  const finMat = new THREE.MeshStandardMaterial({ color: 0xc5ccd4, metalness: 0.82, roughness: 0.25 });
  const topCapMat = new THREE.MeshStandardMaterial({ color: 0x1d2328, metalness: 0.45, roughness: 0.4 });

  const coldplate = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.012, 0.042), copperMat);
  coldplate.position.set(0, 0.006, 0);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.004, 0.016), finMat);
  bridge.position.set(0, 0.012, 0);
  group.add(coldplate, bridge);

  for (const zTower of [-0.032, 0.032]) {
    const finCount = 16;
    for (let i = 0; i < finCount; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.0018, 0.042), finMat);
      fin.position.set(0, 0.034 + i * 0.0065, zTower);
      fin.castShadow = true;
      group.add(fin);
    }
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.004, 0.044), topCapMat);
    topCap.position.set(0, 0.139, zTower);
    group.add(topCap);
  }

  for (let p = 0; p < 6; p++) {
    const x = -0.025 + p * 0.01;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0.145, -0.032),
      new THREE.Vector3(x, 0.024, -0.032),
      new THREE.Vector3(x, 0.006, 0),
      new THREE.Vector3(x, 0.024, 0.032),
      new THREE.Vector3(x, 0.145, 0.032),
    ]);
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0028, 8, false), copperMat);
    group.add(pipe);
  }

  for (const zFan of [0, 0.068]) {
    const fan = buildCaseFanGroup(0.115);
    fan.rotation.x = Math.PI / 2;
    fan.position.set(0, 0.086, zFan);
    group.add(fan);
  }

  return group;
}

/** Builds a 240mm AIO liquid cooler (CPU waterblock pump, dual braided tubes, 240mm radiator + 2 fans). */
export function buildAio240Group(): THREE.Group {
  const group = new THREE.Group();
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x1c2329, metalness: 0.45, roughness: 0.38 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xc97341, metalness: 0.88, roughness: 0.26 });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x2ecc71,
    emissive: 0x1e8449,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x161a1d, roughness: 0.72, metalness: 0.12 });
  const radMat = new THREE.MeshStandardMaterial({ color: 0x23292f, metalness: 0.55, roughness: 0.45 });

  const blockPos = new THREE.Vector3(0.085, 0.022, 0.015);
  const copperPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 24), copperMat);
  copperPlate.position.set(blockPos.x, 0.002, blockPos.z);
  const pumpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.036, 28), blockMat);
  pumpBody.position.copy(blockPos);
  pumpBody.castShadow = true;
  const pumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0025, 10, 28), ringMat);
  pumpRing.rotation.x = Math.PI / 2;
  pumpRing.position.set(blockPos.x, 0.041, blockPos.z);
  group.add(copperPlate, pumpBody, pumpRing);

  const radPos = new THREE.Vector3(-0.075, 0.095, 0);
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.028, 0.272), radMat);
  radiator.position.copy(radPos);
  radiator.castShadow = true;
  group.add(radiator);

  for (const zFan of [-0.062, 0.062]) {
    const fan = buildCaseFanGroup(0.118);
    fan.position.set(radPos.x, radPos.y - 0.026, zFan);
    group.add(fan);
  }

  for (const zOffset of [-0.014, 0.014]) {
    const tubeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(blockPos.x - 0.028, 0.025, blockPos.z + zOffset),
      new THREE.Vector3(0.02, 0.062, blockPos.z + zOffset * 1.4),
      new THREE.Vector3(-0.02, 0.115, 0.105 + zOffset * 0.7),
      new THREE.Vector3(radPos.x, radPos.y, 0.125 + zOffset * 0.5),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 28, 0.0052, 10, false), tubeMat);
    tube.castShadow = true;
    group.add(tube);
  }

  return group;
}

/**
 * Builds an M.2 NVMe SSD 3D model:
 * - `DRIVE_NVME`: bare M.2 2280 PCB (`Nvme_Ssd` only).
 * - `DRIVE_NVME_2TB`: `Nvme_Ssd` + aluminum `Heatsink` (either seated on top when `mountedOnBoard` is true,
 *   or placed side-by-side symmetrically around z = 0 for exploded inspection in Part3DViewer).
 */
export function buildNvmeVariantGroup(
  nvmePart: Part | undefined,
  nvmeGltf: GLTF,
  mountedOnBoard = false,
): THREE.Group {
  const group = new THREE.Group();
  const pcb = cloneGlbSubtree(nvmeGltf, (n) => n === 'Nvme Ssd');
  group.add(pcb);

  if (nvmePart?.id === 'DRIVE_NVME_2TB') {
    const heatsink = cloneGlbSubtree(nvmeGltf, (n) => n === 'Heatsink');
    if (mountedOnBoard) {
      heatsink.position.set(0, 0.0022, -0.034);
    } else {
      // Symmetrical side-by-side layout around z = 0: SSD at z = -0.017, Heatsink at z = +0.017
      pcb.position.set(0, 0, -0.017);
      heatsink.position.set(0, 0, -0.017);
    }
    group.add(heatsink);
  }
  return group;
}

function addMultiStrandBundle(
  target: THREE.Group,
  points: THREE.Vector3[],
  strandCount: number,
  spread: number,
  radius: number,
  mat: THREE.Material,
  spreadAxis: 'x' | 'z' = 'x',
) {
  for (let i = 0; i < strandCount; i++) {
    const offset = strandCount === 1 ? 0 : ((i / (strandCount - 1)) - 0.5) * spread;
    const shifted = points.map((p) =>
      new THREE.Vector3(
        p.x + (spreadAxis === 'x' ? offset : 0),
        p.y,
        p.z + (spreadAxis === 'z' ? offset : 0),
      ),
    );
    const curve = new THREE.CatmullRomCurve3(shifted);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, radius, 8, false), mat);
    tube.castShadow = true;
    target.add(tube);
  }
}

/** Builds a standalone 3D cable assembly for catalog / part inspection. */
export function buildSingleCableGroup(
  variant: 'atx24' | 'eps8' | 'pcie8' | 'sata' | 'frontio',
): THREE.Group {
  const group = new THREE.Group();
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x181c20, roughness: 0.72, metalness: 0.1 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x2ecc71, roughness: 0.5, metalness: 0.15 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb93832, roughness: 0.45, metalness: 0.1 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2665ad, roughness: 0.42, metalness: 0.15 });
  const plugMat = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.4, metalness: 0.2 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0x45525e, roughness: 0.35, metalness: 0.35 });
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xd8b34e, metalness: 0.9, roughness: 0.25 });

  if (variant === 'atx24') {
    const pts = [
      new THREE.Vector3(-0.075, 0.015, 0),
      new THREE.Vector3(-0.035, 0.042, 0.018),
      new THREE.Vector3(0.025, 0.036, -0.012),
      new THREE.Vector3(0.075, 0.012, 0),
    ];
    addMultiStrandBundle(group, pts, 6, 0.036, 0.0022, sleeveMat, 'z');
    addMultiStrandBundle(group, pts, 2, 0.012, 0.0022, accentMat, 'z');

    const mbPlug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.048), plugMat);
    mbPlug.position.set(-0.082, 0.015, 0);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.012), combMat);
    clip.position.set(-0.082, 0.025, 0);
    const mbPins = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.011, 0.042), pinMat);
    mbPins.position.set(-0.09, 0.015, 0);
    const psuPlug = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.042), plugMat);
    psuPlug.position.set(0.082, 0.012, 0);
    const comb1 = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.042), combMat);
    comb1.position.set(-0.035, 0.042, 0.018);
    const comb2 = comb1.clone();
    comb2.position.set(0.025, 0.036, -0.012);
    group.add(mbPlug, clip, mbPins, psuPlug, comb1, comb2);
    return group;
  }

  if (variant === 'eps8' || variant === 'pcie8') {
    const pts = [
      new THREE.Vector3(-0.07, 0.012, 0),
      new THREE.Vector3(-0.02, 0.042, 0.015),
      new THREE.Vector3(0.03, 0.032, -0.01),
      new THREE.Vector3(0.07, 0.012, 0),
    ];
    addMultiStrandBundle(group, pts, 4, 0.018, 0.0021, sleeveMat, 'z');
    addMultiStrandBundle(group, pts, 1, 0, 0.0021, variant === 'pcie8' ? accentMat : pinMat, 'z');
    // Split 4+4 (EPS) or 6+2 (PCIe) plugs on target side
    const leftW = variant === 'eps8' ? 0.011 : 0.016;
    const rightW = variant === 'eps8' ? 0.011 : 0.007;
    const plugA = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.014, leftW), plugMat);
    plugA.position.set(-0.078, 0.012, -0.007);
    const plugB = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.014, rightW), variant === 'pcie8' ? combMat : plugMat);
    plugB.position.set(-0.078, 0.012, 0.009);
    const psuPlug = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.024), plugMat);
    psuPlug.position.set(0.078, 0.012, 0);
    group.add(plugA, plugB, psuPlug);
    return group;
  }

  if (variant === 'sata') {
    // Red flat SATA Data cable + Black 15-pin SATA Power cable side-by-side
    const dataPts = [
      new THREE.Vector3(-0.068, 0.01, -0.018),
      new THREE.Vector3(-0.015, 0.032, -0.022),
      new THREE.Vector3(0.035, 0.025, -0.014),
      new THREE.Vector3(0.068, 0.01, -0.018),
    ];
    addMultiStrandBundle(group, dataPts, 2, 0.0045, 0.0022, redMat, 'z');
    const dataPlug1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.007, 0.015), plugMat);
    dataPlug1.position.set(-0.075, 0.01, -0.018);
    const dataPlug2 = dataPlug1.clone();
    dataPlug2.position.set(0.075, 0.01, -0.018);

    const pwrPts = [
      new THREE.Vector3(-0.068, 0.01, 0.018),
      new THREE.Vector3(-0.015, 0.028, 0.024),
      new THREE.Vector3(0.035, 0.022, 0.014),
      new THREE.Vector3(0.068, 0.01, 0.018),
    ];
    addMultiStrandBundle(group, pwrPts, 5, 0.015, 0.0017, sleeveMat, 'z');
    const pwrPlug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.007, 0.026), plugMat);
    pwrPlug.position.set(-0.075, 0.01, 0.018);
    const psuPlug = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.012, 0.018), plugMat);
    psuPlug.position.set(0.075, 0.01, 0.018);
    group.add(dataPlug1, dataPlug2, pwrPlug, psuPlug);
    return group;
  }

  // frontio: Blue JUSB3 + slim JFP1 F_PANEL breakout
  const usbPts = [
    new THREE.Vector3(-0.068, 0.012, -0.016),
    new THREE.Vector3(0, 0.036, -0.018),
    new THREE.Vector3(0.068, 0.012, -0.014),
  ];
  addMultiStrandBundle(group, usbPts, 2, 0.006, 0.0028, sleeveMat, 'z');
  const usbPlug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.024), blueMat);
  usbPlug.position.set(-0.075, 0.012, -0.016);

  const jfpPts = [
    new THREE.Vector3(-0.068, 0.01, 0.016),
    new THREE.Vector3(0, 0.028, 0.022),
    new THREE.Vector3(0.068, 0.01, 0.014),
  ];
  addMultiStrandBundle(group, jfpPts, 3, 0.009, 0.0014, sleeveMat, 'z');
  addMultiStrandBundle(group, jfpPts, 1, 0, 0.0015, accentMat, 'z');
  const pwrSw = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.006), accentMat);
  pwrSw.position.set(-0.074, 0.01, 0.012);
  const rstSw = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.006), redMat);
  rstSw.position.set(-0.074, 0.01, 0.021);
  group.add(usbPlug, pwrSw, rstSw);
  return group;
}

/**
 * World-space PSU + Front I/O + Fan/SATA wiring harness tailored to `pc-case.glb`
 * and upright motherboard (`BOARD_SEATED_POS = (0.030, 0.282, -0.055)`).
 */
export function buildCaseWiringHarnessParts(options?: {
  withGpu?: boolean;
  tripleGpu?: boolean;
  withSata?: boolean;
}): {
  atx: THREE.Group;
  eps: THREE.Group;
  pcie: THREE.Group;
  sataIo: THREE.Group;
  all: THREE.Group;
} {
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x161a1e, roughness: 0.68, metalness: 0.14 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x2db87a, roughness: 0.48, metalness: 0.2 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb93832, roughness: 0.45, metalness: 0.15 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2665ad, roughness: 0.42, metalness: 0.18 });
  const plugMat = new THREE.MeshStandardMaterial({ color: 0x101316, roughness: 0.4, metalness: 0.25 });

  // 1. 24-Pin ATX Cable (PSU -> rear tray -> ATX_PWR1 at (0.023, 0.297, 0.057))
  const atx = new THREE.Group();
  atx.name = 'Cable_ATX24';
  const atxPts = [
    new THREE.Vector3(0.012, 0.297, 0.057),
    new THREE.Vector3(-0.006, 0.297, 0.078),
    new THREE.Vector3(0.038, 0.285, 0.098),
    new THREE.Vector3(0.050, 0.165, 0.088),
    new THREE.Vector3(0.022, 0.055, -0.055),
  ];
  addMultiStrandBundle(atx, atxPts, 6, 0.028, 0.0021, sleeveMat, 'x');
  addMultiStrandBundle(atx, atxPts, 2, 0.010, 0.0021, accentMat, 'x');
  const atxPlug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.048, 0.012), plugMat);
  atxPlug.position.set(0.016, 0.297, 0.057);
  atx.add(atxPlug);

  // 2. 8-Pin EPS CPU Cable (PSU -> top-left CPU_PWR1 at (0.0235, 0.392, -0.153))
  const eps = new THREE.Group();
  eps.name = 'Cable_EPS8';
  const epsPts = [
    new THREE.Vector3(0.014, 0.392, -0.153),
    new THREE.Vector3(0.002, 0.415, -0.153),
    new THREE.Vector3(0.046, 0.422, -0.140),
    new THREE.Vector3(0.052, 0.230, -0.130),
    new THREE.Vector3(0.024, 0.058, -0.075),
  ];
  addMultiStrandBundle(eps, epsPts, 4, 0.012, 0.0019, sleeveMat, 'z');
  const epsPlug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.022), plugMat);
  epsPlug.position.set(0.017, 0.392, -0.153);
  eps.add(epsPlug);

  // 3. 8-Pin PCIe VGA Cable (PSU -> shroud cutout -> GPU aux socket)
  const pcie = new THREE.Group();
  pcie.name = 'Cable_PCIE8';
  if (options?.withGpu !== false) {
    const auxZ = options?.tripleGpu ? 0.042 : -0.016;
    const pciePts = [
      new THREE.Vector3(-0.063, 0.214, auxZ),
      new THREE.Vector3(-0.075, 0.165, auxZ + 0.008),
      new THREE.Vector3(-0.020, 0.118, 0.025),
      new THREE.Vector3(0.012, 0.055, -0.050),
    ];
    addMultiStrandBundle(pcie, pciePts, 4, 0.012, 0.0020, sleeveMat, 'z');
    addMultiStrandBundle(pcie, pciePts, 1, 0, 0.0020, accentMat, 'z');
    const pciePlug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.020), plugMat);
    pciePlug.position.set(-0.063, 0.208, auxZ);
    pcie.add(pciePlug);
  }

  // 4. SATA Data/Power + Front I/O JUSB3/JFP1 + CPU Fan PWM
  const sataIo = new THREE.Group();
  sataIo.name = 'Cable_SATA_IO';
  // USB 3.0 & JFP1 from lower board edge to front-top case panel
  const usbPts = [
    new THREE.Vector3(0.014, 0.174, 0.017),
    new THREE.Vector3(0.006, 0.155, 0.040),
    new THREE.Vector3(0.044, 0.155, 0.075),
    new THREE.Vector3(0.042, 0.410, 0.155),
  ];
  addMultiStrandBundle(sataIo, usbPts, 2, 0.005, 0.0024, sleeveMat, 'z');
  const usbPlug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.010, 0.022), blueMat);
  usbPlug.position.set(0.017, 0.174, 0.017);
  sataIo.add(usbPlug);

  const jfpPts = [
    new THREE.Vector3(0.016, 0.172, -0.023),
    new THREE.Vector3(0.040, 0.145, 0.015),
    new THREE.Vector3(0.045, 0.390, 0.155),
  ];
  addMultiStrandBundle(sataIo, jfpPts, 2, 0.006, 0.0014, accentMat, 'x');

  // CPU_FAN1 thin 4-pin lead
  const fanPts = [
    new THREE.Vector3(0.002, 0.318, -0.068),
    new THREE.Vector3(0.006, 0.342, -0.048),
    new THREE.Vector3(0.022, 0.350, -0.030),
  ];
  addMultiStrandBundle(sataIo, fanPts, 2, 0.003, 0.0012, sleeveMat, 'z');

  if (options?.withSata !== false) {
    // Red SATA Data from board SATA5~6 (0.024, 0.190, 0.055) -> lower SSD tray (0.036, 0.135, 0.110)
    const sataDataPts = [
      new THREE.Vector3(0.016, 0.190, 0.055),
      new THREE.Vector3(0.002, 0.165, 0.075),
      new THREE.Vector3(0.028, 0.135, 0.095),
    ];
    addMultiStrandBundle(sataIo, sataDataPts, 2, 0.004, 0.0020, redMat, 'x');
    const sataPwrPts = [
      new THREE.Vector3(0.022, 0.055, -0.045),
      new THREE.Vector3(0.034, 0.075, 0.045),
      new THREE.Vector3(0.032, 0.125, 0.098),
    ];
    addMultiStrandBundle(sataIo, sataPwrPts, 3, 0.008, 0.0016, sleeveMat, 'x');
  }

  const all = new THREE.Group();
  all.name = 'Case_Wiring_Harness';
  all.add(atx, eps, pcie, sataIo);
  return { atx, eps, pcie, sataIo, all };
}

/** Builds gleams of 7 motherboard M3 screws, 4 PSU 6-32 screws, and 2 PCIe bracket thumbscrews. */
export function buildScrewSetGroup(): THREE.Group {
  const group = new THREE.Group();
  const silverScrewMat = new THREE.MeshStandardMaterial({ color: 0xd0d8e0, metalness: 0.92, roughness: 0.22 });
  const blackScrewMat = new THREE.MeshStandardMaterial({ color: 0x262b30, metalness: 0.78, roughness: 0.32 });
  const m3Geo = new THREE.CylinderGeometry(0.0034, 0.0034, 0.0032, 12);
  m3Geo.rotateZ(Math.PI / 2);

  // 7 M3 Motherboard corner/edge screws aligned with standoffs
  const mbScrews: [number, number][] = [
    [0.39, -0.16], [0.39, -0.05], [0.39, 0.05],
    [0.28, -0.16], [0.28, 0.05],
    [0.17, -0.16], [0.17, 0.05],
  ];
  for (const [sy, sz] of mbScrews) {
    const scr = new THREE.Mesh(m3Geo, silverScrewMat);
    scr.position.set(0.022, sy, sz);
    group.add(scr);
  }

  // 4 Rear 6-32 PSU mounting screws
  const psuGeo = new THREE.CylinderGeometry(0.0036, 0.0036, 0.004, 8);
  psuGeo.rotateX(Math.PI / 2);
  for (const [sx, sy] of [[-0.052, 0.088], [0.052, 0.088], [-0.052, 0.028], [0.052, 0.028]]) {
    const scr = new THREE.Mesh(psuGeo, blackScrewMat);
    scr.position.set(sx, sy, -0.214);
    group.add(scr);
  }

  // 2 Rear PCIe bracket thumbscrews
  for (const sy of [0.188, 0.205]) {
    const thumb = new THREE.Mesh(psuGeo, silverScrewMat);
    thumb.position.set(-0.036, sy, -0.212);
    group.add(thumb);
  }
  return group;
}

/** Builds removable front mesh bezel & top magnetic dust filter grille for High-Detail PC. */
export function buildRemovableMeshGroup(): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a2026, roughness: 0.55, metalness: 0.35 });
  const meshMat = new THREE.MeshStandardMaterial({
    color: 0x262e35,
    roughness: 0.65,
    metalness: 0.45,
    transparent: true,
    opacity: 0.78,
  });

  // Top magnetic dust filter
  const topBorder = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.004, 0.255), frameMat);
  topBorder.position.set(0, 0.474, -0.02);
  const topFine = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.005, 0.242), meshMat);
  topFine.position.set(0, 0.474, -0.02);
  group.add(topBorder, topFine);

  // Front perforated airflow mesh grille
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.385, 0.006), meshMat);
  frontGrille.position.set(0, 0.245, 0.224);
  const frontAccent = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.008, 0.009), frameMat);
  frontAccent.position.set(0, 0.438, 0.224);
  const frontBottom = frontAccent.clone();
  frontBottom.position.set(0, 0.052, 0.224);
  group.add(frontGrille, frontAccent, frontBottom);

  return group;
}

/**
 * Builds the light-studio PC assembly workbench (`y = 0` is the tabletop surface):
 * white desk + 4 metal legs, studio floor, rear-left monitor, white power strip,
 * anti-static mat, and kraft cardboard motherboard box on the left side.
 */
export function buildWorkbenchStageGroup(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Workbench_Stage';

  const topMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f5, roughness: 0.72, metalness: 0.04 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xd7dfdb, roughness: 0.65, metalness: 0.08 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2a3137, roughness: 0.48, metalness: 0.55 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd0d7d4, roughness: 0.92, metalness: 0.02 });
  const matSurface = new THREE.MeshStandardMaterial({ color: 0x204738, roughness: 0.85, metalness: 0.05 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xcea271, roughness: 0.86, metalness: 0.04 });
  const boxTapeMat = new THREE.MeshStandardMaterial({ color: 0xe6d3b8, roughness: 0.78 });
  const screenBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2328, roughness: 0.45, metalness: 0.3 });
  const screenGlassMat = new THREE.MeshStandardMaterial({ color: 0x111518, roughness: 0.16, metalness: 0.2 });
  const stripMat = new THREE.MeshStandardMaterial({ color: 0xf8faf9, roughness: 0.42, metalness: 0.08 });
  const switchMat = new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.35, emissive: 0x55120c });

  // Matte studio floor
  const studioFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), floorMat);
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.position.y = -0.66;
  studioFloor.receiveShadow = true;
  group.add(studioFloor);

  // White desk slab (top surface strictly at y = 0)
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.032, 1.78), topMat);
  tabletop.position.set(-0.05, -0.016, 0);
  tabletop.receiveShadow = true;
  tabletop.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.866, 0.008, 1.786), edgeMat);
  trim.position.set(-0.05, -0.028, 0);
  group.add(tabletop, trim);

  // 4 Steel legs
  const legGeo = new THREE.BoxGeometry(0.046, 0.63, 0.046);
  for (const [lx, lz] of [
    [-0.42, -0.82],
    [0.32, -0.82],
    [-0.42, 0.82],
    [0.32, 0.82],
  ]) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, -0.345, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  // Left-side anti-static mat & kraft cardboard motherboard box
  const esdMat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.002, 0.54), matSurface);
  esdMat.position.set(-0.14, 0.001, -0.49);
  esdMat.receiveShadow = true;
  group.add(esdMat);

  const moboBoxGroup = new THREE.Group();
  moboBoxGroup.name = 'Motherboard_Box';
  const moboBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.042, 0.26), boxMat);
  moboBox.position.set(-0.10, 0.021, -0.46);
  moboBox.castShadow = true;
  moboBox.receiveShadow = true;
  const moboBoxStripe = new THREE.Mesh(new THREE.BoxGeometry(0.262, 0.014, 0.055), boxTapeMat);
  moboBoxStripe.position.set(-0.10, 0.022, -0.54);
  moboBoxGroup.add(moboBox, moboBoxStripe);
  group.add(moboBoxGroup);

  // Studio monitor (rear-left, facing -X)
  const monBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.009, 0.17), screenBodyMat);
  monBase.position.set(0.22, 0.0045, -0.49);
  const monNeck = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.14, 0.036), screenBodyMat);
  monNeck.position.set(0.26, 0.075, -0.49);
  const monPanel = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.27, 0.46), screenBodyMat);
  monPanel.position.set(0.23, 0.22, -0.49);
  monPanel.castShadow = true;
  const monScreen = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.246, 0.436), screenGlassMat);
  monScreen.position.set(0.217, 0.22, -0.49);
  group.add(monBase, monNeck, monPanel, monScreen);

  // White surge-protector power strip (rear-far-left)
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.024, 0.24), stripMat);
  strip.position.set(0.07, 0.012, -0.76);
  strip.castShadow = true;
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.018), switchMat);
  sw.position.set(0.07, 0.025, -0.67);
  group.add(strip, sw);
  for (let i = 0; i < 4; i++) {
    const socket = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.004, 0.028), screenBodyMat);
    socket.position.set(0.07, 0.024, -0.715 - i * 0.042);
    group.add(socket);
  }

  return group;
}
