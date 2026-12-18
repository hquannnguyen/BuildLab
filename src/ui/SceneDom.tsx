'use dom';

// Runs inside a WebView on Android/iOS. Metro bundles this file for the web platform, so the imports below
// resolve to the *.web.tsx three.js scenes: phones get the same GLB models, textures and lighting as the web app.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { View } from 'react-native';
import { StaticProgressProvider } from '../data/progress';
import type { Locale, ThemeMode } from '../domain/learning';
import { BoardScene } from './BoardScene';
import { ComputerParts3DScene } from './ComputerParts3DScene';
import { DesktopPc3DScene } from './DesktopPc3DScene';
import { DreamPc3DScene } from './DreamPc3DScene';
import { WorkshopScene } from './LabViewport';
import { Part3DViewer } from './Part3DViewer';
import type { CameraPose, SceneName } from './sceneShared';

type AnyScene = ComponentType<Record<string, unknown>>;
const scenes: Record<SceneName, AnyScene> = {
  workshop: WorkshopScene as unknown as AnyScene,
  board: BoardScene as unknown as AnyScene,
  lesson3: ComputerParts3DScene as unknown as AnyScene,
  desktop: DesktopPc3DScene as unknown as AnyScene,
  dream: DreamPc3DScene as unknown as AnyScene,
  part: Part3DViewer as unknown as AnyScene,
};

// Installed apps serve the page and its models from file://, which fetch() refuses but XMLHttpRequest may read
if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
  const networkFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    if (url.protocol !== 'file:') return networkFetch(input, init);
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('GET', url.href);
      request.responseType = 'arraybuffer';
      request.onload = () => resolve(new Response(request.response as ArrayBuffer));
      request.onerror = () => reject(new TypeError(`Cannot read ${url.href}`));
      request.send();
    });
  };
}

// Scenes draw every frame; hold their frames while the screen is covered so hidden scenes cost no GPU time
let paused = false;
let held: FrameRequestCallback[] = [];
if (typeof window !== 'undefined') {
  const nextFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    if (!paused) return nextFrame(callback);
    held.push(callback);
    return 0;
  };
}
function setPaused(next: boolean) {
  paused = next;
  if (paused) return;
  const waiting = held;
  held = [];
  waiting.forEach((callback) => window.requestAnimationFrame(callback));
}

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

export default function SceneDom({ scene, sceneProps, handlers, theme, locale, active, onEvent }: {
  scene: SceneName;
  sceneProps: Record<string, unknown>;
  handlers: string[];
  theme: ThemeMode;
  locale: Locale;
  active: boolean;
  onEvent(name: string, args: unknown[]): Promise<void>;
  dom?: import('expo/dom').DOMProps;
}) {
  const [supported] = useState(hasWebGL);
  useEffect(() => { setPaused(!active); }, [active]);
  const emit = useRef(onEvent);
  emit.current = onEvent;

  // The camera pose is owned here: echoing it back through the native bridge would fight the user's drag.
  const incoming = sceneProps.pose as CameraPose | undefined;
  const [pose, setPose] = useState(incoming);
  const sent = useRef(new Set<string>());
  const incomingKey = JSON.stringify(incoming);
  useEffect(() => {
    if (!incoming || sent.current.delete(incomingKey)) return;
    sent.current.clear();
    setPose(incoming);
  }, [incomingKey]);

  const names = handlers.join();
  const callbacks = useMemo(() => Object.fromEntries(handlers.map((name) => [name, (...args: unknown[]) => {
    if (name === 'onPoseChange') {
      setPose(args[0] as CameraPose);
      sent.current.add(JSON.stringify(args[0]));
    }
    void emit.current(name, args);
  }])), [names]);

  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.overflow = 'hidden';
    if (!supported) void emit.current('$failed', []);
    const grab = (event: PointerEvent) => {
      if (event.target instanceof HTMLCanvasElement) void emit.current('$grab', [true]);
    };
    const release = () => { void emit.current('$grab', [false]); };
    window.addEventListener('pointerdown', grab, true);
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    return () => {
      window.removeEventListener('pointerdown', grab, true);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
    };
  }, [supported]);

  if (!supported) return null;
  const Scene = scenes[scene];
  return (
    <StaticProgressProvider theme={theme} locale={locale}>
      {/* Fixed width: in the page's flex root the canvas and its container would otherwise keep growing each other */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: '100vw', overflow: 'hidden' }}>
        <View onLayout={(event) => { void emit.current('$height', [Math.ceil(event.nativeEvent.layout.height)]); }}>
          <Scene {...sceneProps} {...callbacks} {...(pose ? { pose } : null)} />
        </View>
      </div>
    </StaticProgressProvider>
  );
}
