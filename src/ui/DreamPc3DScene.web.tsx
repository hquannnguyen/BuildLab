import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { lesson4Parts } from '../domain/pcLesson4Model';
import type { Lesson4PartId } from '../domain/pcLesson4Model';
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
  iso: { label: 'Góc 3/4', pose: { yaw: 0.66, pitch: 1.22, zoom: 0.70 } },
  front: { label: 'Mặt trước', pose: { yaw: 0.08, pitch: 1.38, zoom: 0.76 } },
  left: { label: 'Bên kính', pose: { yaw: 1.48, pitch: 1.38, zoom: 0.78 } },
  rear: { label: 'Mặt sau', pose: { yaw: -1.62, pitch: 1.36, zoom: 0.76 } },
  top: { label: 'Từ trên', pose: { yaw: 0.62, pitch: 0.36, zoom: 0.72 } },
};

const VIEW_W = 560;
const VIEW_H = 420;

const dreamModule = require('../../assets/models/dream-computer-setup.glb');
const gltfLoader = new GLTFLoader();
let cachedDreamGltf: Promise<GLTF> | null = null;

function resolveAssetUri(mod: unknown): string {
  if (typeof mod === 'string') return mod;
  if (mod && typeof mod === 'object') {
    const record = mod as { uri?: string; default?: string };
    if (typeof record.uri === 'string') return record.uri;
    if (typeof record.default === 'string') return record.default;
  }
  throw new Error('Không tìm thấy tệp dream-computer-setup.glb');
}

function loadDreamGltf(): Promise<GLTF> {
  if (!cachedDreamGltf) {
    cachedDreamGltf = gltfLoader.loadAsync(resolveAssetUri(dreamModule));
  }
  return cachedDreamGltf;
}

function computeLocalCenter(node: THREE.Object3D): THREE.Vector3 {
  node.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(node);
  if (box.isEmpty()) return new THREE.Vector3();
  const centerWorld = new THREE.Vector3();
  box.getCenter(centerWorld);
  return node.worldToLocal(centerWorld);
}

function applyCamera(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  target: THREE.Vector3,
  radiusBase: number,
  pose: DreamCameraPose,
  explode: number,
  guided: boolean,
) {
  const expand = guided ? 0.34 : explode * 0.28;
  const radius = (radiusBase * (1.16 + expand)) / Math.max(0.45, pose.zoom);
  const polar = Math.min(2.35, Math.max(0.18, pose.pitch * 0.9));
  const offset = new THREE.Vector3().setFromSphericalCoords(radius, polar, pose.yaw);
  controls.target.copy(target);
  camera.position.copy(target).add(offset);
  controls.update();
}

export function DreamPc3DScene({
  mode,
  explode,
  fansRunning,
  stepIndex,
  installedCount,
  animFraction,
  selectedStt,
  showPins,
  showGlass,
  highlightedTargetStt,
  pose,
  onPoseChange,
  onSelectStt,
  onInspectStt,
  onDropPart,
  onClickTarget,
}: {
  mode: 'exploded' | 'guided';
  explode: number;
  fansRunning: boolean;
  stepIndex: number;
  installedCount: number;
  animFraction: number;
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
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [hoveredTargetStt, setHoveredTargetStt] = useState<number | null>(null);
  const [draggingStt, setDraggingStt] = useState<number | null>(null);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const centerRef = useRef(new THREE.Vector3(4.2, -2.5, -5.0));
  const radiusRef = useRef(26.0);
  const pinRefs = useRef<Partial<Record<number, HTMLButtonElement | null>>>({});
  const targetChipRefs = useRef<Partial<Record<number, HTMLButtonElement | null>>>({});
  const syncingPoseRef = useRef(false);

  const stateRef = useRef({
    mode,
    explode,
    fansRunning,
    stepIndex,
    installedCount,
    animFraction,
    selectedStt,
    showPins,
    showGlass,
    highlightedTargetStt,
    loading,
  });
  stateRef.current = {
    mode,
    explode,
    fansRunning,
    stepIndex,
    installedCount,
    animFraction,
    selectedStt,
    showPins,
    showGlass,
    highlightedTargetStt,
    loading,
  };

  const callbacksRef = useRef({ onPoseChange, onSelectStt, onInspectStt, onDropPart });
  callbacksRef.current = { onPoseChange, onSelectStt, onInspectStt, onDropPart };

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
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#14251E');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, VIEW_W / VIEW_H, 0.2, 320);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 88;
    controls.maxPolarAngle = Math.PI * 0.55;
    controlsRef.current = controls;

    controls.addEventListener('end', () => {
      if (syncingPoseRef.current) return;
      const offset = camera.position.clone().sub(controls.target);
      const dist = Math.max(0.1, offset.length());
      const sph = new THREE.Spherical().setFromVector3(offset);
      const guided = stateRef.current.mode === 'guided';
      const expand = guided ? 0.34 : stateRef.current.explode * 0.28;
      callbacksRef.current.onPoseChange({
        yaw: sph.theta,
        pitch: sph.phi / 0.9,
        zoom: (radiusRef.current * (1.16 + expand)) / dist,
      });
    });

    const hemi = new THREE.HemisphereLight(0xeefbf4, 0x16241d, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.1);
    keyLight.position.set(18, 28, 22);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x8be2be, 0.9);
    rimLight.position.set(-20, 14, -18);
    scene.add(rimLight);

    const floorGrid = new THREE.GridHelper(56, 28, 0x2f6852, 0x1d3b2f);
    scene.add(floorGrid);

    const highlightRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.14, 14, 36),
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

    type PartRuntime = {
      id: Lesson4PartId;
      stt: number;
      nodes: { node: THREE.Object3D; restPos: THREE.Vector3; explodeLocal: THREE.Vector3 }[];
      materials: THREE.MeshStandardMaterial[];
      marker?: THREE.Object3D;
      targetWorld: THREE.Vector3;
    };

    const partRuntimes: PartRuntime[] = [];
    const emissiveDefaults = new Map<THREE.MeshStandardMaterial, { color: THREE.Color; intensity: number }>();
    const interactiveCandidates: THREE.Object3D[] = [];

    type DragState = {
      rt: PartRuntime;
      startPoses: THREE.Vector3[];
      startX: number;
      startY: number;
      moved: boolean;
      canDrag: boolean;
      hoveredTargetStt: number | null;
    };
    let dragState: DragState | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();

    loadDreamGltf()
      .then((gltf) => {
        if (disposed) return;
        root = gltf.scene.clone(true);
        scene.add(root);

        const byName = new Map<string, THREE.Object3D>();
        root.traverse((obj) => {
          if (obj.name) byName.set(obj.name, obj);
          if ((obj as THREE.Light).isLight) {
            (obj as THREE.Light).intensity = 0.25;
          }
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const cloneMat = (m: THREE.Material) => {
              const cloned = m.clone();
              if (cloned.name === 'GlassM') {
                cloned.transparent = true;
                cloned.opacity = 0.24;
                cloned.depthWrite = false;
              }
              return cloned;
            };
            mesh.material = Array.isArray(mesh.material)
              ? mesh.material.map(cloneMat)
              : cloneMat(mesh.material);
          }
        });

        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        if (!box.isEmpty()) {
          const ctr = new THREE.Vector3();
          box.getCenter(ctr);
          const sz = new THREE.Vector3();
          box.getSize(sz);
          centerRef.current.copy(ctr);
          radiusRef.current = Math.max(sz.length() * 0.72, 22);
          floorGrid.position.set(ctr.x, box.min.y - 0.05, ctr.z);
        }

        for (const part of lesson4Parts) {
          const worldDelta = new THREE.Vector3(
            part.explodeOffset[0],
            part.explodeOffset[1],
            part.explodeOffset[2],
          );

          const runtime: PartRuntime = {
            id: part.id,
            stt: part.stt,
            nodes: [],
            materials: [],
            targetWorld: new THREE.Vector3(),
          };

          for (const nodeName of part.nodeNames) {
            const node = byName.get(nodeName);
            if (!node) continue;

            node.userData.lesson4Stt = part.stt;
            node.traverse((child) => {
              child.userData.lesson4Stt = part.stt;
            });
            interactiveCandidates.push(node);

            let explodeLocal = worldDelta.clone();
            if (node.parent) {
              const pWorldInv = new THREE.Matrix4().copy(node.parent.matrixWorld).invert();
              const origin = new THREE.Vector3().applyMatrix4(pWorldInv);
              const shifted = worldDelta.clone().applyMatrix4(pWorldInv);
              explodeLocal = shifted.sub(origin);
            }

            runtime.nodes.push({
              node,
              restPos: node.position.clone(),
              explodeLocal,
            });

            node.traverse((child) => {
              const mesh = child as THREE.Mesh;
              if (!mesh.isMesh) return;
              const arr = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const m of arr) {
                const std = m as THREE.MeshStandardMaterial;
                if (std && std.emissive) {
                  if (!emissiveDefaults.has(std)) {
                    emissiveDefaults.set(std, {
                      color: std.emissive.clone(),
                      intensity: std.emissiveIntensity ?? 1,
                    });
                  }
                  runtime.materials.push(std);
                }
              }
            });
          }

          const anchorNode =
            part.id === 'fans'
              ? byName.get('Corsair_Fan1') ?? runtime.nodes[0]?.node
              : part.id === 'glass'
                ? byName.get('GlassSide') ?? runtime.nodes[0]?.node
                : part.id === 'ram'
                  ? byName.get('RAM1') ?? runtime.nodes[0]?.node
                  : runtime.nodes[0]?.node;

          if (anchorNode) {
            const localCtr = computeLocalCenter(anchorNode);
            const marker = new THREE.Object3D();
            marker.position.copy(localCtr);
            anchorNode.add(marker);
            runtime.marker = marker;
            runtime.targetWorld.copy(localCtr);
            anchorNode.localToWorld(runtime.targetWorld);
          }

          partRuntimes.push(runtime);
        }

        if (gltf.animations[0]) {
          mixer = new THREE.AnimationMixer(root);
          const action = mixer.clipAction(gltf.animations[0]);
          action.setLoop(THREE.LoopRepeat, Infinity);
          action.play();
        }

        syncingPoseRef.current = true;
        applyCamera(
          camera,
          controls,
          centerRef.current,
          radiusRef.current,
          pose,
          stateRef.current.mode === 'exploded' ? stateRef.current.explode : 0,
          stateRef.current.mode === 'guided',
        );
        syncingPoseRef.current = false;
        setLoading(false);
      })
      .catch(() => {
        if (!disposed) {
          setLoadError('Không tải được mô hình 3D dream-computer-setup.glb.');
          setLoading(false);
        }
      });

    const pickPartAt = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveCandidates, true);
      let fallbackGlass: number | null = null;
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (typeof cur.userData.lesson4Stt === 'number') {
            const stt = cur.userData.lesson4Stt as number;
            // Let pointer pass through translucent Glass (#12) to solid parts unless Glass is the current step
            if (stt === 12 && stateRef.current.stepIndex !== 11) {
              fallbackGlass ??= stt;
              break;
            }
            return stt;
          }
          cur = cur.parent;
        }
      }
      return fallbackGlass;
    };

    const findNearestTargetStt = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let bestStt: number | null = null;
      let bestDist = 96;
      const s = stateRef.current;
      partRuntimes.forEach((rt, idx) => {
        if (idx < s.installedCount) return;
        const p = rt.targetWorld.clone().project(camera);
        if (p.z > 1) return;
        const sx = (p.x * 0.5 + 0.5) * rect.width;
        const sy = (-p.y * 0.5 + 0.5) * rect.height;
        const d = Math.hypot(px - sx, py - sy);
        const adjusted = idx === s.stepIndex ? d * 0.78 : d;
        if (adjusted < bestDist) {
          bestDist = adjusted;
          bestStt = rt.stt;
        }
      });
      return bestStt;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || stateRef.current.loading) return;
      const stt = pickPartAt(e.clientX, e.clientY);
      if (stt === null) return;
      const rt = partRuntimes.find((r) => r.stt === stt);
      if (!rt || !rt.nodes.length) return;

      const idx = rt.stt - 1;
      const s = stateRef.current;
      const canDrag = s.mode === 'guided' && idx >= s.installedCount;
      if (canDrag) {
        controls.enabled = false;
      }

      const primary = rt.nodes[0].node;
      primary.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(primary);
      const boxCtr = new THREE.Vector3();
      box.getCenter(boxCtr);
      const camDir = camera.getWorldDirection(new THREE.Vector3()).negate();
      dragPlane.setFromNormalAndCoplanarPoint(camDir, boxCtr);

      dragState = {
        rt,
        startPoses: rt.nodes.map((n) => n.node.position.clone()),
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        canDrag,
        hoveredTargetStt: null,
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
          const draggable = hover !== null && hover - 1 >= stateRef.current.installedCount;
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
        dragState.rt.nodes.forEach((entry, i) => {
          const baseWorld = dragState!.startPoses[i].clone();
          if (entry.node.parent) entry.node.parent.localToWorld(baseWorld);
          baseWorld.add(deltaWorld);
          if (entry.node.parent) entry.node.parent.worldToLocal(baseWorld);
          entry.node.position.copy(baseWorld);
        });
      }

      const nearest = findNearestTargetStt(e.clientX, e.clientY);
      if (nearest !== dragState.hoveredTargetStt) {
        dragState.hoveredTargetStt = nearest;
        setHoveredTargetStt(nearest);
      }
    };

    const finishDrag = () => {
      if (!dragState) return;
      const cur = dragState;
      dragState = null;
      controls.enabled = true;
      renderer.domElement.style.cursor = 'default';
      setDraggingStt(null);
      setHoveredTargetStt(null);

      cur.rt.nodes.forEach((entry, i) => entry.node.position.copy(cur.startPoses[i]));

      if (!cur.moved) {
        callbacksRef.current.onSelectStt(cur.rt.stt);
        callbacksRef.current.onInspectStt?.(cur.rt.stt);
        return;
      }
      if (cur.canDrag) {
        callbacksRef.current.onDropPart?.(cur.rt.stt, cur.hoveredTargetStt);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    const tmpV = new THREE.Vector3();
    let prevMs = performance.now();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - prevMs) / 1000);
      prevMs = now;

      const s = stateRef.current;

      if (root) {
        if (mixer && s.fansRunning) {
          mixer.update(dt);
        }

        const isDraggingRt = (rt: PartRuntime) =>
          dragState?.canDrag && dragState.moved && dragState.rt === rt;

        partRuntimes.forEach((rt, idx) => {
          let visible = true;
          let expFactor = 0;

          if (s.mode === 'exploded') {
            visible = rt.id === 'glass' ? s.showGlass : true;
            expFactor = s.explode;
          } else {
            // Showcase ALL parts cleanly: completed sit inside (0), active flies in (1 - animFraction), pending wait outside (1)
            visible = rt.id === 'glass' ? s.showGlass || idx >= s.installedCount : true;
            const isCompleted = idx < s.installedCount;
            const isCurrent = idx === s.stepIndex && s.installedCount < partRuntimes.length;
            expFactor = isCompleted ? 0 : isCurrent ? 1 - s.animFraction : 1;
          }

          if (isDraggingRt(rt)) {
            rt.nodes.forEach((item) => {
              item.node.visible = true;
            });
            return;
          }

          for (const item of rt.nodes) {
            item.node.visible = visible;
            item.node.position.copy(item.restPos).addScaledVector(item.explodeLocal, expFactor);
          }
        });

        root.updateMatrixWorld(true);

        for (const [mat, def] of emissiveDefaults.entries()) {
          mat.emissive.copy(def.color);
          mat.emissiveIntensity = def.intensity;
        }
        const highlightStt = dragState ? dragState.rt.stt : s.selectedStt;
        const selectedRt = partRuntimes.find((r) => r.stt === highlightStt);
        if (selectedRt && selectedRt.id !== 'glass') {
          for (const mat of selectedRt.materials) {
            mat.emissive.set(dragState ? '#38BDF8' : '#22C55E');
            mat.emissiveIntensity = 0.28;
          }
        }
      }

      const ringStt =
        s.mode === 'guided' ? (dragState?.hoveredTargetStt ?? s.highlightedTargetStt ?? null) : null;
      const ringRt = ringStt !== null ? partRuntimes.find((r) => r.stt === ringStt) : undefined;
      if (ringRt && !s.loading) {
        highlightRing.position.copy(ringRt.targetWorld);
        highlightRing.lookAt(camera.position);
        const pulse = (dragState?.hoveredTargetStt !== null ? 1.25 : 1.0) + Math.sin(now * 0.006) * 0.16;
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

      partRuntimes.forEach((rt) => {
        const el = pinRefs.current[rt.stt];
        if (!el || !rt.marker) return;

        let visiblePin = showOverlay;
        if (rt.id === 'glass' && !s.showGlass && s.mode === 'exploded') {
          visiblePin = false;
        }

        if (!visiblePin) {
          el.style.display = 'none';
          return;
        }

        rt.marker.getWorldPosition(tmpV);
        tmpV.project(camera);
        if (tmpV.z > 1) {
          el.style.display = 'none';
          return;
        }
        const x = (tmpV.x * 0.5 + 0.5) * w;
        const y = (-tmpV.y * 0.5 + 0.5) * h;
        el.style.display = 'flex';
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
      });

      // Project target slot chips in guided mode with 2D anti-overlap nudging
      const placedChips: { x: number; y: number }[] = [];
      partRuntimes.forEach((rt, idx) => {
        const el = targetChipRefs.current[rt.stt];
        if (!el) return;
        const shouldShow =
          s.mode === 'guided' &&
          !s.loading &&
          idx >= s.installedCount &&
          idx <= Math.min(partRuntimes.length - 1, s.installedCount + 2);
        if (!shouldShow) {
          el.style.display = 'none';
          return;
        }
        tmpV.copy(rt.targetWorld).project(camera);
        if (tmpV.z > 1) {
          el.style.display = 'none';
          return;
        }
        let x = Math.min(w - 68, Math.max(68, (tmpV.x * 0.5 + 0.5) * w));
        let y = Math.min(h - 24, Math.max(24, (-tmpV.y * 0.5 + 0.5) * h));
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
    applyCamera(
      cam,
      ctrl,
      centerRef.current,
      radiusRef.current,
      pose,
      mode === 'exploded' ? explode : 0,
      mode === 'guided',
    );
    syncingPoseRef.current = false;
  }, [pose, explode, mode]);

  const activePart = lesson4Parts.find((p) => p.stt === selectedStt) ?? lesson4Parts[0];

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
          backgroundColor: '#14251E',
          borderRadius: 16,
          borderColor: c.line,
          borderWidth: 1,
          position: 'relative',
        }}
      >
        <div ref={hostRef} style={{ width: '100%', height: '100%', touchAction: 'none' }} />

        {size.width > 0 &&
          lesson4Parts.map((item) => {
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
          lesson4Parts.map((item) => {
            const hovered = hoveredTargetStt === item.stt || highlightedTargetStt === item.stt;
            return (
              <button
                key={`target-${item.stt}`}
                type="button"
                ref={(el) => {
                  targetChipRefs.current[item.stt] = el;
                }}
                onClick={() => onClickTarget?.(item.stt)}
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
                  zIndex: item.stt - 1 === stepIndex ? 38 : 28,
                  whiteSpace: 'nowrap',
                }}
              >
                ⊕ {item.targetLabel}
              </button>
            );
          })}

        {loading && (
          <View
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(16, 40, 31, 0.88)',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: 16,
            }}
          >
            <ActivityIndicator size="large" color={c.accent} />
            <Txt kind="button" color="#F0FCF2">
              Đang tải mô hình Bài 4 (PC Tản nước Custom)...
            </Txt>
            <Txt kind="small" color={c.heroText}>
              Bao gồm RTX 2080 Ti, 4x RGB RAM, vòng tản nước cứng và 6 quạt chuyển động.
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
          accessibilityLabel="Linh kiện trước"
          onPress={() => onSelectStt(selectedStt <= 1 ? 12 : selectedStt - 1)}
          style={{ minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' }}
        >
          <Txt kind="button" color="#FFFFFF">
            ◀
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Xem chi tiết ${activePart.vietnamese}`}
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
          accessibilityLabel="Linh kiện tiếp theo"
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
          {mode === 'guided'
            ? 'Kéo linh kiện bên ngoài thả vào ⊕ vị trí lắp (hoặc chạm để xem thông tin)'
            : 'Kéo xoay 360° · Cuộn thu phóng · Chạm số 1–12'}
        </Txt>
        <View style={styles.row}>
          <IconButton icon="rotate-left" label="Xoay trái" onPress={() => nudgePose(-0.42)} />
          <IconButton icon="rotate-right" label="Xoay phải" onPress={() => nudgePose(0.42)} />
          <IconButton icon="magnify-plus-outline" label="Phóng to" onPress={() => nudgePose(0, 0.22)} />
          <IconButton icon="magnify-minus-outline" label="Thu nhỏ" onPress={() => nudgePose(0, -0.22)} />
          <IconButton icon="backup-restore" label="Đặt lại góc nhìn" onPress={() => onPoseChange(dreamCameraPresets.iso.pose)} />
        </View>
      </View>
    </View>
  );
}
