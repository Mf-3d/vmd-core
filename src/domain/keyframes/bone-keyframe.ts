import { type BezierCurve } from "../types/bezier-curve.js";
import { type Quaternion } from "../types/quaternion.js";
import { type Vector3 } from "../types/vector3.js";

export type BoneInterpolation = {
  x: BezierCurve;
  y: BezierCurve;
  z: BezierCurve;
  rotation: BezierCurve;
};

export type BoneKeyframe = {
  boneName: string;
  rawBoneName: Uint8Array;
  /**
   * The original name stored when the keyframe was read.
   * Used to determine whether the name has been modified.
   */
  originalBoneName: string;
  frameNumber: number;
  position: Vector3;
  rotation: Quaternion;
  interpolation: BoneInterpolation;
  rawInterpolation: Uint8Array;
};
