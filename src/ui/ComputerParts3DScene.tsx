import type { ComponentProps } from 'react';
import { ComputerParts3DScene as SvgScene, lesson3CameraPresets as svgPresets } from './ComputerParts3DSceneSvg';
import { Scene3D } from './Scene3D';
import { lesson3CameraPresets, svgPoseAdapter } from './sceneShared';

export type { Lesson3CameraPresetKey, Lesson3CameraPose } from './sceneShared';
export { lesson3CameraPresets } from './sceneShared';

const adapter = svgPoseAdapter(lesson3CameraPresets.iso.pose, svgPresets.iso.pose);

export function ComputerParts3DScene(props: ComponentProps<typeof SvgScene>) {
  return (
    <Scene3D
      scene="lesson3"
      props={props}
      fallback={(
        <SvgScene {...props} pose={adapter.toSvg(props.pose)} onPoseChange={(next) => props.onPoseChange(adapter.fromSvg(next))} />
      )}
    />
  );
}
