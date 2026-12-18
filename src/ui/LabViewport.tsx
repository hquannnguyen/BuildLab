import type { ComponentProps } from 'react';
import { WorkshopScene as SvgScene } from './LabViewportSvg';
import { Scene3D } from './Scene3D';

export { AssetPreview } from './LabViewportSvg';

export function WorkshopScene(props: ComponentProps<typeof SvgScene>) {
  return <Scene3D scene="workshop" props={props} fallback={<SvgScene {...props} />} />;
}
