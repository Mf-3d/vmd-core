export type SelfShadowMode = 0 | 1 | 2;

export type SelfShadowKeyframe = {
  frameNumber: number;
  mode: SelfShadowMode;
  distance: number;
};