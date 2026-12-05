import type { Vector3 } from "../types/vector3.js";

export type LightKeyframe = {
  frameNumber: number;
  color: Vector3;
  direction: Vector3;
};