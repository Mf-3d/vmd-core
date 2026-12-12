export type IKState = {
  rawName: Uint8Array;
  name: string;
  /**
   * The original name stored when the keyframe was read.
   * Used to determine whether the name has been modified.
   */
  originalName: string;
  enabled: boolean;
};

export type ModelDisplayKeyframe = {
  frameNumber: number;
  visible: boolean;
  ikStates: IKState[];
};
