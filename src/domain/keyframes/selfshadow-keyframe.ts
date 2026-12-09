export type SelfShadowMode = 0 | 1 | 2;

export type SelfShadowKeyframe = {
  frameNumber: number;
  mode: SelfShadowMode;

  /**
   * Stored distance value.
   * MMD UI value L is converted using (10000 - L) / 100000.
   */
  distance: number;
};
