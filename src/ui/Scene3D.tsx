import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useProgress } from '../data/progress';
import SceneDom from './SceneDom';
import type { SceneName } from './sceneShared';

const LOAD_TIMEOUT = __DEV__ ? 120000 : 30000; // Metro bundles the DOM component on first use in development

/** Shows the three.js scene in a DOM component; the SVG scene stays up while it loads or if WebGL is missing. */
export function Scene3D({ scene, props, fallback }: { scene: SceneName; props: object; fallback: ReactNode }) {
  const { state } = useProgress();
  const [height, setHeight] = useState(0);
  const [failed, setFailed] = useState(false);
  const [grabbed, setGrabbed] = useState(false);
  const [active, setActive] = useState(true);
  useFocusEffect(useCallback(() => {
    setActive(true);
    return () => setActive(false);
  }, []));
  const ready = height > 0;

  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setFailed(true), LOAD_TIMEOUT);
    return () => clearTimeout(timer);
  }, [ready]);

  const entries = Object.entries(props) as [string, unknown][];
  const handlers = Object.fromEntries(entries.filter(([, value]) => typeof value === 'function')) as
    Record<string, (...args: unknown[]) => unknown>;
  const sceneProps = Object.fromEntries(entries.filter(([, value]) => typeof value !== 'function'));

  if (failed) return <>{fallback}</>;
  return (
    <View>
      {!ready && fallback}
      <View
        pointerEvents={ready ? 'auto' : 'none'}
        style={ready ? { width: '100%', height } : { position: 'absolute', left: 0, right: 0, top: 0, height: 420, opacity: 0 }}
      >
        <SceneDom
          scene={scene}
          sceneProps={sceneProps}
          handlers={Object.keys(handlers)}
          theme={state.theme}
          locale={state.locale ?? 'vi'}
          active={active}
          onEvent={async (name, args) => {
            if (name === '$height') { if (Number(args[0]) > 0) setHeight(Number(args[0])); }
            else if (name === '$failed') setFailed(true);
            else if (name === '$grab') setGrabbed(Boolean(args[0]));
            else handlers[name]?.(...args);
          }}
          // Touches on the 3D canvas rotate or drag; anywhere else the page keeps scrolling
          dom={{ style: { flex: 1 }, scrollEnabled: false, nestedScrollEnabled: grabbed }}
        />
      </View>
    </View>
  );
}
