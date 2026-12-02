import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  lesson3Annotations,
  lesson3AssemblySteps,
} from '../domain/pcLesson3Model';
import type { Lesson3GlbGroupKey } from '../domain/pcLesson3Model';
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
  iso: { label: 'Góc mẫu', pose: { yaw: 0.58, pitch: 1.22, zoom: 0.62 } },
  board: { label: 'Bo mạch', pose: { yaw: 0.16, pitch: 1.32, zoom: 1.05 } },
  front: { label: 'Chính diện', pose: { yaw: 0.02, pitch: 1.36, zoom: 0.66 } },
  peripherals: { label: 'Màn hình & Phím', pose: { yaw: 1.55, pitch: 1.22, zoom: 0.78 } },
  top: { label: 'Từ trên', pose: { yaw: 0.55, pitch: 0.36, zoom: 0.62 } },
};

const VIEW_W = 560;
const VIEW_H = 420;
const REST_TIME = 1.5;

const lesson3Module = require('../../assets/models/computer-parts.glb');
const gltfLoader = new GLTFLoader();
let cachedLesson3Gltf: Promise<GLTF> | null = null;

function resolveAssetUri(mod: unknown): string {
  if (typeof mod === 'string') return mod;
  if (mod && typeof mod === 'object') {
    const record = mod as { uri?: string; default?: string };
    if (typeof record.uri === 'string') return record.uri;
    if (typeof record.default === 'string') return record.default;
  }
  throw new Error('Không tìm thấy tệp computer-parts.glb');
}

function loadLesson3Gltf(): Promise<GLTF> {
  if (!cachedLesson3Gltf) {
    cachedLesson3Gltf = gltfLoader.loadAsync(resolveAssetUri(lesson3Module));
  }
  return cachedLesson3Gltf;
}

type NodeTransform = {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
};

const groupToNodeNames: Record<Lesson3GlbGroupKey, readonly string[]> = {
  tapa: ['TapaCase'],
  placa: ['Placa'],
  cpu_group: ['Microprocesador', 'DisipadorConVentilador'],
  ram_group: ['RAM000', 'RAM001', 'RAM.000', 'RAM.001'],
  hdd: ['HDD'],
  ssd: ['SSD'],
  psu: ['FuenteDePoderATX'],
};

function findNamed(namedNodes: Record<string, THREE.Object3D>, ...candidates: string[]) {
  for (const name of candidates) {
    if (namedNodes[name]) return namedNodes[name];
  }
  return undefined;
}

function computeNodeLocalCenter(node: THREE.Object3D): THREE.Vector3 {
  node.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(node);
  if (box.isEmpty()) return new THREE.Vector3();
  const centerWorld = new THREE.Vector3();
  box.getCenter(centerWorld);
  return node.worldToLocal(centerWorld);
}

function applyCameraFromPose(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  target: THREE.Vector3,
  radiusBase: number,
  pose: Lesson3CameraPose,
) {
  const radius = (radiusBase * 1.15) / Math.max(0.45, pose.zoom);
  const polar = Math.min(2.35, Math.max(0.18, pose.pitch * 0.92));
  const offset = new THREE.Vector3().setFromSphericalCoords(radius, polar, pose.yaw);
  controls.target.copy(target);
  camera.position.copy(target).add(offset);
  controls.update();
}

export function ComputerParts3DScene({
  mode,
  explode,
  playing,
  stepIndex,
  installedCount,
  animFraction,
  selectedStt,
  showPins,
  showCover,
  highlightedStepIdx,
  pose,
  onPoseChange,
  onSelectStt,
  onInspectStt,
  onPlayProgress,
  onDropPart,
  onClickTarget,
}: {
  mode: 'exploded' | 'guided';
  explode: number;
  playing: boolean;
  stepIndex: number;
  installedCount: number;
  animFraction: number;
  selectedStt: number;
  showPins: boolean;
  showCover: boolean;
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
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [hoveredTargetIdx, setHoveredTargetIdx] = useState<number | null>(null);
  const [draggingStt, setDraggingStt] = useState<number | null>(null);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneCenterRef = useRef(new THREE.Vector3(0.4, 4.8, 1.5));
  const sceneRadiusRef = useRef(19.0);
  const pinRefs = useRef<Partial<Record<number, HTMLButtonElement | null>>>({});
  const targetChipRefs = useRef<Partial<Record<number, HTMLButtonElement | null>>>({});

  const stateRef = useRef({
    mode,
    explode,
    playing,
    stepIndex,
    installedCount,
    animFraction,
    selectedStt,
    showPins,
    showCover,
    highlightedStepIdx,
    loading,
  });
  stateRef.current = {
    mode,
    explode,
    playing,
    stepIndex,
    installedCount,
    animFraction,
    selectedStt,
    showPins,
    showCover,
    highlightedStepIdx,
    loading,
  };

  const callbacksRef = useRef({ onPoseChange, onSelectStt, onInspectStt, onPlayProgress, onDropPart });
  callbacksRef.current = { onPoseChange, onSelectStt, onInspectStt, onPlayProgress, onDropPart };

  const syncingPoseRef = useRef(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#27312E');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, VIEW_W / VIEW_H, 0.1, 250);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5;
    controls.maxDistance = 48;
    controls.maxPolarAngle = Math.PI * 0.52;
    controlsRef.current = controls;

    controls.addEventListener('end', () => {
      if (syncingPoseRef.current) return;
      const offset = camera.position.clone().sub(controls.target);
      const dist = Math.max(0.1, offset.length());
      const sph = new THREE.Spherical().setFromVector3(offset);
      callbacksRef.current.onPoseChange({
        yaw: sph.theta,
        pitch: sph.phi / 0.92,
        zoom: (sceneRadiusRef.current * 1.15) / dist,
      });
    });

    const hemi = new THREE.HemisphereLight(0xf3faf6, 0x1b2420, 0.85);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.3);
    keyLight.position.set(16, 28, 22);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xaee6d0, 0.75);
    fillLight.position.set(-18, 12, -14);
    scene.add(fillLight);

    const floorGrid = new THREE.GridHelper(36, 24, 0x3b765f, 0x26483b);
    floorGrid.position.set(0.4, -0.02, 1.5);
    scene.add(floorGrid);

    const highlightRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.11, 14, 36),
      new THREE.MeshBasicMaterial({ color: '#4ADE80', transparent: true, opacity: 0.92 }),
    );
    highlightRing.visible = false;
    scene.add(highlightRing);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || VIEW_W;
      const h = container.clientHeight || VIEW_H;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      setSize({ width: w, height: h });
    };
    handleResize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(container);

    let root: THREE.Group | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let clipDuration = 20.458;
    const namedNodes: Record<string, THREE.Object3D> = {};
    const assembledPoses: Record<string, NodeTransform> = {};
    const explodedPoses: Record<string, NodeTransform> = {};
    const markers = new Map<number, THREE.Object3D>();
    const targetWorldPos = new Map<number, THREE.Vector3>();
    const sttToMaterials = new Map<number, THREE.MeshStandardMaterial[]>();
    const emissiveDefaults = new Map<THREE.MeshStandardMaterial, THREE.Color>();
    const interactiveCandidates: THREE.Object3D[] = [];

    type DragState = {
      stt: number;
      nodes: THREE.Object3D[];
      startPoses: THREE.Vector3[];
      startX: number;
      startY: number;
      moved: boolean;
      canDrag: boolean;
      anchorOffsetWorld: THREE.Vector3;
      hoveredStepIdx: number | null;
    };
    let dragState: DragState | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const planeHit = new THREE.Vector3();

    let playFraction = stateRef.current.explode;
    let playDir = -1;
    let lastTimeMs = performance.now();
    let lastReportMs = 0;

    loadLesson3Gltf()
      .then((gltf) => {
        if (disposed) return;
        root = gltf.scene.clone(true);
        scene.add(root);

        root.traverse((obj) => {
          const name = obj.name;
          if (name) namedNodes[name] = obj;
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            if (Array.isArray(mesh.material)) {
              mesh.material = mesh.material.map((m) => m.clone());
            } else if (mesh.material) {
              mesh.material = mesh.material.clone();
            }
          }
        });

        const tagSubtreeStt = (obj: THREE.Object3D | undefined, stt: number) => {
          if (!obj) return;
          obj.userData.lesson3Stt = stt;
          obj.traverse((child) => {
            child.userData.lesson3Stt = stt;
          });
          interactiveCandidates.push(obj);
        };

        const clip = gltf.animations[0];
        if (clip) {
          clipDuration = clip.duration;
          mixer = new THREE.AnimationMixer(root);
          const action = mixer.clipAction(clip);
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
          action.play();

          // 1. Sample assembled pose (REST_TIME) inside the case
          mixer.setTime(REST_TIME);
          root.updateMatrixWorld(true);

          for (const key of Object.keys(groupToNodeNames) as Lesson3GlbGroupKey[]) {
            for (const nodeName of groupToNodeNames[key]) {
              const node = namedNodes[nodeName];
              if (node) {
                assembledPoses[nodeName] = {
                  position: node.position.clone(),
                  quaternion: node.quaternion.clone(),
                  scale: node.scale.clone(),
                };
              }
            }
          }

          const placaNode = findNamed(namedNodes, 'Placa');
          const cpuNode = findNamed(namedNodes, 'Microprocesador');
          const coolerNode = findNamed(namedNodes, 'DisipadorConVentilador');
          const ramNode0 = findNamed(namedNodes, 'RAM000', 'RAM.000');
          const ramNode1 = findNamed(namedNodes, 'RAM001', 'RAM.001');
          const hddNode = findNamed(namedNodes, 'HDD');
          const ssdNode = findNamed(namedNodes, 'SSD');
          const psuNode = findNamed(namedNodes, 'FuenteDePoderATX');
          const tapaNode = findNamed(namedNodes, 'TapaCase');
          const screenNode = findNamed(namedNodes, 'Pantalla');

          tagSubtreeStt(placaNode, 2);
          tagSubtreeStt(cpuNode, 11);
          tagSubtreeStt(coolerNode, 11);
          tagSubtreeStt(ramNode0, 12);
          tagSubtreeStt(ramNode1, 12);
          tagSubtreeStt(hddNode, 13);
          tagSubtreeStt(ssdNode, 14);
          tagSubtreeStt(psuNode, 15);
          tagSubtreeStt(tapaNode, 1);
          tagSubtreeStt(screenNode, 17);

          // Target slot world positions (at assembled positions inside case)
          const boxCenterWorld = (obj?: THREE.Object3D, fallback?: [number, number, number]) => {
            if (obj) {
              const b = new THREE.Box3().setFromObject(obj);
              if (!b.isEmpty()) {
                const v = new THREE.Vector3();
                b.getCenter(v);
                return v;
              }
            }
            return fallback ? new THREE.Vector3(...fallback) : new THREE.Vector3(0, 4, 5);
          };

          targetWorldPos.set(0, boxCenterWorld(placaNode, [-0.1, 3.6, 5.2])); // Khay Mainboard
          targetWorldPos.set(1, boxCenterWorld(cpuNode, [-0.7, 5.8, 5.4])); // Socket CPU
          targetWorldPos.set(2, boxCenterWorld(ramNode1 ?? ramNode0, [1.2, 5.1, 5.6])); // Khe RAM
          targetWorldPos.set(3, boxCenterWorld(hddNode, [3.8, 6.5, 7.7])); // Khay HDD
          targetWorldPos.set(4, boxCenterWorld(ssdNode, [3.8, 5.7, 7.7])); // Khay SSD
          targetWorldPos.set(5, boxCenterWorld(psuNode, [-0.8, 8.1, 6.4])); // Khoang PSU
          targetWorldPos.set(6, boxCenterWorld(tapaNode, [0.8, 4.9, 9.4])); // Mặt hông Case
          targetWorldPos.set(7, new THREE.Vector3(-2.7, 5.3, 5.7)); // Cụm Rear I/O

          const restBox = new THREE.Box3().setFromObject(root);
          if (!restBox.isEmpty()) {
            const center = new THREE.Vector3();
            restBox.getCenter(center);
            const boxSize = new THREE.Vector3();
            restBox.getSize(boxSize);
            sceneCenterRef.current.copy(center);
            sceneRadiusRef.current = Math.max(boxSize.length() * 0.92, 16);
          }

          const nodeCenters = {
            cpu: cpuNode ? computeNodeLocalCenter(cpuNode) : new THREE.Vector3(),
            ram: ramNode1 ? computeNodeLocalCenter(ramNode1) : new THREE.Vector3(),
            hdd: hddNode ? computeNodeLocalCenter(hddNode) : new THREE.Vector3(),
            ssd: ssdNode ? computeNodeLocalCenter(ssdNode) : new THREE.Vector3(),
            psu: psuNode ? computeNodeLocalCenter(psuNode) : new THREE.Vector3(),
            monitor: screenNode ? computeNodeLocalCenter(screenNode) : new THREE.Vector3(),
          };

          for (const item of lesson3Annotations) {
            const marker = new THREE.Object3D();
            if (item.attachTo === 'placa' && placaNode) {
              const localPos = placaNode.worldToLocal(
                new THREE.Vector3(item.anchor[0], item.anchor[1], item.anchor[2]),
              );
              marker.position.copy(localPos);
              placaNode.add(marker);
            } else if (item.attachTo === 'cpu' && cpuNode) {
              marker.position.copy(nodeCenters.cpu);
              cpuNode.add(marker);
            } else if (item.attachTo === 'ram' && (ramNode1 ?? ramNode0)) {
              const rNode = (ramNode1 ?? ramNode0)!;
              marker.position.copy(nodeCenters.ram);
              rNode.add(marker);
            } else if (item.attachTo === 'hdd' && hddNode) {
              marker.position.copy(nodeCenters.hdd);
              hddNode.add(marker);
            } else if (item.attachTo === 'ssd' && ssdNode) {
              marker.position.copy(nodeCenters.ssd);
              ssdNode.add(marker);
            } else if (item.attachTo === 'psu' && psuNode) {
              marker.position.copy(nodeCenters.psu);
              psuNode.add(marker);
            } else if (item.attachTo === 'monitor' && screenNode) {
              marker.position.copy(nodeCenters.monitor);
              screenNode.add(marker);
            } else {
              marker.position.set(item.anchor[0], item.anchor[1], item.anchor[2]);
              root.add(marker);
            }
            markers.set(item.stt, marker);
          }

          const registerMats = (stt: number, obj?: THREE.Object3D) => {
            if (!obj) return;
            const list: THREE.MeshStandardMaterial[] = sttToMaterials.get(stt) ?? [];
            obj.traverse((child) => {
              const mesh = child as THREE.Mesh;
              if (!mesh.isMesh) return;
              const arr = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const m of arr) {
                if (m && (m as THREE.MeshStandardMaterial).emissive) {
                  const std = m as THREE.MeshStandardMaterial;
                  if (!emissiveDefaults.has(std)) emissiveDefaults.set(std, std.emissive.clone());
                  list.push(std);
                }
              }
            });
            sttToMaterials.set(stt, list);
          };

          registerMats(1, tapaNode);
          registerMats(2, placaNode);
          registerMats(11, cpuNode);
          registerMats(11, coolerNode);
          registerMats(12, ramNode0);
          registerMats(12, ramNode1);
          registerMats(13, hddNode);
          registerMats(14, ssdNode);
          registerMats(15, psuNode);
          registerMats(17, screenNode);

          // 2. Sample exploded showcase pose at end of Take 01
          mixer.setTime(Math.max(REST_TIME + 0.1, clipDuration - 0.02));
          root.updateMatrixWorld(true);
          const expBox = new THREE.Box3().setFromObject(root);
          if (!expBox.isEmpty()) {
            const expCenter = new THREE.Vector3();
            expBox.getCenter(expCenter);
            const expSize = new THREE.Vector3();
            expBox.getSize(expSize);
            sceneCenterRef.current.lerp(expCenter, 0.55);
            sceneRadiusRef.current = Math.max(sceneRadiusRef.current, expSize.length() * 0.62);
          }
          for (const key of Object.keys(groupToNodeNames) as Lesson3GlbGroupKey[]) {
            for (const nodeName of groupToNodeNames[key]) {
              const node = namedNodes[nodeName];
              if (node) {
                explodedPoses[nodeName] = {
                  position: node.position.clone(),
                  quaternion: node.quaternion.clone(),
                  scale: node.scale.clone(),
                };
              }
            }
          }
        }

        syncingPoseRef.current = true;
        applyCameraFromPose(
          camera,
          controls,
          sceneCenterRef.current,
          sceneRadiusRef.current,
          pose,
        );
        syncingPoseRef.current = false;
        setLoading(false);
      })
      .catch(() => {
        if (!disposed) {
          setLoadError('Không tải được mô hình 3D computer-parts.glb.');
          setLoading(false);
        }
      });

    const getNodesForStt = (stt: number): THREE.Object3D[] => {
      if (stt === 1) return [namedNodes['TapaCase']].filter(Boolean);
      if (stt === 2 || (stt >= 3 && stt <= 10)) return [namedNodes['Placa']].filter(Boolean);
      if (stt === 11) return [namedNodes['Microprocesador'], namedNodes['DisipadorConVentilador']].filter(Boolean);
      if (stt === 12) {
        return [
          findNamed(namedNodes, 'RAM000', 'RAM.000'),
          findNamed(namedNodes, 'RAM001', 'RAM.001'),
        ].filter((n): n is THREE.Object3D => Boolean(n));
      }
      if (stt === 13) return [namedNodes['HDD']].filter(Boolean);
      if (stt === 14) return [namedNodes['SSD']].filter(Boolean);
      if (stt === 15) return [namedNodes['FuenteDePoderATX']].filter(Boolean);
      if (stt === 17) return [namedNodes['Pantalla']].filter(Boolean);
      return [];
    };

    const isSttInstalled = (stt: number, installedCnt: number): boolean => {
      for (let i = 0; i < installedCnt && i < lesson3AssemblySteps.length; i += 1) {
        const step = lesson3AssemblySteps[i];
        if (step.id === 'L3_S01' && stt >= 2 && stt <= 10) return true;
        if (step.focusStt === stt) return true;
        if (step.id === 'L3_S08' && (stt === 16 || stt === 17)) return true;
      }
      return false;
    };

    const pickPartAt = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveCandidates, true);
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (typeof cur.userData.lesson3Stt === 'number') {
            return cur.userData.lesson3Stt as number;
          }
          cur = cur.parent;
        }
      }
      return null;
    };

    const findNearestTarget = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let bestIdx: number | null = null;
      let bestDist = 96;
      const s = stateRef.current;
      lesson3AssemblySteps.forEach((step, idx) => {
        if (idx < s.installedCount) return;
        const pos3 = targetWorldPos.get(idx);
        if (!pos3) return;
        const p = pos3.clone().project(camera);
        if (p.z > 1) return;
        const sx = (p.x * 0.5 + 0.5) * rect.width;
        const sy = (-p.y * 0.5 + 0.5) * rect.height;
        const d = Math.hypot(px - sx, py - sy);
        // Slightly favor active step's slot when overlapping
        const adjusted = idx === s.stepIndex ? d * 0.78 : d;
        if (adjusted < bestDist) {
          bestDist = adjusted;
          bestIdx = idx;
        }
      });
      return bestIdx;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || stateRef.current.loading) return;
      const stt = pickPartAt(e.clientX, e.clientY);
      if (stt === null) return;
      const nodes = getNodesForStt(stt);
      if (!nodes.length) return;

      const s = stateRef.current;
      const canDrag = s.mode === 'guided' && !isSttInstalled(stt, s.installedCount) && stt !== 17;
      if (canDrag) {
        controls.enabled = false;
      }

      const primary = nodes[0];
      primary.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(primary);
      const boxCtr = new THREE.Vector3();
      box.getCenter(boxCtr);
      const camDir = camera.getWorldDirection(new THREE.Vector3()).negate();
      dragPlane.setFromNormalAndCoplanarPoint(camDir, boxCtr);

      dragState = {
        stt,
        nodes,
        startPoses: nodes.map((n) => n.position.clone()),
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        canDrag,
        anchorOffsetWorld: new THREE.Vector3(),
        hoveredStepIdx: null,
      };
      if (canDrag) {
        setDraggingStt(stt);
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragState) {
        if (stateRef.current.mode === 'guided' && !stateRef.current.loading) {
          const hover = pickPartAt(e.clientX, e.clientY);
          const draggable =
            hover !== null && !isSttInstalled(hover, stateRef.current.installedCount) && hover !== 17;
          renderer.domElement.style.cursor = hover !== null ? (draggable ? 'grab' : 'pointer') : 'default';
        }
        return;
      }

      if (Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 6) {
        dragState.moved = true;
      }
      if (!dragState.moved || !dragState.canDrag) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      // Project start point & current pointer onto dragPlane to compute exact world delta
      const p0 = new THREE.Vector2(
        ((dragState.startX - rect.left) / rect.width) * 2 - 1,
        -((dragState.startY - rect.top) / rect.height) * 2 + 1,
      );
      const p1 = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const h0 = new THREE.Vector3();
      const h1 = new THREE.Vector3();
      raycaster.setFromCamera(p0, camera);
      const ok0 = raycaster.ray.intersectPlane(dragPlane, h0);
      raycaster.setFromCamera(p1, camera);
      const ok1 = raycaster.ray.intersectPlane(dragPlane, h1);
      if (ok0 && ok1) {
        const deltaWorld = h1.sub(h0);
        dragState.nodes.forEach((n, idx) => {
          const baseWorld = dragState!.startPoses[idx].clone();
          if (n.parent) n.parent.localToWorld(baseWorld);
          baseWorld.add(deltaWorld);
          if (n.parent) n.parent.worldToLocal(baseWorld);
          n.position.copy(baseWorld);
        });
      }

      const nearest = findNearestTarget(e.clientX, e.clientY);
      if (nearest !== dragState.hoveredStepIdx) {
        dragState.hoveredStepIdx = nearest;
        setHoveredTargetIdx(nearest);
      }
    };

    const finishDrag = () => {
      if (!dragState) return;
      const cur = dragState;
      dragState = null;
      controls.enabled = true;
      renderer.domElement.style.cursor = 'default';
      setDraggingStt(null);
      setHoveredTargetIdx(null);

      // Snap dragged nodes cleanly back to startPoses; React guided step state animates if accepted
      cur.nodes.forEach((n, idx) => n.position.copy(cur.startPoses[idx]));

      if (!cur.moved) {
        callbacksRef.current.onSelectStt(cur.stt);
        callbacksRef.current.onInspectStt?.(cur.stt);
        return;
      }
      if (cur.canDrag) {
        callbacksRef.current.onDropPart?.(cur.stt, cur.hoveredStepIdx);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    const tmpVec = new THREE.Vector3();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTimeMs) / 1000);
      lastTimeMs = now;

      const s = stateRef.current;

      if (root && mixer) {
        if (s.mode === 'exploded') {
          if (s.playing) {
            playFraction += playDir * dt * 0.14;
            if (playFraction <= 0) {
              playFraction = 0;
              playDir = 1;
            } else if (playFraction >= 1) {
              playFraction = 1;
              playDir = -1;
            }
            if (now - lastReportMs > 90) {
              lastReportMs = now;
              callbacksRef.current.onPlayProgress?.(playFraction);
            }
          } else {
            playFraction = s.explode;
          }

          const maxEnd = Math.max(REST_TIME + 0.1, clipDuration - 0.02);
          const targetTime = REST_TIME + playFraction * (maxEnd - REST_TIME);
          mixer.setTime(targetTime);

          for (const key of Object.keys(groupToNodeNames) as Lesson3GlbGroupKey[]) {
            for (const nodeName of groupToNodeNames[key]) {
              const node = namedNodes[nodeName];
              if (node) {
                node.visible = key === 'tapa' ? s.showCover : true;
              }
            }
          }
        } else {
          // Guided showcase mode: display ALL un-installed parts outside Case, installed parts seated inside
          const stepGroupState = new Map<Lesson3GlbGroupKey, { visible: boolean; t: number }>();
          for (const key of Object.keys(groupToNodeNames) as Lesson3GlbGroupKey[]) {
            stepGroupState.set(key, { visible: true, t: 0 });
          }

          lesson3AssemblySteps.forEach((step, idx) => {
            const isCompleted = idx < s.installedCount;
            const isCurrent = idx === s.stepIndex && s.installedCount < lesson3AssemblySteps.length;
            for (const gKey of step.animateKeys) {
              if (isCompleted) {
                stepGroupState.set(gKey, { visible: true, t: 1 });
              } else if (isCurrent) {
                stepGroupState.set(gKey, { visible: true, t: s.animFraction });
              } else {
                stepGroupState.set(gKey, { visible: true, t: 0 });
              }
            }
          });

          const draggedNodeSet = new Set(dragState?.canDrag && dragState.moved ? dragState.nodes : []);

          for (const [gKey, st] of stepGroupState.entries()) {
            for (const nodeName of groupToNodeNames[gKey]) {
              const node = namedNodes[nodeName];
              const aPose = assembledPoses[nodeName];
              const ePose = explodedPoses[nodeName];
              if (!node || !aPose || !ePose) continue;
              node.visible = gKey === 'tapa' ? st.visible && (s.showCover || st.t === 0) : st.visible;
              if (draggedNodeSet.has(node)) continue;
              node.position.lerpVectors(ePose.position, aPose.position, st.t);
              if (st.t > 0 && st.t < 1) {
                node.position.y += Math.sin(st.t * Math.PI) * 1.4;
              }
              node.quaternion.slerpQuaternions(ePose.quaternion, aPose.quaternion, st.t);
              node.scale.lerpVectors(ePose.scale, aPose.scale, st.t);
            }
          }
        }

        root.updateMatrixWorld(true);

        // Emissive highlight for selected or dragged part
        for (const [mat, def] of emissiveDefaults.entries()) {
          mat.emissive.copy(def);
          mat.emissiveIntensity = 0;
        }
        const activeSttHighlight = dragState ? dragState.stt : s.selectedStt;
        const activeMats = sttToMaterials.get(activeSttHighlight);
        if (activeMats) {
          for (const mat of activeMats) {
            mat.emissive.set(dragState ? '#38BDF8' : '#22C55E');
            mat.emissiveIntensity = 0.36;
          }
        }
      }

      // Highlight ring for hovered or hinted slot in guided mode
      const ringIdx =
        s.mode === 'guided' ? (dragState?.hoveredStepIdx ?? s.highlightedStepIdx ?? null) : null;
      if (ringIdx !== null && targetWorldPos.has(ringIdx) && !s.loading) {
        highlightRing.position.copy(targetWorldPos.get(ringIdx)!);
        highlightRing.lookAt(camera.position);
        const pulse = (dragState?.hoveredStepIdx !== null ? 1.25 : 1.0) + Math.sin(now * 0.006) * 0.16;
        highlightRing.scale.setScalar(pulse);
        highlightRing.visible = true;
      } else {
        highlightRing.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);

      const w = renderer.domElement.clientWidth || VIEW_W;
      const h = renderer.domElement.clientHeight || VIEW_H;
      const showOverlay = s.showPins && !s.loading;

      for (const item of lesson3Annotations) {
        const el = pinRefs.current[item.stt];
        const marker = markers.get(item.stt);
        if (!el || !marker) continue;

        if (!showOverlay) {
          el.style.display = 'none';
          continue;
        }

        marker.getWorldPosition(tmpVec);
        tmpVec.project(camera);
        if (tmpVec.z > 1) {
          el.style.display = 'none';
          continue;
        }
        const x = (tmpVec.x * 0.5 + 0.5) * w;
        const y = (-tmpVec.y * 0.5 + 0.5) * h;
        el.style.display = 'flex';
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
      }

      // Project target slot chips in guided mode with 2D anti-overlap nudging
      const placedChips: { x: number; y: number }[] = [];
      lesson3AssemblySteps.forEach((_, idx) => {
        const el = targetChipRefs.current[idx];
        const pos3 = targetWorldPos.get(idx);
        if (!el || !pos3) return;
        const shouldShow =
          s.mode === 'guided' &&
          !s.loading &&
          idx >= s.installedCount &&
          idx <= Math.min(lesson3AssemblySteps.length - 1, s.installedCount + 2);
        if (!shouldShow) {
          el.style.display = 'none';
          return;
        }
        tmpVec.copy(pos3).project(camera);
        if (tmpVec.z > 1) {
          el.style.display = 'none';
          return;
        }
        let x = Math.min(w - 68, Math.max(68, (tmpVec.x * 0.5 + 0.5) * w));
        let y = Math.min(h - 24, Math.max(24, (-tmpVec.y * 0.5 + 0.5) * h));
        const offsets = [0, -34, 34, -68, 68, -102, 102];
        const baseY = y;
        for (const dy of offsets) {
          const candY = Math.min(h - 24, Math.max(24, baseY + dy));
          if (!placedChips.some((p) => Math.abs(p.x - x) < 130 && Math.abs(p.y - candY) < 32)) {
            y = candY;
            break;
          }
        }
        placedChips.push({ x, y });
        el.style.display = 'flex';
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
      });
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      ro?.disconnect();
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    syncingPoseRef.current = true;
    applyCameraFromPose(cam, ctrl, sceneCenterRef.current, sceneRadiusRef.current, pose);
    syncingPoseRef.current = false;
  }, [pose]);

  const activeItem = lesson3Annotations.find((a) => a.stt === selectedStt) ?? lesson3Annotations[0];

  const nudgePose = (dyaw: number, dzoom = 0) => {
    onPoseChange({
      yaw: pose.yaw + dyaw,
      pitch: pose.pitch,
      zoom: Math.min(2.2, Math.max(0.5, pose.zoom + dzoom)),
    });
  };

  return (
    <View style={styles.stack}>
      <View
        style={{
          width: '100%',
          aspectRatio: VIEW_W / VIEW_H,
          overflow: 'hidden',
          backgroundColor: '#27312E',
          borderRadius: 16,
          borderColor: c.line,
          borderWidth: 1,
          position: 'relative',
        }}
      >
        <div ref={hostRef} style={{ width: '100%', height: '100%', touchAction: 'none' }} />

        {size.width > 0 &&
          lesson3Annotations.map((item) => {
            const active = item.stt === (draggingStt ?? selectedStt);
            return (
              <button
                key={item.stt}
                type="button"
                ref={(el) => {
                  pinRefs.current[item.stt] = el;
                }}
                onClick={() => {
                  onSelectStt(item.stt);
                  onInspectStt?.(item.stt);
                }}
                title={`${item.stt}. ${item.vietnamese} (${item.english})`}
                style={{
                  position: 'absolute',
                  display: 'none',
                  transform: 'translate(-50%, -50%)',
                  width: active ? 29 : 24,
                  height: active ? 29 : 24,
                  borderRadius: 999,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? '#1D6F4E' : 'rgba(18, 28, 24, 0.88)',
                  color: '#FFFFFF',
                  border: active ? '2.5px solid #38BDF8' : '1.5px solid rgba(255,255,255,0.82)',
                  fontSize: active ? 12 : 10.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: active ? '0 0 0 3px rgba(56,189,248,0.35)' : '0 2px 6px rgba(0,0,0,0.45)',
                  zIndex: active ? 24 : 10,
                  padding: 0,
                }}
              >
                {item.stt}
              </button>
            );
          })}

        {size.width > 0 &&
          lesson3AssemblySteps.map((step, idx) => {
            const hovered = hoveredTargetIdx === idx || highlightedStepIdx === idx;
            return (
              <button
                key={step.id}
                type="button"
                ref={(el) => {
                  targetChipRefs.current[idx] = el;
                }}
                onClick={() => onClickTarget?.(idx)}
                style={{
                  position: 'absolute',
                  display: 'none',
                  transform: 'translate(-50%, -50%)',
                  padding: '4px 8px',
                  borderRadius: 999,
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: hovered ? '#1D6F4E' : 'rgba(16, 44, 34, 0.90)',
                  color: '#F0FCF2',
                  border: hovered ? '2px solid #86EFAC' : '1.5px dashed #7AE1AE',
                  fontSize: 10.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: hovered ? '0 0 0 4px rgba(134,239,172,0.35)' : '0 2px 8px rgba(0,0,0,0.45)',
                  zIndex: idx === stepIndex ? 38 : 28,
                  whiteSpace: 'nowrap',
                }}
              >
                ⊕ {step.targetLabel}
              </button>
            );
          })}

        {loading && (
          <View
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(16, 40, 31, 0.86)',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: 16,
            }}
          >
            <ActivityIndicator size="large" color={c.accent} />
            <Txt kind="button" color="#F0FCF2">
              Đang tải mô hình GLB Bài 3 (17 linh kiện)...
            </Txt>
            <Txt kind="small" color={c.heroText}>
              Tệp 3D chi tiết cao kèm hoạt ảnh lắp ráp Take 01.
            </Txt>
          </View>
        )}

        {Boolean(loadError) && (
          <View
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(30, 20, 20, 0.9)',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <Txt color="#FCA5A5">{loadError}</Txt>
          </View>
        )}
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
          accessibilityLabel="Chú thích trước"
          onPress={() => onSelectStt(selectedStt <= 1 ? 17 : selectedStt - 1)}
          style={({ pressed }) => ({
            minWidth: 36,
            minHeight: 36,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255,255,255,0.12)',
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Txt kind="button" color="#FFFFFF">
            ◀
          </Txt>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Xem chi tiết ${activeItem.vietnamese}`}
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
          accessibilityLabel="Chú thích tiếp theo"
          onPress={() => onSelectStt(selectedStt >= 17 ? 1 : selectedStt + 1)}
          style={({ pressed }) => ({
            minWidth: 36,
            minHeight: 36,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255,255,255,0.12)',
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Txt kind="button" color="#FFFFFF">
            ▶
          </Txt>
        </Pressable>
      </View>

      <View style={styles.spread}>
        <Txt kind="small" color={c.muted}>
          {mode === 'guided'
            ? 'Kéo linh kiện bên ngoài thả vào ⊕ vị trí lắp (hoặc chạm để xem thông tin)'
            : 'Kéo xoay 360° · Cuộn phóng to · Chạm số 1–17'}
        </Txt>
        <View style={styles.row}>
          <IconButton icon="rotate-left" label="Xoay trái" onPress={() => nudgePose(-0.42)} />
          <IconButton icon="rotate-right" label="Xoay phải" onPress={() => nudgePose(0.42)} />
          <IconButton icon="magnify-plus-outline" label="Phóng to" onPress={() => nudgePose(0, 0.22)} />
          <IconButton icon="magnify-minus-outline" label="Thu nhỏ" onPress={() => nudgePose(0, -0.22)} />
          <IconButton icon="backup-restore" label="Đặt lại góc nhìn" onPress={() => onPoseChange(lesson3CameraPresets.iso.pose)} />
        </View>
      </View>
    </View>
  );
}
