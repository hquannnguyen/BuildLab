import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { IconButton, Txt, styles, useColors } from './kit';
import { buildMotherboardGroup } from './pcThreeAssets';



import type { BoardTarget } from './sceneShared';
export type { BoardTarget } from './sceneShared';
const VIEW_W = 560;
const VIEW_H = 395;
const INITIAL_CAM = new THREE.Vector3(-0.08, 0.24, 0.25);
const INITIAL_TARGET = new THREE.Vector3(0.0, 0.0, 0.0);

const targets: Record<BoardTarget, { pos: THREE.Vector3; text: string; label: string }> = {
  cpu: { pos: new THREE.Vector3(0.012, 0.016, -0.028), text: 'CPU', label: 'Chọn socket CPU trên mô hình' },
  memory: { pos: new THREE.Vector3(0.012, 0.016, 0.060), text: 'RAM', label: 'Chọn khe RAM trên mô hình' },
};

export function BoardScene({
  onTarget,
  marked,
  correct,
}: {
  onTarget(target: BoardTarget): void;
  marked: BoardTarget | null;
  correct: boolean;
}) {
  const c = useColors();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const pinRefs = useRef<Partial<Record<BoardTarget, HTMLDivElement | null>>>({});

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;
    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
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
    scene.background = new THREE.Color('#10382C');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(36, VIEW_W / VIEW_H, 0.02, 5);
    camera.position.copy(INITIAL_CAM);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.16;
    controls.maxDistance = 0.7;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.copy(INITIAL_TARGET);
    controls.update();
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight(0xdff5ea, 0x16261f, 0.6);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff9f0, 2.2);
    key.position.set(-0.4, 0.8, 0.5);
    key.castShadow = true;
    scene.add(key);

    const grid = new THREE.GridHelper(0.6, 16, 0x2f6852, 0x1d4737);
    grid.position.y = -0.004;
    scene.add(grid);

    const mobo = buildMotherboardGroup();
    scene.add(mobo);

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
      controls.update();
      renderer.render(scene, camera);

      const w = container.clientWidth || VIEW_W;
      const h = container.clientHeight || VIEW_H;
      (Object.keys(targets) as BoardTarget[]).forEach((keyId) => {
        const el = pinRefs.current[keyId];
        if (!el) return;
        tempVec.copy(targets[keyId].pos).project(camera);
        const px = Math.min(w - 54, Math.max(4, (tempVec.x * 0.5 + 0.5) * w - 25));
        const py = Math.min(h - 46, Math.max(4, (-tempVec.y * 0.5 + 0.5) * h - 22));
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      });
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
  }, []);

  function nudge(dYaw: number, scale = 1) {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    const offset = cam.position.clone().sub(controls.target);
    const sph = new THREE.Spherical().setFromVector3(offset);
    sph.theta += dYaw;
    sph.radius = Math.min(0.7, Math.max(0.16, sph.radius * scale));
    offset.setFromSpherical(sph);
    cam.position.copy(controls.target).add(offset);
    controls.update();
  }

  return (
    <View style={styles.stack}>
      <View
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        style={{
          width: '100%',
          aspectRatio: VIEW_W / VIEW_H,
          overflow: 'hidden',
          backgroundColor: c.hero,
          borderRadius: 16,
          borderColor: c.line,
          borderWidth: 1,
          position: 'relative',
        }}
      >
        <div ref={hostRef} style={{ width: '100%', height: '100%', touchAction: 'none' }} />
        {size.width > 0 &&
          (Object.keys(targets) as BoardTarget[]).map((key) => {
            const target = targets[key];
            const selected = marked === key;
            return (
              <div
                key={key}
                ref={(el) => {
                  pinRefs.current[key] = el;
                }}
                style={{ position: 'absolute', left: 0, top: 0, zIndex: 5 }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={target.label}
                  onPress={() => onTarget(key)}
                  style={({ pressed }) => [
                    {
                      minHeight: 44,
                      minWidth: 50,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 10,
                      borderWidth: 2,
                      borderColor: selected && !correct ? '#ECAB68' : c.accent,
                      backgroundColor: selected ? (correct ? '#A9E8BD' : '#F5BF86') : 'rgba(22, 74, 53, 0.92)',
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <Txt kind="small" color={selected ? '#183B2C' : '#EEFBEF'} style={{ fontWeight: '800' }}>
                    {target.text}
                  </Txt>
                </Pressable>
              </div>
            );
          })}
      </View>
      <View style={styles.wrap}>
        <IconButton icon="rotate-left" label="Xoay trái" onPress={() => nudge(-0.4)} />
        <IconButton icon="rotate-right" label="Xoay phải" onPress={() => nudge(0.4)} />
        <IconButton icon="magnify-plus-outline" label="Phóng to" onPress={() => nudge(0, 0.85)} />
        <IconButton icon="magnify-minus-outline" label="Thu nhỏ" onPress={() => nudge(0, 1.18)} />
        <IconButton
          icon="restore"
          label="Đặt lại góc nhìn"
          onPress={() => {
            if (cameraRef.current && controlsRef.current) {
              controlsRef.current.target.copy(INITIAL_TARGET);
              cameraRef.current.position.copy(INITIAL_CAM);
              controlsRef.current.update();
            }
          }}
        />
      </View>
    </View>
  );
}
