import { type BoneKeyframe } from "./keyframes/bone-keyframe.js";
import { type CameraKeyframe } from "./keyframes/camera-keyframe.js";
import { type LightKeyframe } from "./keyframes/light-keyframe.js";
import { type ModelDisplayKeyframe } from "./keyframes/modeldisplay-keyframe.js";
import { type MorphKeyframe } from "./keyframes/morph-keyframe.js";
import { type SelfShadowKeyframe } from "./keyframes/selfshadow-keyframe.js";
import { type VMDWarning } from "./types/vmd-warning.js";

export type VMDVersion = 1 | 2;

export type VMDHeader = {
  version: 2;
  rawModelName: Uint8Array;
  modelName: string;
  originalModelName: string;
};

export type VMD = {
  header: VMDHeader;

  boneKeyframes: BoneKeyframe[];
  morphKeyframes: MorphKeyframe[];
  cameraKeyframes: CameraKeyframe[];
  lightKeyframes: LightKeyframe[];
  selfShadowKeyframes: SelfShadowKeyframe[];
  modelDisplayKeyframes: ModelDisplayKeyframe[];

  remainingData: Uint8Array;
  warnings: VMDWarning[];
};