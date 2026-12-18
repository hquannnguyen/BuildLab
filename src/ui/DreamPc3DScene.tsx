import type { ComponentProps } from 'react';
import { DreamPc3DScene as SvgScene, dreamCameraPresets as svgPresets } from './DreamPc3DSceneSvg';
import { Scene3D } from './Scene3D';
import { dreamCameraPresets, svgPoseAdapter } from './sceneShared';

export type { DreamCameraPresetKey, DreamCameraPose } from './sceneShared';
export { dreamCameraPresets } from './sceneShared';

const adapter = svgPoseAdapter(dreamCameraPresets.iso.pose, svgPresets.iso.pose);

export function DreamPc3DScene(props: ComponentProps<typeof SvgScene>) {
  return (
    <Scene3D
      scene="dream"
      props={props}
      fallback={(
        <SvgScene {...props} pose={adapter.toSvg(props.pose)} onPoseChange={(next) => props.onPoseChange(adapter.fromSvg(next))} />
      )}
    />
  );
}
