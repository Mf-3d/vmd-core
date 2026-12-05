export type IKState = {
  name: string;
  enabled: boolean;
};

export type ModelDisplayKeyframe = {
  frameNumber: number;
  visible: boolean;
  ikStates: IKState[];
};