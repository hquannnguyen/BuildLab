import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { desktopPcParts, proDesktopPcParts } from '../domain/desktopPcModel';
import type { PcBuildProfile, PcPartId, ProPcPartId } from '../domain/desktopPcModel';
import { IconButton, Txt, styles, useColors } from './kit';
import {
  buildCaseFanGroup,
  buildCaseWiringHarnessParts,
  buildGpuGroup,
  buildMotherboardGroup,
  buildNvmeVariantGroup,
  buildRemovableMeshGroup,
  buildScrewSetGroup,
  buildWorkbenchStageGroup,
  cloneGlbSubtree,
  loadModelGltf,
} from './pcThreeAssets';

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
const CENTER = new THREE.Vector3(0, 0.235, 0);
const WORKBENCH_CENTER = new THREE.Vector3(-0.04, 0.14, 0);
const BOARD_SEATED_POS = new THREE.Vector3(0.030, 0.282, -0.055);

const deskSlots: Partial<Record<PcPartId | ProPcPartId, { target: [number, number, number]; rot: [number, number, number] }>> = {
  standoffs: { target: [-0.28, 0.002, -0.18], rot: [0, 0, -Math.PI / 2] },
  psu: { target: [-0.04, 0.002, -0.70], rot: [0, Math.PI / 2, 0] },
  motherboard: { target: [-0.10, 0.043, -0.46], rot: [0, 0, 0] },
  cpu: { target: [-0.30, 0.003, -0.54], rot: [0, 0, -Math.PI / 2] },
  nvme: { target: [-0.30, 0.003, -0.28], rot: [0, 0, -Math.PI / 2] },
  nvmeHeatsink: { target: [-0.36, 0.003, -0.28], rot: [0, 0, -Math.PI / 2] },
  ram: { target: [-0.35, 0.002, -0.43], rot: [0, 0, Math.PI / 2] },
  sataSsd: { target: [-0.26, 0.002, 0.68], rot: [0, 0, -Math.PI / 2] },
  cooler: { target: [-0.25, 0.002, -0.70], rot: [0, 0, -Math.PI / 2] },
  aioBlock: { target: [-0.24, 0.002, -0.68], rot: [0, 0, 0] },
  radiator: { target: [0.02, 0.002, 0.68], rot: [0, 0, 0] },
  gpu: { target: [-0.27, 0.002, 0.44], rot: [0, 0, Math.PI / 2] },
  screwSet: { target: [-0.34, 0.002, -0.16], rot: [0, 0, 0] },
  cableAtx: { target: [-0.32, 0.002, -0.02], rot: [0, 0, Math.PI / 2] },
  cableEps: { target: [-0.32, 0.002, 0.08], rot: [0, 0, Math.PI / 2] },
  cablePcie: { target: [-0.32, 0.002, 0.16], rot: [0, 0, Math.PI / 2] },
  cableSataIo: { target: [-0.32, 0.002, 0.24], rot: [0, 0, Math.PI / 2] },
  frontMesh: { target: [0.22, 0.002, 0.56], rot: [0, 0, Math.PI / 2] },
  glassPanel: { target: [-0.01, 0.002, 0.46], rot: [0, 0, Math.PI / 2] },
};

function centerObjectXYZ(obj: THREE.Object3D, tx: number, ty: number, tz: number) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return;
  const center = new THREE.Vector3();
  box.getCenter(center);
  obj.position.x += tx - center.x;
  obj.position.y += ty - center.y;
  obj.position.z += tz - center.z;
}

// Convert our app pose (yaw, pitch, zoom) into Three.js camera position
function applyPoseToCamera(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  pose: CameraPose,
  explode: number,
  workbench = false,
) {
  const focusCenter = workbench ? WORKBENCH_CENTER : CENTER;
  const radius = (workbench ? 1.62 : 0.72 + explode * 0.22) / Math.max(0.45, pose.zoom);
  const effectiveYaw = workbench && Math.abs(pose.yaw + 0.58) < 0.02 ? -0.12 : pose.yaw;
  const azim = -Math.PI / 2 - effectiveYaw;
  const polar = Math.min(2.3, Math.max(0.22, (workbench ? Math.min(pose.pitch, 1.15) : pose.pitch) * 0.85));
  const offset = new THREE.Vector3().setFromSphericalCoords(radius, polar, azim);
  controls.target.copy(focusCenter);
  camera.position.copy(focusCenter).add(offset);
  controls.update();
}

const explodeVecs: Record<PcPartId | ProPcPartId, THREE.Vector3> = {
  bottom: new THREE.Vector3(0, 0, 0),
  rear: new THREE.Vector3(0, 0, -0.14),
  moboMount: new THREE.Vector3(0.06, 0, 0),
  standoffs: new THREE.Vector3(-0.04, 0, 0),
  psu: new THREE.Vector3(-0.14, 0, 0),
  motherboard: new THREE.Vector3(-0.07, 0, 0),
  cpu: new THREE.Vector3(-0.12, 0, 0),
  nvme: new THREE.Vector3(-0.12, 0, 0),
  nvmeHeatsink: new THREE.Vector3(-0.16, 0, 0),
  ram: new THREE.Vector3(-0.14, 0, 0),
  sataSsd: new THREE.Vector3(-0.12, 0, 0),
  cooler: new THREE.Vector3(-0.16, 0, 0),
  aioBlock: new THREE.Vector3(-0.15, 0, 0),
  radiator: new THREE.Vector3(0, 0.14, 0),
  gpu: new THREE.Vector3(-0.16, 0, 0),
  screwSet: new THREE.Vector3(-0.11, 0, 0),
  cableAtx: new THREE.Vector3(-0.11, 0, 0),
  cableEps: new THREE.Vector3(-0.09, 0.06, -0.05),
  cablePcie: new THREE.Vector3(-0.15, 0, 0),
  cableSataIo: new THREE.Vector3(-0.10, 0, 0),
  fans: new THREE.Vector3(0, 0, 0),
  front: new THREE.Vector3(0, 0, 0.20),
  frontMesh: new THREE.Vector3(0, 0.04, 0.18),
  top: new THREE.Vector3(0, 0.14, 0),
  sidePanel: new THREE.Vector3(0.14, 0, 0),
  glassPanel: new THREE.Vector3(-0.20, 0, 0),
};

export function DesktopPc3DScene({
  profile = 'standard',
  workbench = false,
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
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(false);

  const bomList = profile === 'pro' ? proDesktopPcParts : desktopPcParts;
  const stateRef = useRef({ visibleIds, selectedId, activeId, activeFraction, explode, showGlass, showPins, profile, workbench });
  stateRef.current = { visibleIds, selectedId, activeId, activeFraction, explode, showGlass, showPins, profile, workbench };

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const pinRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // World-space seated anchors for each BOM item across both builds
  const worldAnchors = useRef<Record<PcPartId | ProPcPartId, THREE.Vector3>>({
    bottom: new THREE.Vector3(0, 0.02, 0),
    rear: new THREE.Vector3(0, 0.25, -0.21),
    moboMount: new THREE.Vector3(0.038, 0.27, -0.04),
    standoffs: new THREE.Vector3(0.033, 0.29, -0.055),
    psu: new THREE.Vector3(0.0, 0.055, -0.12),
    motherboard: new THREE.Vector3(0.024, 0.282, -0.055),
    cpu: new THREE.Vector3(0.015, 0.295, -0.083),
    nvme: new THREE.Vector3(0.020, 0.236, -0.083),
    nvmeHeatsink: new THREE.Vector3(0.012, 0.236, -0.083),
    ram: new THREE.Vector3(0.012, 0.295, 0.005),
    sataSsd: new THREE.Vector3(0.036, 0.145, 0.115),
    cooler: new THREE.Vector3(-0.02, 0.295, -0.083),
    aioBlock: new THREE.Vector3(-0.015, 0.295, -0.083),
    radiator: new THREE.Vector3(0.0, 0.425, -0.02),
    gpu: new THREE.Vector3(-0.02, 0.200, -0.095),
    screwSet: new THREE.Vector3(0.022, 0.39, -0.16),
    cableAtx: new THREE.Vector3(0.006, 0.297, 0.072),
    cableEps: new THREE.Vector3(0.014, 0.405, -0.153),
    cablePcie: new THREE.Vector3(-0.068, 0.18, -0.012),
    cableSataIo: new THREE.Vector3(0.020, 0.165, 0.045),
    fans: new THREE.Vector3(0.0, 0.25, 0.205),
    front: new THREE.Vector3(0.0, 0.24, 0.222),
    frontMesh: new THREE.Vector3(0.0, 0.36, 0.225),
    top: new THREE.Vector3(0.0, 0.468, 0.0),
    sidePanel: new THREE.Vector3(0.11, 0.24, 0.0),
    glassPanel: new THREE.Vector3(-0.11, 0.24, 0.0),
  }).current;

  useEffect(() => {
    if (cameraRef.current && controlsRef.current) {
      applyPoseToCamera(cameraRef.current, controlsRef.current, pose, explode, workbench);
    }
  }, [pose, explode, workbench]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;
    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const darkBg = new THREE.Color('#132D24');
    const studioBg = new THREE.Color('#dde4e1');
    scene.background = stateRef.current.workbench ? studioBg : darkBg;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, VIEW_W / VIEW_H, 0.02, 14);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.25;
    controls.maxDistance = 2.6;
    controlsRef.current = controls;
    applyPoseToCamera(camera, controls, pose, stateRef.current.explode, stateRef.current.workbench);

    const hemi = new THREE.HemisphereLight(0xdff5ea, 0x16261f, 0.55);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff9f0, 2.25);
    key.position.set(-0.9, 1.35, 0.9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x88e5be, 0.9);
    rim.position.set(0.8, 0.85, -0.9);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 3),
      new THREE.ShadowMaterial({ opacity: 0.35 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    floor.receiveShadow = true;
    scene.add(floor);
    const grid = new THREE.GridHelper(1.6, 22, 0x2f6852, 0x1f4939);
    grid.position.y = -0.001;
    scene.add(grid);

    const workbenchStage = buildWorkbenchStageGroup();
    workbenchStage.visible = stateRef.current.workbench;
    scene.add(workbenchStage);

    // 7 Brass Standoffs group
    const standoffsGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a84f, metalness: 0.9, roughness: 0.24 });
    const standoffGeo = new THREE.CylinderGeometry(0.0032, 0.0032, 0.008, 6);
    standoffGeo.rotateZ(Math.PI / 2);
    const standoffCoords: [number, number][] = [
      [0.39, -0.16], [0.39, -0.05], [0.39, 0.05],
      [0.28, -0.16], [0.28, 0.05],
      [0.17, -0.16], [0.17, 0.05],
    ];
    for (const [sy, sz] of standoffCoords) {
      const m = new THREE.Mesh(standoffGeo, brassMat);
      m.position.set(0.034, sy, sz);
      standoffsGroup.add(m);
    }
    scene.add(standoffsGroup);

    // Motherboard + GPU
    const boardGroup = new THREE.Group();
    boardGroup.rotation.z = Math.PI / 2;
    boardGroup.add(buildMotherboardGroup());
    scene.add(boardGroup);

    const gpuGroup = new THREE.Group();
    const gpuMesh = buildGpuGroup(profile === 'pro');
    // Orient GPU horizontally out from motherboard PCIe slot (-0.072 local X -> +0.210 world Y)
    gpuGroup.add(gpuMesh);
    scene.add(gpuGroup);

    // Dashed 3D trajectory line for active guided step
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.1, 0)]);
    const lineMat = new THREE.LineDashedMaterial({ color: 0x84f2be, dashSize: 0.015, gapSize: 0.008 });
    const guideLine = new THREE.Line(lineGeo, lineMat);
    guideLine.visible = false;
    scene.add(guideLine);

    const groups: Record<string, THREE.Object3D> = {
      standoffs: standoffsGroup,
      motherboard: boardGroup,
      gpu: gpuGroup,
    };
    const fanMeshes: THREE.Object3D[] = [];
    const baseOffsets = new Map<THREE.Object3D, THREE.Vector3>();
    const baseQuats = new Map<THREE.Object3D, THREE.Quaternion>();
    const deskOffsets = new Map<THREE.Object3D, { pos: THREE.Vector3; quat: THREE.Quaternion; anchor: THREE.Vector3 }>();

    const registerGroup = (id: PcPartId | ProPcPartId, obj: THREE.Object3D, basePos: THREE.Vector3) => {
      obj.position.copy(basePos);
      baseOffsets.set(obj, basePos.clone());
      const seatedQuat = obj.quaternion.clone();
      baseQuats.set(obj, seatedQuat);
      groups[id] = obj;

      const slot = deskSlots[id];
      if (slot) {
        const deskRot = new THREE.Euler(slot.rot[0], slot.rot[1], slot.rot[2]);
        const deskQuat = new THREE.Quaternion().setFromEuler(deskRot);
        obj.quaternion.copy(deskQuat);
        obj.position.set(0, 0, 0);
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        const center = new THREE.Vector3();
        if (!box.isEmpty()) {
          box.getCenter(center);
          const pos = new THREE.Vector3(
            slot.target[0] - center.x,
            slot.target[1] - box.min.y,
            slot.target[2] - center.z,
          );
          const anchor = new THREE.Vector3(slot.target[0], slot.target[1] + (box.max.y - box.min.y) * 0.55, slot.target[2]);
          deskOffsets.set(obj, { pos, quat: deskQuat, anchor });
        }
        obj.position.copy(basePos);
        obj.quaternion.copy(seatedQuat);
      }
    };
    registerGroup('standoffs', standoffsGroup, new THREE.Vector3(0, 0, 0));
    registerGroup('motherboard', boardGroup, BOARD_SEATED_POS);
    registerGroup('gpu', gpuGroup, new THREE.Vector3(0.019, 0.195, -0.088));

    if (profile === 'pro') {
      const screwSet = buildScrewSetGroup();
      scene.add(screwSet);
      registerGroup('screwSet', screwSet, new THREE.Vector3(0, 0, 0));

      const wiring = buildCaseWiringHarnessParts({ withGpu: true, tripleGpu: true, withSata: true });
      scene.add(wiring.atx, wiring.eps, wiring.pcie, wiring.sataIo);
      registerGroup('cableAtx', wiring.atx, new THREE.Vector3(0, 0, 0));
      registerGroup('cableEps', wiring.eps, new THREE.Vector3(0, 0, 0));
      registerGroup('cablePcie', wiring.pcie, new THREE.Vector3(0, 0, 0));
      registerGroup('cableSataIo', wiring.sataIo, new THREE.Vector3(0, 0, 0));

      const frontMesh = buildRemovableMeshGroup();
      scene.add(frontMesh);
      registerGroup('frontMesh', frontMesh, new THREE.Vector3(0, 0, 0));

      // Top-mounted 240mm Radiator + Dual 120mm Fans
      const radGroup = new THREE.Group();
      const radMat = new THREE.MeshStandardMaterial({ color: 0x22272c, metalness: 0.55, roughness: 0.42 });
      const radCore = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.026, 0.258), radMat);
      radCore.position.set(0.002, 0.436, -0.025);
      radCore.castShadow = true;
      radGroup.add(radCore);
      for (const zFan of [-0.088, 0.036]) {
        const fan = buildCaseFanGroup(0.116);
        fan.position.set(0.002, 0.410, zFan);
        radGroup.add(fan);
      }
      scene.add(radGroup);
      registerGroup('radiator', radGroup, new THREE.Vector3(0, 0, 0));

      // AIO CPU Waterblock Pump + dual braided curved liquid hoses up to radiator
      const aioGroup = new THREE.Group();
      const pumpMat = new THREE.MeshStandardMaterial({ color: 0x1a2025, metalness: 0.48, roughness: 0.36 });
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xc97341, metalness: 0.88, roughness: 0.26 });
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x2ecc71,
        emissive: 0x1e8449,
        emissiveIntensity: 0.72,
        roughness: 0.24,
      });
      const tubeMat = new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.74, metalness: 0.12 });
      const pumpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 24), copperMat);
      pumpBase.rotation.z = Math.PI / 2;
      pumpBase.position.set(0.020, 0.294, -0.083);
      const pumpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.030, 28), pumpMat);
      pumpBody.rotation.z = Math.PI / 2;
      pumpBody.position.set(0.004, 0.294, -0.083);
      pumpBody.castShadow = true;
      const pumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0024, 10, 28), ringMat);
      pumpRing.rotation.y = Math.PI / 2;
      pumpRing.position.set(-0.012, 0.294, -0.083);
      aioGroup.add(pumpBase, pumpBody, pumpRing);
      for (const dy of [-0.011, 0.011]) {
        const hose = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.002, 0.294 + dy, -0.056),
          new THREE.Vector3(-0.028, 0.312 + dy, -0.025),
          new THREE.Vector3(-0.032, 0.368 + dy * 0.5, 0.048),
          new THREE.Vector3(-0.004, 0.425, 0.088 + dy * 0.6),
        ]);
        const tubeMesh = new THREE.Mesh(new THREE.TubeGeometry(hose, 24, 0.0048, 10, false), tubeMat);
        tubeMesh.castShadow = true;
        aioGroup.add(tubeMesh);
      }
      scene.add(aioGroup);
      registerGroup('aioBlock', aioGroup, new THREE.Vector3(0, 0, 0));
    }

    Promise.all([
      loadModelGltf('case'),
      loadModelGltf('cpu'),
      loadModelGltf('ram'),
      loadModelGltf('cooler'),
      loadModelGltf('nvme'),
      loadModelGltf('sata'),
      loadModelGltf('psu'),
    ]).then(([caseGltf, cpuGltf, ramGltf, coolerGltf, nvmeGltf, sataGltf, psuGltf]) => {
      if (disposed) return;

      // Case shell (`Pc Case`), 4 fans (`Front Fan 1..3`, `Rear Fan`), Glass (`Glass Panel`)
      const caseShell = cloneGlbSubtree(caseGltf, (n) => n === 'Pc Case');
      scene.add(caseShell);
      registerGroup('bottom', caseShell, new THREE.Vector3(0, 0, 0));

      const fansGroup = cloneGlbSubtree(caseGltf, (n) => n.startsWith('Front Fan ') || n === 'Rear Fan');
      fansGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) fanMeshes.push(o);
      });
      scene.add(fansGroup);
      registerGroup('fans', fansGroup, new THREE.Vector3(0, 0, 0));

      const glassGroup = cloneGlbSubtree(caseGltf, (n) => n === 'Glass Panel');
      const edgeMat = new THREE.LineBasicMaterial({ color: 0x9ec7b6, transparent: true, opacity: 0.72 });
      const edgeAdditions: { parent: THREE.Object3D; lines: THREE.LineSegments }[] = [];
      glassGroup.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.transparent = true;
          mat.opacity = 0.22;
          mat.roughness = 0.06;
          mat.metalness = 0.15;
          mat.depthWrite = false;
          mesh.material = mat;
          const edges = new THREE.EdgesGeometry(mesh.geometry, 28);
          edgeAdditions.push({ parent: mesh, lines: new THREE.LineSegments(edges, edgeMat) });
        }
      });
      for (const { parent, lines } of edgeAdditions) parent.add(lines);
      scene.add(glassGroup);
      registerGroup('glassPanel', glassGroup, new THREE.Vector3(0, 0, 0));

      // PSU (Case_Black in power-supply.glb is already centered at X=0, Z=0, Y=0..0.088;
      // avoid Box3 centering because the Sleeve cables extend asymmetrically in +Z/-X)
      const psuGroup = new THREE.Group();
      const psuMesh = cloneGlbSubtree(psuGltf);
      psuMesh.scale.setScalar(0.84);
      psuMesh.position.set(0.020, 0.022, -0.138);
      psuGroup.add(psuMesh);
      scene.add(psuGroup);
      registerGroup('psu', psuGroup, new THREE.Vector3(0, 0, 0));

      // CPU (seated on upright motherboard at world coords corresponding to socket)
      const cpuGroup = new THREE.Group();
      const cpuMesh = cloneGlbSubtree(cpuGltf, (n) => n === 'Processor');
      cpuMesh.rotation.z = Math.PI / 2;
      centerObjectXYZ(cpuMesh, 0, 0, 0);
      cpuGroup.add(cpuMesh);
      scene.add(cpuGroup);
      registerGroup('cpu', cpuGroup, new THREE.Vector3(0.025, 0.294, -0.083));

      // NVMe SSD (single M.2 PCB without unmounted beside heatsink)
      const nvmeGroup = new THREE.Group();
      const nvmeMesh = buildNvmeVariantGroup(undefined, nvmeGltf);
      nvmeMesh.rotation.order = 'ZYX';
      nvmeMesh.rotation.z = Math.PI / 2;
      nvmeMesh.rotation.x = Math.PI / 2;
      centerObjectXYZ(nvmeMesh, 0, 0, 0);
      nvmeGroup.add(nvmeMesh);
      scene.add(nvmeGroup);
      registerGroup('nvme', nvmeGroup, new THREE.Vector3(0.025, 0.236, -0.083));

      // 4 RAM sticks
      const ramGroup = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const stick = cloneGlbSubtree(ramGltf, (n) => n === 'Ram Stick 1');
        stick.rotation.z = Math.PI / 2;
        stick.rotation.x = Math.PI / 2;
        centerObjectXYZ(stick, 0, 0, -0.015 + i * 0.0105);
        ramGroup.add(stick);
      }
      scene.add(ramGroup);
      registerGroup('ram', ramGroup, new THREE.Vector3(0.010, 0.294, 0.005));

      // CPU Cooler (standard Air Laminar) or Pro parts (separate M.2 Heatsink + 2.5" SATA SSD)
      if (profile === 'pro') {
        const hsGroup = new THREE.Group();
        const hsMesh = cloneGlbSubtree(nvmeGltf, (n) => n === 'Heatsink');
        hsMesh.rotation.order = 'ZYX';
        hsMesh.rotation.z = Math.PI / 2;
        hsMesh.rotation.x = Math.PI / 2;
        centerObjectXYZ(hsMesh, 0, 0, 0);
        hsGroup.add(hsMesh);
        scene.add(hsGroup);
        registerGroup('nvmeHeatsink', hsGroup, new THREE.Vector3(0.015, 0.236, -0.083));

        const sataGroup = new THREE.Group();
        const sataMesh = cloneGlbSubtree(sataGltf);
        sataMesh.rotation.z = Math.PI / 2;
        centerObjectXYZ(sataMesh, 0, 0, 0);
        sataGroup.add(sataMesh);
        scene.add(sataGroup);
        registerGroup('sataSsd', sataGroup, new THREE.Vector3(0.036, 0.145, 0.115));
      } else {
        const coolerGroup = new THREE.Group();
        const coolerMesh = cloneGlbSubtree(
          coolerGltf,
          undefined,
          (n) => n.includes('heat spreader') || n.includes('substrate'),
        );
        coolerMesh.rotation.z = Math.PI / 2;
        centerObjectXYZ(coolerMesh, 0, 0, 0);
        coolerGroup.add(coolerMesh);
        scene.add(coolerGroup);
        registerGroup('cooler', coolerGroup, new THREE.Vector3(0.004, 0.294, -0.083));
      }

      setReady(true);
    }).catch(() => setReady(true));

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || VIEW_W;
      const h = container.clientHeight || VIEW_H;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    handleResize();

    const tempVec = new THREE.Vector3();
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const st = stateRef.current;
      const vis = new Set(st.visibleIds);

      scene.background = st.workbench ? studioBg : darkBg;
      workbenchStage.visible = st.workbench;
      grid.visible = !st.workbench;
      floor.visible = !st.workbench;
      const moboBoxNode = workbenchStage.getObjectByName('Motherboard_Box');
      if (moboBoxNode) {
        moboBoxNode.visible = !vis.has('motherboard') || st.activeId === 'motherboard';
      }

      // Show Pc_Case when any structural panel is visible
      const hasCaseShell =
        st.workbench ||
        vis.has('bottom') ||
        vis.has('rear') ||
        vis.has('moboMount') ||
        vis.has('front') ||
        vis.has('top') ||
        vis.has('sidePanel');
      if (groups.bottom) groups.bottom.visible = hasCaseShell;

      (Object.keys(groups) as (PcPartId | ProPcPartId)[]).forEach((id) => {
        if (id === 'bottom') return;
        const obj = groups[id];
        if (!obj) return;
        const base = baseOffsets.get(obj);
        const baseQ = baseQuats.get(obj);
        if (!base || !baseQ) return;

        if (st.workbench) {
          const desk = deskOffsets.get(obj);
          const isInstalled = vis.has(id);
          const isActive = st.activeId === id;
          obj.visible = id === 'glassPanel' ? st.showGlass : Boolean(desk) || isInstalled || isActive;

          if (desk) {
            if (isActive) {
              obj.position.lerpVectors(desk.pos, base, st.activeFraction);
              obj.position.y += Math.sin(st.activeFraction * Math.PI) * 0.14;
              obj.quaternion.slerpQuaternions(desk.quat, baseQ, st.activeFraction);
            } else if (isInstalled) {
              obj.position.copy(base);
              obj.quaternion.copy(baseQ);
            } else {
              obj.position.copy(desk.pos);
              obj.quaternion.copy(desk.quat);
            }
          } else {
            obj.position.copy(base);
            obj.quaternion.copy(baseQ);
          }
          return;
        }

        obj.quaternion.copy(baseQ);
        obj.visible = id === 'glassPanel' ? vis.has(id) && st.showGlass : vis.has(id);
        const ev = explodeVecs[id];
        if (st.activeId === id) {
          const rem = Math.max(0, 1 - st.activeFraction);
          obj.position.copy(base).addScaledVector(ev, rem);
        } else {
          obj.position.copy(base).addScaledVector(ev, st.explode);
        }
      });

      // Update dashed insertion line for active or selected exploded part
      const lineTargetId = (st.activeId ?? (!st.workbench && st.explode > 0.03 ? st.selectedId : undefined)) as
        | (PcPartId | ProPcPartId)
        | undefined;
      if (lineTargetId && worldAnchors[lineTargetId]) {
        const anchor = worldAnchors[lineTargetId];
        const targetObj = groups[lineTargetId];
        const desk = st.workbench && targetObj ? deskOffsets.get(targetObj) : undefined;
        if (st.workbench && desk) {
          lineGeo.setFromPoints([desk.anchor, anchor]);
          guideLine.computeLineDistances();
          guideLine.visible = true;
        } else {
          const ev = explodeVecs[lineTargetId];
          const rem = st.activeId === lineTargetId ? Math.max(0, 1 - st.activeFraction) : st.explode;
          if (ev.lengthSq() > 0.0001 && rem > 0.02) {
            const p0 = anchor.clone();
            const p1 = anchor.clone().addScaledVector(ev, rem);
            lineGeo.setFromPoints([p0, p1]);
            guideLine.computeLineDistances();
            guideLine.visible = true;
          } else {
            guideLine.visible = false;
          }
        }
      } else {
        guideLine.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);

      if (st.showPins) {
        const w = container.clientWidth || VIEW_W;
        const h = container.clientHeight || VIEW_H;
        const activeBom = st.profile === 'pro' ? proDesktopPcParts : desktopPcParts;
        for (const part of activeBom) {
          const el = pinRefs.current[part.id];
          if (!el) continue;
          const isGlassHidden = part.id === 'glassPanel' && !st.showGlass;
          const obj = groups[part.id];
          const desk = st.workbench && obj ? deskOffsets.get(obj) : undefined;
          const showOnBench = st.workbench && !isGlassHidden && (Boolean(desk) || vis.has(part.id));
          if (isGlassHidden || (!st.workbench && !vis.has(part.id)) || (st.workbench && !showOnBench)) {
            el.style.display = 'none';
            continue;
          }
          el.style.display = 'block';
          if (st.workbench && desk) {
            if (st.activeId === part.id) {
              tempVec.lerpVectors(desk.anchor, worldAnchors[part.id], st.activeFraction);
              tempVec.y += Math.sin(st.activeFraction * Math.PI) * 0.14;
            } else if (vis.has(part.id)) {
              tempVec.copy(worldAnchors[part.id]);
            } else {
              tempVec.copy(desk.anchor);
            }
          } else {
            const ev = explodeVecs[part.id];
            const rem = st.activeId === part.id ? Math.max(0, 1 - st.activeFraction) : st.explode;
            tempVec.copy(worldAnchors[part.id]).addScaledVector(ev, rem);
          }
          tempVec.project(camera);
          const px = Math.min(w - 78, Math.max(4, (tempVec.x * 0.5 + 0.5) * w - 28));
          const py = Math.min(h - 36, Math.max(4, (-tempVec.y * 0.5 + 0.5) * h - 16));
          el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
        }
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [profile]);

  return (
    <View style={styles.stack}>
      <View
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        style={{
          aspectRatio: VIEW_W / VIEW_H,
          width: '100%',
          backgroundColor: '#132D24',
          borderRadius: 16,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: c.line,
          position: 'relative',
        }}
      >
        <div ref={hostRef} style={{ width: '100%', height: '100%', touchAction: 'none' }} />
        {!ready && (
          <View style={{ position: 'absolute', left: 14, top: 14, backgroundColor: 'rgba(16, 42, 33, 0.85)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>
            <Txt kind="small" color="#D8F3E5">Đang tải mô hình 3D...</Txt>
          </View>
        )}

        {size.width > 0 &&
          showPins &&
          bomList.map((part) => {
            const active = selectedId === part.id || activeId === part.id;
            return (
              <div
                key={part.id}
                ref={(el) => {
                  pinRefs.current[part.id] = el;
                }}
                style={{ position: 'absolute', left: 0, top: 0, zIndex: active ? 8 : 4 }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Xem bộ phận ${part.order}. ${part.name}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => onSelectPart(part.id)}
                  style={({ pressed }) => ({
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
              </div>
            );
          })}
      </View>

      <View style={styles.spread}>
        <Txt kind="small" color={c.muted} style={{ flexShrink: 1 }}>
          Kéo để xoay 360° · Cuộn để thu phóng
        </Txt>
        <View style={styles.wrap}>
          <IconButton icon="rotate-left" label="Xoay trái" onPress={() => onPoseChange({ ...pose, yaw: pose.yaw - 0.35 })} />
          <IconButton icon="rotate-right" label="Xoay phải" onPress={() => onPoseChange({ ...pose, yaw: pose.yaw + 0.35 })} />
          <IconButton
            icon="magnify-plus-outline"
            label="Phóng to"
            onPress={() => onPoseChange({ ...pose, zoom: Math.min(1.6, pose.zoom + 0.15) })}
          />
          <IconButton
            icon="magnify-minus-outline"
            label="Thu nhỏ"
            onPress={() => onPoseChange({ ...pose, zoom: Math.max(0.6, pose.zoom - 0.15) })}
          />
          <IconButton icon="restore" label="Đặt lại góc nhìn" onPress={() => onPoseChange(cameraPresets.iso.pose)} />
        </View>
      </View>
    </View>
  );
}
