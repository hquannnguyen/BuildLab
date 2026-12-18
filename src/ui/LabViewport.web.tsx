import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { slotText } from '../domain/assembly';
import type { AssetId, SceneFocus, SlotId } from '../domain/assembly';
import { getCatalogPart, getPart } from '../domain/catalog';
import type { Selection } from '../domain/catalog';
import { useI18n } from './i18n';
import { IconButton, Txt, styles, useColors } from './kit';
import { buildCaseWiringHarnessParts, buildCpuVariantGroup, buildGpuGroup, buildMotherboardGroup, buildNvmeVariantGroup, buildSingleCableGroup, buildWorkbenchStageGroup, cloneGlbSubtree, loadModelGltf } from './pcThreeAssets';




import type { Vec, Mesh, Placement } from './sceneShared';
const fallbackMeshes: Partial<Record<AssetId, Mesh>> = require('../../assets/lab-meshes.json');

const VIEW_W = 560;
const VIEW_H = 470;

const BOARD_SEATED_POS = new THREE.Vector3(0.030, 0.282, -0.055);
const CASE_TARGET = new THREE.Vector3(0.0, 0.235, 0.0);
const CASE_BENCH_TARGET = new THREE.Vector3(-0.04, 0.14, -0.06);
const BOARD_TARGET = new THREE.Vector3(0.005, 0.282, -0.055);

const CASE_CAM_POS = new THREE.Vector3(-0.56, 0.34, 0.36);
const CASE_BENCH_CAM_POS = new THREE.Vector3(-1.5, 0.76, -0.06);
const BOARD_CAM_POS = new THREE.Vector3(-0.34, 0.31, 0.04);

function computeDeskPlacement(
  obj: THREE.Object3D,
  deskEuler: THREE.Euler,
  targetX: number,
  targetY: number,
  targetZ: number,
) {
  const savedPos = obj.position.clone();
  const savedQuat = obj.quaternion.clone();
  const deskQuat = new THREE.Quaternion().setFromEuler(deskEuler);
  obj.quaternion.copy(deskQuat);
  obj.position.set(0, 0, 0);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const center = new THREE.Vector3();
  const pos = savedPos.clone();
  if (!box.isEmpty()) {
    box.getCenter(center);
    pos.set(targetX - center.x, targetY - box.min.y, targetZ - center.z);
  }
  obj.position.copy(savedPos);
  obj.quaternion.copy(savedQuat);
  return { pos, quat: deskQuat };
}

function centerObjectOnBottom(obj: THREE.Object3D, targetX: number, targetY: number, targetZ: number) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return;
  const center = new THREE.Vector3();
  box.getCenter(center);
  obj.position.x += targetX - center.x;
  obj.position.y += targetY - box.min.y;
  obj.position.z += targetZ - center.z;
}

export function WorkshopScene({
  focus,
  currentAsset,
  placed,
  flight,
  choices,
  selected,
  correct,
  highlighted,
  selection,
  onTarget,
  onInspectPart,
  onDropPart,
}: {
  focus: SceneFocus;
  currentAsset?: AssetId;
  placed: Placement[];
  flight?: Placement & { fraction: number };
  choices: SlotId[];
  selected?: SlotId;
  correct?: boolean;
  highlighted?: SlotId;
  selection?: Selection;
  onTarget(target: SlotId): void;
  onInspectPart?(asset: AssetId): void;
  onDropPart?(asset: AssetId, target: SlotId | null): void;
}) {
  const { t, locale } = useI18n();
  const c = useColors();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [showGlass, setShowGlass] = useState(false);
  const [showWorkbench, setShowWorkbench] = useState(true);
  const [ready, setReady] = useState(false);
  const [dragHoverTarget, setDragHoverTarget] = useState<SlotId | null>(null);
  const [draggingAsset, setDraggingAsset] = useState<AssetId | null>(null);

  // Refs synced to animation loop without tearing down WebGL context
  const stateRef = useRef({ focus, currentAsset, placed, flight, choices, highlighted, showGlass, showWorkbench });
  stateRef.current = { focus, currentAsset, placed, flight, choices, highlighted, showGlass, showWorkbench };

  const callbacksRef = useRef({ onInspectPart, onDropPart });
  callbacksRef.current = { onInspectPart, onDropPart };

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const pinElementsRef = useRef<Partial<Record<SlotId, HTMLDivElement | null>>>({});
  const camGoalRef = useRef<{ target: THREE.Vector3; pos: THREE.Vector3 } | null>(null);

  const slotLocalAnchors = useRef<Record<SlotId, { parent: 'case' | 'board'; pos: THREE.Vector3 }>>({
    tray: { parent: 'case', pos: new THREE.Vector3(0.025, 0.365, -0.095) },
    socket: { parent: 'board', pos: new THREE.Vector3(0.012, 0.010, -0.028) },
    dimm: { parent: 'board', pos: new THREE.Vector3(0.012, 0.024, 0.0555) },
    cooler: { parent: 'board', pos: new THREE.Vector3(0.012, 0.048, -0.028) },
    nvme: { parent: 'board', pos: new THREE.Vector3(-0.046, 0.012, -0.028) },
    sata: { parent: 'case', pos: new THREE.Vector3(0.036, 0.145, 0.145) },
    power: { parent: 'case', pos: new THREE.Vector3(0.002, 0.055, -0.125) },
    cables: { parent: 'case', pos: new THREE.Vector3(0.025, 0.360, 0.115) },
    pcie: { parent: 'board', pos: new THREE.Vector3(-0.084, 0.014, -0.044) },
    panel: { parent: 'case', pos: new THREE.Vector3(0.0, 0.24, 0.2) },
  }).current;
  type ViewMode = 'all' | 'part' | 'slot';
  const focusRef = useRef<(mode: ViewMode) => void>(() => {});
  const [viewMode, setViewMode] = useState<ViewMode>('part');

  // Move camera smoothly when focus or workbench changes
  useEffect(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const isBench = focus === 'case' && showWorkbench;
    const target = focus === 'case' ? (isBench ? CASE_BENCH_TARGET : CASE_TARGET) : BOARD_TARGET;
    const camPos = focus === 'case' ? (isBench ? CASE_BENCH_CAM_POS : CASE_CAM_POS) : BOARD_CAM_POS;
    controls.target.copy(target);
    camera.position.copy(camPos);
    controls.update();
  }, [focus, showWorkbench]);

  // Frame the held part whenever the step (or focus) changes
  useEffect(() => {
    if (!ready) return;
    setViewMode('part');
    // Wait for the next drawn frame: that is when the part moves to its waiting place
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => focusRef.current('part')));
    return () => cancelAnimationFrame(frame);
  }, [ready, currentAsset, focus, showWorkbench]);

  // Once the current part is installed, pull back so the result is visible
  const currentPlaced = Boolean(currentAsset) && placed.some((entry) => entry.asset === currentAsset);
  useEffect(() => {
    if (!ready || !currentPlaced) return;
    setViewMode('all');
    focusRef.current('all');
  }, [ready, currentPlaced]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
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
    const darkBg = new THREE.Color('#132E24');
    const benchBg = new THREE.Color('#dde4e1');
    const initBench = stateRef.current.focus === 'case' && stateRef.current.showWorkbench;
    scene.background = initBench ? benchBg : darkBg;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, VIEW_W / VIEW_H, 0.02, 14);
    camera.position.copy(stateRef.current.focus === 'case' ? (initBench ? CASE_BENCH_CAM_POS : CASE_CAM_POS) : BOARD_CAM_POS);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.20;
    controls.maxDistance = 2.5;
    controls.target.copy(stateRef.current.focus === 'case' ? (initBench ? CASE_BENCH_TARGET : CASE_TARGET) : BOARD_TARGET);
    controls.update();
    controlsRef.current = controls;
    controls.addEventListener('start', () => { camGoalRef.current = null; });

    // Studio Lighting + Floor Shadow Catcher
    const hemi = new THREE.HemisphereLight(0xdff5ea, 0x16261f, 0.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff9f0, 2.2);
    keyLight.position.set(-0.9, 1.3, 0.85);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.2;
    keyLight.shadow.camera.far = 3.5;
    keyLight.shadow.camera.left = -0.5;
    keyLight.shadow.camera.right = 0.5;
    keyLight.shadow.camera.top = 0.6;
    keyLight.shadow.camera.bottom = -0.4;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88e5be, 0.85);
    rimLight.position.set(0.75, 0.8, -0.9);
    scene.add(rimLight);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 3),
      new THREE.ShadowMaterial({ opacity: 0.34 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle workbench grid
    const grid = new THREE.GridHelper(1.4, 20, 0x2f6852, 0x1f4939);
    grid.position.y = -0.001;
    scene.add(grid);

    const workbenchStage = buildWorkbenchStageGroup();
    workbenchStage.visible = initBench;
    scene.add(workbenchStage);

    const caseRoot = new THREE.Group();
    scene.add(caseRoot);

    const boardMountGroup = new THREE.Group();
    boardMountGroup.position.copy(BOARD_SEATED_POS);
    boardMountGroup.rotation.z = Math.PI / 2;
    const pickedBoard = getPart(selection?.board);
    const moboMesh = buildMotherboardGroup(pickedBoard?.category === 'board' ? pickedBoard : undefined);
    boardMountGroup.add(moboMesh);
    scene.add(boardMountGroup);
    const boardSeatedQuat = boardMountGroup.quaternion.clone();
    const boardDeskPlacement = computeDeskPlacement(boardMountGroup, new THREE.Euler(0, 0, 0), -0.10, 0.043, -0.46);

    // Slot highlight ring on active target
    const ringGeo = new THREE.RingGeometry(0.016, 0.022, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x8ef5c0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const highlightRing = new THREE.Mesh(ringGeo, ringMat);
    highlightRing.visible = false;
    scene.add(highlightRing);

    let glassNode: THREE.Object3D | null = null;
    const fans: THREE.Object3D[] = [];
    const partGroups: Partial<Record<AssetId, THREE.Group>> = {
      board: boardMountGroup,
    };
    const deskStandby: Partial<Record<'cpu' | 'ram' | 'cooler' | 'nvme' | 'cables', THREE.Group>> = {};
    const caseDeskPoses: Partial<Record<'sata' | 'psu' | 'cables' | 'panel', { pos: THREE.Vector3; quat: THREE.Quaternion }>> = {};
    const cablesSeatedPos = new THREE.Vector3(0, 0, 0);
    const cablesSeatedQuat = new THREE.Quaternion();

    const tagAsset = (root: THREE.Object3D, asset: AssetId) => {
      root.userData.assetId = asset;
      root.traverse((o) => {
        o.userData.assetId = asset;
      });
    };
    tagAsset(boardMountGroup, 'board');

    // Drag-and-drop & click-to-inspect state
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const planeHit = new THREE.Vector3();
    let dragState: {
      asset: AssetId;
      obj: THREE.Object3D;
      startX: number;
      startY: number;
      moved: boolean;
      canDrag: boolean;
      origPos: THREE.Vector3;
      origQuat: THREE.Quaternion;
      localCenterOffset: THREE.Vector3;
      hoveredTarget: SlotId | null;
    } | null = null;

    // Load all real GLB models asynchronously
    Promise.all([
      loadModelGltf('case'),
      loadModelGltf('cpu'),
      loadModelGltf('ram'),
      loadModelGltf('cooler'),
      loadModelGltf('nvme'),
      loadModelGltf('sata'),
      loadModelGltf('psu'),
    ])
      .then(([caseGltf, cpuGltf, ramGltf, coolerGltf, nvmeGltf, sataGltf, psuGltf]) => {
        if (disposed) return;

        // 1. PC Case
        const pcCase = cloneGlbSubtree(caseGltf);
        pcCase.traverse((obj) => {
          if (obj.name === 'Glass_Panel') {
            glassNode = obj;
            const mesh = obj as THREE.Mesh;
            if (mesh.material) {
              const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
              mat.transparent = true;
              mat.opacity = 0.22;
              mat.roughness = 0.08;
              mat.metalness = 0.1;
              mat.depthWrite = false;
              mesh.material = mat;
            }
          } else if (obj.name.startsWith('Front_Fan_') || obj.name === 'Rear_Fan') {
            fans.push(obj);
          }
        });
        caseRoot.add(pcCase);

        // 1b. Side panel: a draggable copy of the glass panel waits on the bench until step S09
        if (glassNode) {
          pcCase.updateMatrixWorld(true);
          const glassBox = new THREE.Box3().setFromObject(glassNode);
          if (!glassBox.isEmpty()) glassBox.getCenter(slotLocalAnchors.panel.pos);
          const glassClone = (glassNode as THREE.Object3D).clone() as THREE.Mesh;
          glassClone.matrix.copy(glassNode.matrixWorld);
          glassClone.matrix.decompose(glassClone.position, glassClone.quaternion, glassClone.scale);
          if (glassClone.material) {
            const m = (glassClone.material as THREE.MeshStandardMaterial).clone();
            m.transparent = true;
            m.opacity = 0.5;
            m.depthWrite = false;
            m.color = new THREE.Color('#9fdcc4');
            glassClone.material = m;
          }
          if (glassClone.geometry) {
            glassClone.add(new THREE.LineSegments(
              new THREE.EdgesGeometry(glassClone.geometry),
              new THREE.LineBasicMaterial({ color: 0x9ef5c8 }),
            ));
          }
          const panelGroup = new THREE.Group();
          panelGroup.add(glassClone);
          scene.add(panelGroup);
          partGroups.panel = panelGroup;
          tagAsset(panelGroup, 'panel');
          caseDeskPoses.panel = computeDeskPlacement(panelGroup, new THREE.Euler(0, 0, 0), -0.30, 0.002, 0.12);
        }

        // 2. CPU (variant-aware: Intel LGA1700 vs AMD AM4 gold pins vs AMD AM5)
        const pickedCpu = getPart(selection?.cpu);
        const cpuGroup = new THREE.Group();
        const cpuMesh = buildCpuVariantGroup(pickedCpu, cpuGltf);
        centerObjectOnBottom(cpuMesh, 0.012, 0.0052, -0.028);
        cpuGroup.add(cpuMesh);
        boardMountGroup.add(cpuGroup);
        partGroups.cpu = cpuGroup;
        tagAsset(cpuGroup, 'cpu');

        // 3. RAM Stick(s) (1 stick in DIMMA2, or 2 sticks in DIMMA2 + DIMMB2 for dual kit)
        const pickedRam = getPart(selection?.memory);
        const isDualRam = pickedRam?.category === 'memory' && pickedRam.capacity.includes('2x');
        const ramGroup = new THREE.Group();
        const ramStick = cloneGlbSubtree(ramGltf, (n) => n === 'Ram Stick 1');
        ramStick.rotation.y = Math.PI / 2;
        centerObjectOnBottom(ramStick, 0.012, 0.006, 0.0555);
        ramGroup.add(ramStick);
        if (isDualRam) {
          const ramStickB2 = cloneGlbSubtree(ramGltf, (n) => n === 'Ram Stick 1');
          ramStickB2.rotation.y = Math.PI / 2;
          centerObjectOnBottom(ramStickB2, 0.012, 0.006, 0.0765);
          ramGroup.add(ramStickB2);
        }
        boardMountGroup.add(ramGroup);
        partGroups.ram = ramGroup;
        tagAsset(ramGroup, 'ram');

        // 4. CPU Cooler (exclude duplicate CPU nodes inside cpu-with-cooler.glb)
        const coolerGroup = new THREE.Group();
        const coolerMesh = cloneGlbSubtree(
          coolerGltf,
          undefined,
          (n) => n.includes('heat spreader') || n.includes('substrate'),
        );
        centerObjectOnBottom(coolerMesh, 0.012, 0.0014, -0.028);
        coolerGroup.add(coolerMesh);
        boardMountGroup.add(coolerGroup);
        partGroups.cooler = coolerGroup;
        tagAsset(coolerGroup, 'cooler');

        // 5. NVMe SSD
        const pickedDrive = getPart(selection?.storage);
        const nvmeGroup = new THREE.Group();
        const nvmeMesh = buildNvmeVariantGroup(pickedDrive, nvmeGltf, true);
        nvmeMesh.rotation.y = Math.PI / 2;
        centerObjectOnBottom(nvmeMesh, -0.046, 0.0045, -0.028);
        nvmeGroup.add(nvmeMesh);
        boardMountGroup.add(nvmeGroup);
        partGroups.nvme = nvmeGroup;
        tagAsset(nvmeGroup, 'nvme');

        // 6. SATA 2.5" SSD (mounted in front-lower case tray)
        const sataGroup = new THREE.Group();
        const sataMesh = cloneGlbSubtree(sataGltf);
        sataMesh.rotation.z = Math.PI / 2;
        centerObjectOnBottom(sataMesh, 0.036, 0.135, 0.115);
        sataGroup.add(sataMesh);
        scene.add(sataGroup);
        partGroups.sata = sataGroup;
        tagAsset(sataGroup, 'sata');
        caseDeskPoses.sata = computeDeskPlacement(sataGroup, new THREE.Euler(0, 0, -Math.PI / 2), -0.26, 0.002, 0.56);

        // 7. PSU (Case_Black is centered at X=0, Z=0, Y=0..0.088; keep native origin to avoid Sleeve cable bias)
        const psuGroup = new THREE.Group();
        const psuMesh = cloneGlbSubtree(psuGltf);
        psuMesh.scale.setScalar(0.84);
        psuMesh.position.set(0.020, 0.022, -0.138);
        psuGroup.add(psuMesh);
        scene.add(psuGroup);
        partGroups.psu = psuGroup;
        tagAsset(psuGroup, 'psu');
        caseDeskPoses.psu = computeDeskPlacement(psuGroup, new THREE.Euler(0, Math.PI / 2, 0), -0.04, 0.002, -0.70);

        // 7b. Graphics card: seated in the PCIe x16 slot of the board
        const pickedGpu = getCatalogPart(selection?.gpu) ?? getCatalogPart('GPU_RTX4060');
        const gpuGroup = new THREE.Group();
        const gpuMesh = buildGpuGroup(pickedGpu?.category === 'gpu' && pickedGpu.variant === 'triple');
        gpuMesh.position.set(0.019, 0.195, -0.087);
        gpuGroup.add(gpuMesh);
        scene.add(gpuGroup);
        partGroups.gpu = gpuGroup;
        tagAsset(gpuGroup, 'gpu');

        // 8. Full Power & Signal Cable Harness (24-pin ATX, 8-pin CPU, SATA, Front I/O JFP1/USB3, CPU_FAN1)
        const withSata = pickedDrive?.category === 'storage' && pickedDrive.storageInterface === 'SATA';
        const cablesHarness = buildCaseWiringHarnessParts({ withGpu: false, withSata }).all;
        scene.add(cablesHarness);
        partGroups.cables = cablesHarness;
        tagAsset(cablesHarness, 'cables');
        const cableDeskObj = new THREE.Group();
        const atxDesk = buildSingleCableGroup('atx24');
        atxDesk.position.set(0, 0, -0.05);
        const epsDesk = buildSingleCableGroup('eps8');
        epsDesk.position.set(0, 0, 0.05);
        cableDeskObj.add(atxDesk, epsDesk);
        cableDeskObj.rotation.y = Math.PI / 2;
        centerObjectOnBottom(cableDeskObj, -0.28, 0.002, 0.34);
        scene.add(cableDeskObj);
        deskStandby.cables = cableDeskObj;
        tagAsset(cableDeskObj, 'cables');
        caseDeskPoses.cables = { pos: new THREE.Vector3(-0.34, -0.24, 0.30), quat: cablesSeatedQuat.clone() };

        // Desk standby copies of board parts (CPU, RAM, Cooler, M.2 NVMe) before they are placed on motherboard
        const makeStandby = (key: 'cpu' | 'ram' | 'cooler' | 'nvme', mesh: THREE.Object3D, tx: number, tz: number, rotEuler: THREE.Euler) => {
          const g = new THREE.Group();
          mesh.rotation.copy(rotEuler);
          g.add(mesh);
          centerObjectOnBottom(g, tx, 0.003, tz);
          scene.add(g);
          deskStandby[key] = g;
          tagAsset(g, key);
        };
        makeStandby('cpu', buildCpuVariantGroup(pickedCpu, cpuGltf), -0.30, -0.54, new THREE.Euler(0, 0, 0));
        makeStandby('ram', cloneGlbSubtree(ramGltf, (n) => n === 'Ram Stick 1'), -0.34, -0.40, new THREE.Euler(0, 0, Math.PI / 2));
        makeStandby(
          'cooler',
          cloneGlbSubtree(coolerGltf, undefined, (n) => n.includes('heat spreader') || n.includes('substrate')),
          -0.25,
          -0.70,
          new THREE.Euler(0, 0, 0),
        );
        if (!withSata) {
          makeStandby('nvme', buildNvmeVariantGroup(pickedDrive, nvmeGltf, true), -0.31, -0.28, new THREE.Euler(0, 0, 0));
        }

        setReady(true);
      })
      .catch(() => {
        setReady(true);
      });

    const slotOfAsset: Record<AssetId, SlotId> = {
      board: 'tray', cpu: 'socket', ram: 'dimm', cooler: 'cooler', nvme: 'nvme', sata: 'sata',
      psu: 'power', cables: 'cables', gpu: 'pcie', panel: 'panel',
    };
    focusRef.current = (mode) => {
      const st = stateRef.current;
      const asset = st.currentAsset;
      const dir = camera.position.clone().sub(controls.target).normalize();
      const benchOn = st.focus === 'case' && st.showWorkbench;
      let target = (st.focus === 'case' ? (benchOn ? CASE_BENCH_TARGET : CASE_TARGET) : BOARD_TARGET).clone();
      let dist = st.focus === 'case' ? (benchOn ? CASE_BENCH_CAM_POS.distanceTo(CASE_BENCH_TARGET) : CASE_CAM_POS.distanceTo(CASE_TARGET)) : BOARD_CAM_POS.distanceTo(BOARD_TARGET);
      if (mode === 'all' && asset === 'gpu' && st.focus === 'board') {
        // keep both the board and the card waiting below it in frame
        target = new THREE.Vector3(0.0, 0.22, -0.08);
        dist = 0.62;
      } else if (asset && mode === 'part') {
        // Desk copies are only on show with the workbench; close to the board the real part waits beside its slot
        const obj = (benchOn ? deskStandby[asset as keyof typeof deskStandby] : undefined) ?? partGroups[asset];
        if (obj) {
          obj.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(obj);
          if (!box.isEmpty()) {
            if (st.focus === 'board') {
              const anchor = slotLocalAnchors[slotOfAsset[asset]];
              box.expandByPoint(anchor.parent === 'board' ? boardMountGroup.localToWorld(anchor.pos.clone()) : anchor.pos);
            }
            target = box.getCenter(new THREE.Vector3());
            dist = Math.min(1.1, Math.max(0.34, box.getSize(new THREE.Vector3()).length() * 2.1));
          }
        }
      } else if (asset && mode === 'slot') {
        const anchor = slotLocalAnchors[slotOfAsset[asset]];
        target = anchor.pos.clone();
        if (anchor.parent === 'board') boardMountGroup.localToWorld(target);
        dist = st.focus === 'board' ? 0.34 : 0.62;
      }
      camGoalRef.current = { target, pos: target.clone().addScaledVector(dir, dist) };
    };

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

    const tempWorld = new THREE.Vector3();
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      const elapsed = clock.elapsedTime;
      const st = stateRef.current;

      const benchOn = st.focus === 'case' && st.showWorkbench;
      scene.background = benchOn ? benchBg : darkBg;
      workbenchStage.visible = benchOn;
      grid.visible = !benchOn;
      floor.visible = !benchOn;

      // Toggle case visibility based on focus
      caseRoot.visible = st.focus === 'case';
      if (glassNode) {
        const panelClosed = st.placed.some((p) => p.asset === 'panel') && st.flight?.asset !== 'panel';
        glassNode.visible = st.focus === 'case' && (st.showGlass || panelClosed);
      }

      // Smooth camera move toward the focus goal (cancelled as soon as the user orbits)
      const goal = camGoalRef.current;
      if (goal) {
        const k = 1 - Math.exp(-dt * 6);
        controls.target.lerp(goal.target, k);
        camera.position.lerp(goal.pos, k);
        if (controls.target.distanceTo(goal.target) < 0.002 && camera.position.distanceTo(goal.pos) < 0.004) {
          camGoalRef.current = null;
        }
      }

      // Gently spin case fans when PSU is installed
      const psuDone = st.placed.some((p) => p.asset === 'psu');
      if (psuDone) {
        for (const fan of fans) {
          fan.rotation.z += dt * 4.5;
        }
      }

      // Sync visibility & flight offsets of placed/flying assets
      const placedSet = new Set(st.placed.map((p) => p.asset));
      const moboBoxNode = workbenchStage.getObjectByName('Motherboard_Box');
      if (moboBoxNode) {
        moboBoxNode.visible = !placedSet.has('board') || st.flight?.asset === 'board';
      }
      (['cpu', 'ram', 'cooler', 'nvme', 'cables'] as const).forEach((k) => {
        const sb = deskStandby[k];
        if (sb && dragState?.obj !== sb) {
          sb.visible = benchOn && !placedSet.has(k);
        }
      });

      (['board', 'cpu', 'ram', 'cooler', 'nvme', 'sata', 'psu', 'cables', 'gpu', 'panel'] as AssetId[]).forEach((id) => {
        const grp = partGroups[id];
        if (!grp) return;
        if (dragState?.obj === grp) {
          grp.visible = true;
          return;
        }
        const isFlying = st.flight?.asset === id;
        const isPlaced = placedSet.has(id) && !isFlying;
        const showInBoardFocus = st.focus === 'case' || (id !== 'sata' && id !== 'psu' && id !== 'cables');

        if (id === 'board') {
          if (benchOn && !isPlaced && !isFlying) {
            grp.visible = true;
            grp.position.copy(boardDeskPlacement.pos);
            grp.quaternion.copy(boardDeskPlacement.quat);
          } else if (isFlying && st.flight) {
            grp.visible = true;
            if (benchOn) {
              grp.position.lerpVectors(boardDeskPlacement.pos, BOARD_SEATED_POS, st.flight.fraction);
              grp.position.y += Math.sin(st.flight.fraction * Math.PI) * 0.14;
              grp.quaternion.slerpQuaternions(boardDeskPlacement.quat, boardSeatedQuat, st.flight.fraction);
            } else {
              const rem = 1 - st.flight.fraction;
              grp.position.set(BOARD_SEATED_POS.x - rem * 0.14, BOARD_SEATED_POS.y + rem * 0.04, BOARD_SEATED_POS.z);
              grp.quaternion.copy(boardSeatedQuat);
            }
          } else {
            grp.visible = isPlaced && showInBoardFocus;
            grp.position.copy(BOARD_SEATED_POS);
            grp.quaternion.copy(boardSeatedQuat);
          }
        } else if (id === 'gpu') {
          const waiting = st.currentAsset === 'gpu' && !isPlaced && !isFlying;
          grp.visible = isPlaced || isFlying || waiting;
          const rem = isFlying && st.flight ? 1 - st.flight.fraction : 0;
          grp.position.set(waiting ? -0.14 : -rem * 0.14, 0, 0);
        } else if (id === 'sata' || id === 'psu' || id === 'cables' || id === 'panel') {
          const drivePart = getPart(selection?.storage);
          const isSataActive = drivePart?.category === 'storage' && drivePart.storageInterface === 'SATA';
          const showPendingDesk = benchOn && (id === 'psu' || id === 'panel' || (id === 'sata' && isSataActive));
          const deskPose = caseDeskPoses[id];
          if (showPendingDesk && deskPose && !isPlaced && !isFlying) {
            grp.visible = true;
            grp.position.copy(deskPose.pos);
            grp.quaternion.copy(deskPose.quat);
          } else if (isFlying && st.flight) {
            grp.visible = showInBoardFocus;
            if (benchOn && deskPose) {
              grp.position.lerpVectors(deskPose.pos, cablesSeatedPos, st.flight.fraction);
              grp.position.y += Math.sin(st.flight.fraction * Math.PI) * 0.12;
              grp.quaternion.slerpQuaternions(deskPose.quat, cablesSeatedQuat, st.flight.fraction);
            } else {
              const rem = 1 - st.flight.fraction;
              grp.position.set(-rem * 0.14, rem * 0.05, 0);
              grp.quaternion.copy(cablesSeatedQuat);
            }
          } else {
            grp.visible = id !== 'panel' && isPlaced && showInBoardFocus;
            grp.position.set(0, 0, 0);
            grp.quaternion.copy(cablesSeatedQuat);
          }
        } else {
          const waitingOnBoard = st.focus === 'board' && st.currentAsset === id && !isPlaced && !isFlying;
          grp.visible = ((isPlaced || isFlying) && showInBoardFocus) || waitingOnBoard;
          // Board child parts lift out along local +Y, or sit ready beside the board in board focus
          if (isFlying && st.flight) {
            const rem = 1 - st.flight.fraction;
            grp.position.set(0, rem * 0.11, 0);
          } else if (waitingOnBoard) {
            grp.position.set(0.025, 0.032, id === 'ram' ? -0.22 : -0.155);
          } else {
            grp.position.set(0, 0, 0);
          }
        }
      });

      // Highlight ring on active drag-hovered target or hinted slot
      const ringTarget = dragState?.hoveredTarget ?? st.highlighted;
      if (ringTarget) {
        const anchor = slotLocalAnchors[ringTarget];
        tempWorld.copy(anchor.pos);
        if (anchor.parent === 'board') {
          boardMountGroup.localToWorld(tempWorld);
          highlightRing.quaternion.setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
        } else {
          highlightRing.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
        }
        highlightRing.position.copy(tempWorld);
        const pulse = (dragState?.hoveredTarget ? 1.25 : 1) + Math.sin(elapsed * 5) * 0.16;
        highlightRing.scale.setScalar(pulse);
        highlightRing.visible = true;
      } else {
        highlightRing.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);

      // Project 3D target pins directly onto DOM overlays
      const w = container.clientWidth || VIEW_W;
      const h = container.clientHeight || VIEW_H;
      for (const id of st.choices) {
        const el = pinElementsRef.current[id];
        if (!el) continue;
        const anchor = slotLocalAnchors[id];
        tempWorld.copy(anchor.pos);
        if (anchor.parent === 'board') {
          boardMountGroup.localToWorld(tempWorld);
        }
        tempWorld.project(camera);
        const px = Math.min(w - 64, Math.max(4, (tempWorld.x * 0.5 + 0.5) * w - 29));
        const py = Math.min(h - 38, Math.max(4, (-tempWorld.y * 0.5 + 0.5) * h - 18));
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }
    };

    const pickPartAt = (clientX: number, clientY: number): { asset: AssetId; obj: THREE.Object3D; isPlaced: boolean } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointerNdc, camera);

      const placedSet = new Set(stateRef.current.placed.map((p) => p.asset));
      const candidates: THREE.Object3D[] = [];
      (['cpu', 'ram', 'cooler', 'nvme', 'cables'] as const).forEach((k) => {
        const sb = deskStandby[k];
        if (sb?.visible) candidates.push(sb);
      });
      (['sata', 'psu', 'cpu', 'ram', 'cooler', 'nvme', 'cables', 'gpu', 'panel'] as AssetId[]).forEach((id) => {
        const grp = partGroups[id];
        if (grp?.visible) candidates.push(grp);
      });
      if (boardMountGroup.visible) candidates.push(boardMountGroup);

      const hits = raycaster.intersectObjects(candidates, true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        let asset: AssetId | undefined;
        while (cur) {
          if (cur.userData?.assetId) {
            asset = cur.userData.assetId as AssetId;
            break;
          }
          cur = cur.parent;
        }
        if (!asset) continue;
        // Prefer child part root over boardMountGroup if both match
        const isStandby = Object.values(deskStandby).some((s) => s === hit.object || s?.children.includes(hit.object) || (cur && cur === s));
        const rootObj = isStandby
          ? (deskStandby[asset as keyof typeof deskStandby] ?? partGroups[asset]!)
          : partGroups[asset]!;
        return { asset, obj: rootObj, isPlaced: placedSet.has(asset) };
      }
      return null;
    };

    const findNearestSlot = (clientX: number, clientY: number): SlotId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let bestId: SlotId | null = null;
      let bestDist = 64;
      for (const id of stateRef.current.choices) {
        const anchor = slotLocalAnchors[id];
        tempWorld.copy(anchor.pos);
        if (anchor.parent === 'board') boardMountGroup.localToWorld(tempWorld);
        tempWorld.project(camera);
        const sx = (tempWorld.x * 0.5 + 0.5) * rect.width;
        const sy = (-tempWorld.y * 0.5 + 0.5) * rect.height;
        const dist = Math.hypot(px - sx, py - sy);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = id;
        }
      }
      return bestId;
    };

    let inspectCandidate: { asset: AssetId; x: number; y: number } | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const hit = pickPartAt(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.isPlaced) {
        inspectCandidate = { asset: hit.asset, x: e.clientX, y: e.clientY };
        return;
      }
      controls.enabled = false;
      const origPos = hit.obj.position.clone();
      const origQuat = hit.obj.quaternion.clone();
      hit.obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(hit.obj);
      const boxCenter = new THREE.Vector3();
      box.getCenter(boxCenter);
      const objWorld = new THREE.Vector3();
      hit.obj.getWorldPosition(objWorld);
      const localCenterOffset = objWorld.sub(boxCenter);

      const camDir = camera.getWorldDirection(new THREE.Vector3()).negate();
      const planeCenter = stateRef.current.focus === 'case' ? CASE_TARGET : BOARD_TARGET;
      dragPlane.setFromNormalAndCoplanarPoint(camDir, planeCenter);

      dragState = {
        asset: hit.asset,
        obj: hit.obj,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        canDrag: true,
        origPos,
        origQuat,
        localCenterOffset,
        hoveredTarget: null,
      };
      setDraggingAsset(hit.asset);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragState) {
        const hover = pickPartAt(e.clientX, e.clientY);
        renderer.domElement.style.cursor = hover ? (hover.isPlaced ? 'pointer' : 'grab') : 'default';
        return;
      }
      if (Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 6) {
        dragState.moved = true;
      }
      if (!dragState.moved) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width && rect.height) {
        pointerNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
          const desiredWorld = planeHit.clone().add(dragState.localCenterOffset);
          if (dragState.obj.parent) {
            dragState.obj.parent.worldToLocal(desiredWorld);
          }
          dragState.obj.position.copy(desiredWorld);
        }
      }
      const nextSlot = findNearestSlot(e.clientX, e.clientY);
      if (nextSlot !== dragState.hoveredTarget) {
        dragState.hoveredTarget = nextSlot;
        setDragHoverTarget(nextSlot);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (inspectCandidate) {
        const cand = inspectCandidate;
        inspectCandidate = null;
        if (Math.hypot(e.clientX - cand.x, e.clientY - cand.y) <= 6) {
          callbacksRef.current.onInspectPart?.(cand.asset);
        }
      }
      if (!dragState) return;
      const doneDrag = dragState;
      dragState = null;
      controls.enabled = true;
      setDragHoverTarget(null);
      setDraggingAsset(null);
      renderer.domElement.style.cursor = 'default';

      doneDrag.obj.position.copy(doneDrag.origPos);
      doneDrag.obj.quaternion.copy(doneDrag.origQuat);

      if (!doneDrag.moved) {
        callbacksRef.current.onInspectPart?.(doneDrag.asset);
      } else {
        callbacksRef.current.onDropPart?.(doneDrag.asset, doneDrag.hoveredTarget);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      ro.disconnect();
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  function nudgeOrbit(dYaw: number, dZoom = 1) {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    const offset = cam.position.clone().sub(controls.target);
    const sph = new THREE.Spherical().setFromVector3(offset);
    sph.theta += dYaw;
    sph.radius = Math.min(2.5, Math.max(0.20, sph.radius * dZoom));
    offset.setFromSpherical(sph);
    cam.position.copy(controls.target).add(offset);
    controls.update();
  }

  function resetCamera() {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    const isBench = focus === 'case' && showWorkbench;
    controls.target.copy(focus === 'case' ? (isBench ? CASE_BENCH_TARGET : CASE_TARGET) : BOARD_TARGET);
    cam.position.copy(focus === 'case' ? (isBench ? CASE_BENCH_CAM_POS : CASE_CAM_POS) : BOARD_CAM_POS);
    controls.update();
    camGoalRef.current = null;
    setViewMode('all');
    focusRef.current('all');
  }

  function changeView(mode: ViewMode) {
    setViewMode(mode);
    if (mode === 'all') resetCamera();
    else focusRef.current(mode);
  }

  return (
    <View style={styles.stack}>
      <View
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        style={{
          aspectRatio: VIEW_W / VIEW_H,
          width: '100%',
          backgroundColor: '#132E24',
          overflow: 'hidden',
          borderRadius: 15,
          position: 'relative',
        }}
      >
        <div
          ref={hostRef}
          style={{ width: '100%', height: '100%', position: 'relative', touchAction: 'none' }}
        />

        {!ready && (
          <View style={{ position: 'absolute', left: 14, top: 14, backgroundColor: 'rgba(16, 42, 33, 0.85)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>
            <Txt kind="small" color="#D8F3E5">{t('workshop.loading3d')}</Txt>
          </View>
        )}

        {size.width > 0 &&
          choices.map((id) => {
            const pressedWrong = selected === id && correct === false;
            const strong = highlighted === id || dragHoverTarget === id || (selected === id && correct);
            return (
              <div
                key={id}
                ref={(el) => {
                  pinElementsRef.current[id] = el;
                }}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  zIndex: dragHoverTarget === id ? 8 : 5,
                  pointerEvents: draggingAsset ? 'none' : 'auto',
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('workshop.pickSlotA11y', { label: slotText(id, locale).label })}
                  accessibilityState={{ selected: selected === id }}
                  onPress={() => onTarget(id)}
                  style={({ pressed }) => ({
                    minWidth: 50,
                    minHeight: 30,
                    paddingHorizontal: 5,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: 9,
                    borderWidth: 2,
                    backgroundColor: pressedWrong ? '#F6B9A4' : strong ? '#BDECCB' : 'rgba(22, 74, 53, 0.92)',
                    borderColor: pressedWrong ? '#FFE0CD' : '#BDECCB',
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Txt
                    kind="small"
                    color={pressedWrong || strong ? '#17392A' : '#F1FCF3'}
                    style={{ fontWeight: '800', fontSize: 10.5 }}
                  >
                    {slotText(id, locale).short}
                  </Txt>
                </Pressable>
              </div>
            );
          })}
      </View>

      <View style={{ gap: 8 }}>
        <View style={styles.wrap}>
          {(['all', 'part', 'slot'] as const).map((mode) => (
            <Pressable
              key={mode}
              accessibilityRole="button"
              accessibilityState={{ selected: viewMode === mode }}
              onPress={() => changeView(mode)}
              style={({ pressed }) => ({
                minHeight: 40,
                paddingHorizontal: 12,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: viewMode === mode ? c.primary : c.line,
                backgroundColor: viewMode === mode ? c.soft : c.surface,
                justifyContent: 'center',
                opacity: pressed ? 0.72 : 1,
              })}
            >
              <Txt kind="small" color={viewMode === mode ? c.primary : c.muted} style={{ fontWeight: '700' }}>
                {t(mode === 'all' ? 'workshop.viewAll' : mode === 'part' ? 'workshop.viewPart' : 'workshop.viewSlot')}
              </Txt>
            </Pressable>
          ))}
        </View>
        <Txt kind="small" color={c.muted}>{t('workshop.sceneHint')}</Txt>
        <View style={styles.wrap}>
          {focus === 'case' && (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowWorkbench((v) => !v)}
                style={({ pressed }) => ({
                  minHeight: 46,
                  paddingHorizontal: 10,
                  borderRadius: 13,
                  borderWidth: 1,
                  borderColor: showWorkbench ? c.primary : c.line,
                  backgroundColor: showWorkbench ? c.soft : c.surface,
                  justifyContent: 'center',
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <Txt kind="small" color={showWorkbench ? c.primary : c.muted} style={{ fontWeight: '700' }}>
                  {showWorkbench ? 'Bàn: Hiện' : 'Bàn: Ẩn'}
                </Txt>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowGlass((v) => !v)}
                style={({ pressed }) => ({
                  minHeight: 46,
                  paddingHorizontal: 10,
                  borderRadius: 13,
                  borderWidth: 1,
                  borderColor: showGlass ? c.primary : c.line,
                  backgroundColor: showGlass ? c.soft : c.surface,
                  justifyContent: 'center',
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <Txt kind="small" color={showGlass ? c.primary : c.muted} style={{ fontWeight: '700' }}>
                  {showGlass ? 'Kính: Hiện' : 'Kính: Ẩn'}
                </Txt>
              </Pressable>
            </>
          )}
          <IconButton icon="rotate-left" label="Xoay trái" onPress={() => nudgeOrbit(-0.4)} />
          <IconButton icon="rotate-right" label="Xoay phải" onPress={() => nudgeOrbit(0.4)} />
          <IconButton icon="magnify-plus-outline" label="Phóng to" onPress={() => nudgeOrbit(0, 0.85)} />
          <IconButton icon="restore" label="Đặt lại góc nhìn" onPress={resetCamera} />
        </View>
      </View>
    </View>
  );
}

// Fast SVG thumbnail preview for the bottom part-picker card
const sizes: Record<AssetId, Vec> = {
  board: [31, 23, 1.1],
  cpu: [7.5, 7.4, 1],
  ram: [1.05, 12, 2.42],
  cooler: [10.1, 9.8, 5.2],
  nvme: [10.3, 2.75, 0.65],
  sata: [8.2, 6.8, 0.9],
  psu: [12.5, 7.1, 5.4],
  cables: [10, 8, 2],
  gpu: [24, 4.4, 7.2],
  panel: [47, 40, 0.5],
};

function boxFaces(x: number, y: number, z: number, w: number, d: number, h: number, top: string, side: string, side2 = side) {
  const a: Vec = [x, y, z], b: Vec = [x + w, y, z], c: Vec = [x + w, y + d, z], e: Vec = [x, y + d, z];
  const lift = (p: Vec): Vec => [p[0], p[1], p[2] + h];
  const aa = lift(a), bb = lift(b), cc = lift(c), ee = lift(e);
  return [
    { points: [aa, bb, cc, ee], color: top },
    { points: [a, b, bb, aa], color: side },
    { points: [c, e, ee, cc], color: side },
    { points: [b, c, cc, bb], color: side2 },
    { points: [e, a, aa, ee], color: side2 },
  ];
}

const boardPreview = [
  ...boxFaces(-19.3, -13.5, 0, 31, 23, 0.72, '#2B6E56', '#1B493A', '#245B47'),
  ...boxFaces(-14, -10.2, 0.72, 7.8, 7.8, 0.55, '#B4C6B6', '#687E71'),
  ...[4.5, 6.95, 9.05].flatMap((x) => boxFaces(x, -11, 0.73, 0.9, 13.9, 0.8, '#233E35', '#172C26')),
  ...boxFaces(-11.5, 5.4, 0.73, 13.5, 0.7, 0.52, '#B2BEB2', '#6F9080'),
  ...boxFaces(-17.5, -12.8, 0.74, 1.8, 7.4, 1.42, '#A1B8AE', '#5C776B'),
];

const gpuPreview = [
  ...boxFaces(-12, -2.2, 1.3, 24, 4.4, 7.2, '#3C464F', '#242A30', '#2E363D'),
  ...boxFaces(-11, -1.7, 8.5, 22, 0.8, 0.3, '#76E0AA', '#3F8F6C'),
  ...boxFaces(-8.5, -0.6, 8.5, 6, 3.4, 0.25, '#1B2025', '#12161A'),
  ...boxFaces(1.5, -0.6, 8.5, 6, 3.4, 0.25, '#1B2025', '#12161A'),
  ...boxFaces(-12.7, -2.2, 1.3, 0.7, 4.4, 6.6, '#A9B4BD', '#6C7781'),
];
const panelPreview = [
  ...boxFaces(-23, -19, 0, 46, 1.2, 0.8, '#DDF7EA', '#7FA896'),
  ...boxFaces(-23, 19, 0, 46, 1.2, 0.8, '#DDF7EA', '#7FA896'),
  ...boxFaces(-23, -19, 0, 1.2, 39, 0.8, '#DDF7EA', '#7FA896'),
  ...boxFaces(22, -19, 0, 1.2, 39, 0.8, '#DDF7EA', '#7FA896'),
  ...boxFaces(-21.8, -17.8, 0.2, 43.6, 36.8, 0.3, '#6FB59B', '#4E8D76'),
];

export function AssetPreview({ asset }: { asset: AssetId }) {
  if (asset === 'cables') {
    return (
      <Svg width="100%" height="100%" viewBox="0 0 120 76" pointerEvents="none">
        <Path d="M18 52 C42 52, 46 22, 76 22 L102 22" stroke="#2DB87A" strokeWidth={5} fill="none" strokeLinecap="round" />
        <Path d="M18 38 C46 38, 52 54, 82 54 L102 54" stroke="#7AE8B4" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        <Path d="M14 45 L26 45 M96 18 L108 18 L108 26 L96 26 Z M96 50 L108 50 L108 58 L96 58 Z" stroke="#DDF7EA" strokeWidth={2.5} fill="#214E3C" />
      </Svg>
    );
  }
  const yaw = 0.55, pitch = 0.59, zoom = asset === 'board' || asset === 'gpu' ? 0.95 : asset === 'panel' ? 0.5 : 1.62;
  const sinY = Math.sin(yaw), cosY = Math.cos(yaw), sinP = Math.sin(pitch), cosP = Math.cos(pitch);
  const scale = 10.3 * zoom;
  const project = ([x, y, z]: Vec) => {
    const bx = x + 3.8, by = y + 2;
    const ay = bx * sinY + by * cosY;
    return {
      x: VIEW_W / 2 + (bx * cosY - by * sinY) * scale,
      y: VIEW_H / 2 + (ay * cosP - z * sinP) * scale,
      depth: ay * sinP + z * cosP,
    };
  };

  const faces =
    asset === 'board'
      ? boardPreview
      : asset === 'gpu'
        ? gpuPreview
        : asset === 'panel'
          ? panelPreview
          : (() => {
          const mesh = fallbackMeshes[asset];
          if (!mesh) return [];
          const sz = sizes[asset];
          const pts = mesh.vertices.map((v): Vec => [v[0] * sz[0] - 3.8, v[1] * sz[1] - 2, v[2] * sz[2]]);
          return mesh.triangles.map(([a, b, c, mat]) => ({ points: [pts[a], pts[b], pts[c]], color: mesh.colors[mat] }));
        })();

  const projected = faces
    .flatMap((item) => {
      const pts = item.points.map(project);
      const [a, b, c] = pts;
      const w = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      if (w < 0.025) return [];
      const d = pts.reduce((s, p) => s + p.depth, 0) / pts.length;
      return [{ path: 'M' + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L') + 'Z', color: item.color, depth: d }];
    })
    .sort((a, b) => a.depth - b.depth);

  return (
    <Svg width="100%" height="100%" viewBox={asset === 'board' ? '40 28 480 358' : '110 75 340 258'} pointerEvents="none">
      {projected.map((f, i) => (
        <Path key={i} d={f.path} fill={f.color} stroke={f.color} strokeWidth={0.2} />
      ))}
    </Svg>
  );
}
