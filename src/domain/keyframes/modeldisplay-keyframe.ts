export type IKState = {
  rawName: Uint8Array;
  name: string;
  enabled: boolean;
};

export type ModelDisplayKeyframe = {
  frameNumber: number;
  visible: boolean;
  ikStates: IKState[];
};