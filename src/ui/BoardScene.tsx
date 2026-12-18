import type { ComponentProps } from 'react';
import { BoardScene as SvgScene } from './BoardSceneSvg';
import { Scene3D } from './Scene3D';

export type { BoardTarget } from './sceneShared';

export function BoardScene(props: ComponentProps<typeof SvgScene>) {
  return <Scene3D scene="board" props={props} fallback={<SvgScene {...props} />} />;
}
