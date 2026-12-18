import type { ComponentProps } from 'react';
import { Part3DViewer as SvgViewer } from './Part3DViewerSvg';
import { Scene3D } from './Scene3D';

export function Part3DViewer(props: ComponentProps<typeof SvgViewer>) {
  return <Scene3D scene="part" props={props} fallback={<SvgViewer {...props} />} />;
}
