import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AnyPart } from '../domain/catalog';
import { Chip, IconButton, Txt, styles, useColors } from './kit';
import {
  buildAio240Group,
  buildCaseFanGroup,
  buildCpuVariantGroup,
  buildDualTowerCoolerGroup,
  buildGpuGroup,
  buildMotherboardGroup,
  buildNvmeVariantGroup,
  buildSingleCableGroup,
  cloneGlbSubtree,
  loadModelGltf,
} from './pcThreeAssets';

type AnnotationItem = {
  id: string;
  label: string;
  detail: string;
  pos: THREE.Vector3;
};

function annotationsForPart(part: AnyPart): AnnotationItem[] {
  if (part.id === 'DRIVE_NVME_2TB') {
    return [
      {
        id: 'drive',
        label: 'Thanh ổ SSD M.2',
        detail:
          'Bảng mạch M.2 2280 chứa chip điều khiển (Controller), chip nhớ NAND Flash và chân vàng chuẩn Key-M cắm vào khe M2_1 trên bo mạch.',
        pos: new THREE.Vector3(-0.016, 0.018, -0.034),
      },
      {
        id: 'heatsink',
        label: 'Thanh tản nhiệt',
        detail:
          'Khối lá nhôm rãnh thoát nhiệt (Heatsink) gắn phủ lên bề mặt chip nhớ SSD qua lớp thermal pad để giảm nhiệt độ, tránh tụt tốc độ khi đọc/ghi liên tục.',
        pos: new THREE.Vector3(0.016, 0.014, 0.034),
      },
    ];
  }
  if (part.id === 'COOLER_AIO_240') {
    return [
      {
        id: 'pump',
        label: 'Block bơm CPU',
        detail:
          'Mặt đồng áp trực tiếp lên IHS CPU qua lớp keo tản nhiệt, dây nguồn bơm cắm vào chân PUMP_FAN1 trên bo mạch chủ.',
        pos: new THREE.Vector3(0.092, 0.015, 0.055),
      },
      {
        id: 'radiator',
        label: 'Két nước 240mm & 2 quạt',
        detail:
          'Dung dịch nóng được bơm qua ống tới lá nhôm radiator để 2 quạt 120mm (cắm CPU_FAN1) thổi nhiệt ra ngoài nóc vỏ máy.',
        pos: new THREE.Vector3(-0.085, 0.125, -0.075),
      },
    ];
  }
  if (part.category === 'gpu') {
    const frontZ = part.variant === 'triple' ? 0.172 : 0.114;
    return [
      {
        id: 'pcie',
        label: 'Chân vàng PCIe x16',
        detail:
          'Phần chân tiếp xúc cắm thẳng vào khe PCI_E1 x16 bọc thép gần CPU nhất; ấn đều hai đầu tới khi lẫy khóa bật tiếng tách.',
        pos: new THREE.Vector3(0.008, 0.02, -0.012),
      },
      {
        id: 'aux',
        label: 'Đầu nguồn phụ PCIe',
        detail: `Cắm đúng dây nguồn ${part.powerPin} từ bộ nguồn PSU (không dùng nhầm dây CPU 4+4 pin).`,
        pos: new THREE.Vector3(-0.082, 0.028, frontZ - 0.042),
      },
    ];
  }
  if (part.category === 'cable') {
    return [
      {
        id: 'target_end',
        label: 'Đầu cắm thiết bị',
        detail: `Đầu ${part.connector} cắm đúng chiều vào ${part.targetHeader}, ấn nhẹ tới khi ngàm khóa khớp.`,
        pos: new THREE.Vector3(-0.078, 0.022, 0),
      },
      {
        id: 'source_end',
        label: 'Đầu nguồn PSU / Vỏ',
        detail: part.summary,
        pos: new THREE.Vector3(0.078, 0.018, 0),
      },
    ];
  }
  return [];
}

function fitCameraToObject(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  obj: THREE.Object3D,
) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return;
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.04);
  const dist = (maxDim / (2 * Math.tan((camera.fov * Math.PI) / 360))) * 1.65;
  controls.target.copy(center);
  camera.position.set(center.x - dist * 0.65, center.y + dist * 0.72, center.z + dist * 0.75);
  camera.near = Math.max(0.002, dist / 100);
  camera.far = dist * 25;
  camera.updateProjectionMatrix();
  controls.minDistance = dist * 0.45;
  controls.maxDistance = dist * 2.5;
  controls.update();
}

export function Part3DViewer({ part }: { part: AnyPart }) {
  const c = useColors();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  const annotations = annotationsForPart(part);
  const activeAnnotation = annotations.find((a) => a.id === activeNoteId) ?? annotations[0] ?? null;

  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;
  const annotationsRef = useRef<AnnotationItem[]>([]);
  annotationsRef.current = annotations;

  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const ctrlRef = useRef<OrbitControls | null>(null);
  const targetObjRef = useRef<THREE.Object3D | null>(null);
  const pinRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setActiveNoteId(null);
  }, [part.id]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;
    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#132D24');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(36, 520 / 280, 0.004, 10);
    camRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    ctrlRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xdff5ea, 0x16261f, 0.65));
    const key = new THREE.DirectionalLight(0xfff9f0, 2.2);
    key.position.set(-0.6, 0.9, 0.7);
    key.castShadow = true;
    scene.add(key);

    const stage = new THREE.Group();
    scene.add(stage);
    targetObjRef.current = stage;

    async function mountPart() {
      let mesh: THREE.Group;
      if (part.category === 'board') {
        mesh = buildMotherboardGroup(part);
      } else if (part.category === 'cpu') {
        const cpuGltf = part.socket === 'LGA1700' ? await loadModelGltf('cpu') : undefined;
        mesh = buildCpuVariantGroup(part, cpuGltf);
      } else if (part.category === 'memory') {
        const ramGltf = await loadModelGltf('ram');
        mesh = new THREE.Group();
        const isDualKit = part.capacity.includes('2x') || part.id === 'RAM_D5_32';
        const stick1 = cloneGlbSubtree(ramGltf, (n) => n === 'Ram Stick 1');
        stick1.position.set(isDualKit ? -0.009 : 0, 0, 0);
        mesh.add(stick1);
        if (isDualKit) {
          const stick2 = cloneGlbSubtree(ramGltf, (n) => n === 'Ram Stick 1');
          stick2.position.set(0.009, 0, 0);
          mesh.add(stick2);
        }
        if (part.memoryType === 'DDR4') {
          mesh.traverse((o) => {
            const m = o as THREE.Mesh;
            if (m.isMesh && m.material) {
              const mat = (m.material as THREE.MeshStandardMaterial).clone();
              if (mat.color.r > 0.35 && mat.color.b > 0.45) mat.color.setHex(0x2d785b);
              m.material = mat;
            }
          });
        }
      } else if (part.category === 'storage') {
        if (part.storageInterface === 'SATA') {
          const sataGltf = await loadModelGltf('sata');
          mesh = cloneGlbSubtree(sataGltf);
        } else {
          const nvmeGltf = await loadModelGltf('nvme');
          mesh = buildNvmeVariantGroup(part, nvmeGltf, false);
        }
      } else if (part.category === 'cooler') {
        if (part.variant === 'tower') {
          mesh = buildDualTowerCoolerGroup();
        } else if (part.variant === 'aio') {
          mesh = buildAio240Group();
        } else {
          const coolerGltf = await loadModelGltf('cooler');
          mesh = cloneGlbSubtree(coolerGltf, undefined, (n) => n === 'heat spreader' || n === 'substrate');
        }
      } else if (part.category === 'gpu') {
        mesh = buildGpuGroup(part.variant === 'triple');
      } else if (part.category === 'case') {
        if (part.variant === 'fan') {
          mesh = buildCaseFanGroup();
        } else {
          const caseGltf = await loadModelGltf('case');
          mesh = cloneGlbSubtree(caseGltf);
        }
      } else if (part.category === 'cable') {
        mesh = buildSingleCableGroup(part.variant);
      } else {
        const psuGltf = await loadModelGltf('psu');
        mesh = cloneGlbSubtree(psuGltf);
      }

      if (disposed) return;
      stage.add(mesh);
      fitCameraToObject(camera, controls, stage);
      setReady(true);
    }

    void mountPart().catch(() => setReady(true));

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 280;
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
      controls.autoRotate = autoRotateRef.current;
      controls.autoRotateSpeed = 1.4;
      controls.update();
      renderer.render(scene, camera);

      const w = container.clientWidth || 520;
      const h = container.clientHeight || 280;
      for (const item of annotationsRef.current) {
        const el = pinRefs.current[item.id];
        if (!el) continue;
        tempVec.copy(item.pos).project(camera);
        const px = Math.min(w - 135, Math.max(6, (tempVec.x * 0.5 + 0.5) * w - 58));
        const py = Math.min(h - 38, Math.max(6, (-tempVec.y * 0.5 + 0.5) * h - 18));
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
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
  }, [part]);

  return (
    <View style={styles.stack}>
      <View
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        style={{
          width: '100%',
          height: 268,
          borderRadius: 14,
          backgroundColor: '#132D24',
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: c.line,
          position: 'relative',
        }}
      >
        <div ref={hostRef} style={{ width: '100%', height: '100%', touchAction: 'none' }} />
        {!ready && (
          <View style={{ position: 'absolute', left: 12, top: 12, backgroundColor: 'rgba(16,42,33,0.85)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}>
            <Txt kind="small" color="#D8F3E5">Đang tải mô hình 3D...</Txt>
          </View>
        )}
        {size.width > 0 &&
          annotations.map((item) => {
            const active = activeAnnotation?.id === item.id;
            return (
              <div
                key={item.id}
                ref={(el) => {
                  pinRefs.current[item.id] = el;
                }}
                style={{ position: 'absolute', left: 0, top: 0, zIndex: active ? 6 : 4 }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => setActiveNoteId(item.id)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                    borderRadius: 9,
                    borderWidth: 1.5,
                    borderColor: active ? '#FFFFFF' : '#84F2BE',
                    backgroundColor: active ? '#BDECCB' : 'rgba(16, 48, 37, 0.92)',
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Txt
                    kind="small"
                    color={active ? '#123325' : '#EEFBF3'}
                    style={{ fontWeight: '800', fontSize: 11.5 }}
                  >
                    {item.label}
                  </Txt>
                </Pressable>
              </div>
            );
          })}
      </View>

      {annotations.length > 0 && (
        <View
          style={{
            backgroundColor: c.soft,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: c.line,
            padding: 11,
            gap: 8,
          }}
        >
          <View style={styles.wrap}>
            {annotations.map((item) => {
              const active = activeAnnotation?.id === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => setActiveNoteId(item.id)}
                >
                  <Chip tone={active ? 'green' : 'neutral'}>{item.label}</Chip>
                </Pressable>
              );
            })}
          </View>
          {activeAnnotation && <Txt kind="small">{activeAnnotation.detail}</Txt>}
        </View>
      )}

      <View style={styles.spread}>
        <Txt kind="small" color={c.muted} style={{ flexShrink: 1 }}>
          Kéo để xoay 360° · Cuộn để phóng to/thu nhỏ
        </Txt>
        <View style={styles.wrap}>
          <IconButton
            icon={autoRotate ? 'pause' : 'play'}
            label={autoRotate ? 'Tạm dừng xoay' : 'Tự xoay'}
            onPress={() => setAutoRotate((v) => !v)}
          />
          <IconButton
            icon="restore"
            label="Đặt lại góc nhìn"
            onPress={() => {
              if (camRef.current && ctrlRef.current && targetObjRef.current) {
                fitCameraToObject(camRef.current, ctrlRef.current, targetObjRef.current);
              }
            }}
          />
        </View>
      </View>
    </View>
  );
}
