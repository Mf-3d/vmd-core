export type MorphKeyframe = {
  rawMorphName: Uint8Array;
  morphName: string;
  /**
   * The original name stored when the keyframe was read.
   * Used to determine whether the name has been modified.
   */
  originalMorphName: string;
  frameNumber: number;
  weight: number;
};
