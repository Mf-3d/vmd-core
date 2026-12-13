import type { BezierCurve } from "../types/bezier-curve.js";
import type { Vector3 } from "../types/vector3.js";

export type CameraInterpolation = {
  x: BezierCurve;
  y: BezierCurve;
  z: BezierCurve;
  rotation: BezierCurve;
  distance: BezierCurve;
  viewAngle: BezierCurve;
};

export type CameraKeyframe = {
  frameNumber: number;
  distance: number;
  position: Vector3;
  rotation: Vector3;
  interpolation: CameraInterpolation;
  rawInterpolation: Uint8Array;
  viewAngle: number;
  perspective: boolean;
};