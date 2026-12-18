import type { ComponentProps } from 'react';
import { DesktopPc3DScene as SvgScene } from './DesktopPc3DSceneSvg';
import { Scene3D } from './Scene3D';

export type { CameraPose } from './sceneShared';
export { cameraPresets } from './sceneShared';

export function DesktopPc3DScene(props: ComponentProps<typeof SvgScene>) {
  return <Scene3D scene="desktop" props={props} fallback={<SvgScene {...props} />} />;
}
