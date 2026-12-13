import type {
  BoneInterpolation,
  BoneKeyframe,
} from "../../domain/keyframes/bone-keyframe.js";
import type {
  CameraInterpolation,
  CameraKeyframe,
} from "../../domain/keyframes/camera-keyframe.js";
import type { LightKeyframe } from "../../domain/keyframes/light-keyframe.js";
import type {
  IKState,
  ModelDisplayKeyframe,
} from "../../domain/keyframes/modeldisplay-keyframe.js";
import type { MorphKeyframe } from "../../domain/keyframes/morph-keyframe.js";
import type { SelfShadowKeyframe } from "../../domain/keyframes/selfshadow-keyframe.js";
import type { BezierCurve } from "../../domain/types/bezier-curve.js";
import type { VMD, VMDHeader } from "../../domain/vmd.js";
import { BinaryWriter } from "../binary/binary-writer.js";
import { encodeShiftJIS } from "../encoding/shift-jis.js";
import {
  readBoneInterpolation,
  readCameraInterpolation,
} from "./vmd-reader.js";

export function writeVMDHeader(header: VMDHeader, writer: BinaryWriter): void {
  // VMD 2.0 signature
  writer.writeString("Vocaloid Motion Data 0002", 30);

  const modelName =
    header.modelName === header.originalModelName
      ? header.rawModelName
      : encodeShiftJIS(header.modelName);

  if (modelName.length > 20) {
    throw new RangeError("Model name exceeds 20 bytes.");
  }

  writer.writeBytes(modelName);

  if (modelName.length < 20) {
    writer.writeBytes(new Uint8Array(20 - modelName.length));
  }
}

export function writeBoneKeyframe(
  keyframe: BoneKeyframe,
  writer: BinaryWriter,
): void {
  const boneName =
    keyframe.boneName === keyframe.originalBoneName
      ? keyframe.rawBoneName
      : encodeShiftJIS(keyframe.boneName);

  if (boneName.length > 15) {
    throw new RangeError("Bone name exceeds 15 bytes.");
  }

  writer.writeBytes(boneName);

  if (boneName.length < 15) {
    writer.writeBytes(new Uint8Array(15 - boneName.length));
  }

  writer.writeUint32(keyframe.frameNumber);

  writer.writeFloat32(keyframe.position.x);
  writer.writeFloat32(keyframe.position.y);
  writer.writeFloat32(keyframe.position.z);

  writer.writeFloat32(keyframe.rotation.x);
  writer.writeFloat32(keyframe.rotation.y);
  writer.writeFloat32(keyframe.rotation.z);
  writer.writeFloat32(keyframe.rotation.w);

  writeBoneInterpolation(
    keyframe.interpolation,
    writer,
    keyframe.rawInterpolation,
  );
}

export function writeBoneKeyframes(
  keyframes: BoneKeyframe[],
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframes.length);

  for (const keyframe of keyframes) {
    writeBoneKeyframe(keyframe, writer);
  }
}

export function writeBoneBezierCurve(
  curve: BezierCurve,
  bytes: Uint8Array,
  offset: number,
): void {
  const values = [curve.x1, curve.y1, curve.x2, curve.y2];

  for (const value of values) {
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new RangeError(
        "Bezier curve values must be integers between 0 and 255.",
      );
    }
  }
  bytes[offset] = curve.x1;
  bytes[offset + 4] = curve.y1;
  bytes[offset + 8] = curve.x2;
  bytes[offset + 12] = curve.y2;
}

function isSameBoneInterpolation(
  a: BoneInterpolation,
  b: BoneInterpolation,
): boolean {
  const curves = ["x", "y", "z", "rotation"] as const;

  return curves.every((key) => {
    const left = a[key];
    const right = b[key];

    return (
      left.x1 === right.x1 &&
      left.y1 === right.y1 &&
      left.x2 === right.x2 &&
      left.y2 === right.y2
    );
  });
}

function createBoneInterpolationBytes(
  interpolation: BoneInterpolation,
): Uint8Array {
  const { x, y, z, rotation } = interpolation;

  validateBoneBezierCurve(x);
  validateBoneBezierCurve(y);
  validateBoneBezierCurve(z);
  validateBoneBezierCurve(rotation);

  const bytes = new Uint8Array(64);

  bytes.set(
    [
      x.x1,
      y.x1,
      0,
      0,
      x.y1,
      y.y1,
      z.y1,
      rotation.y1,
      x.x2,
      y.x2,
      z.x2,
      rotation.x2,
      x.y2,
      y.y2,
      z.y2,
      rotation.y2,
    ],
    0,
  );

  bytes.set(
    [
      y.x1,
      z.x1,
      rotation.x1,
      x.y1,
      y.y1,
      z.y1,
      rotation.y1,
      x.x2,
      y.x2,
      z.x2,
      rotation.x2,
      x.y2,
      y.y2,
      z.y2,
      rotation.y2,
      0,
    ],
    16,
  );

  bytes.set(
    [
      z.x1,
      rotation.x1,
      x.y1,
      y.y1,
      z.y1,
      rotation.y1,
      x.x2,
      y.x2,
      z.x2,
      rotation.x2,
      x.y2,
      y.y2,
      z.y2,
      rotation.y2,
      0,
      0,
    ],
    32,
  );

  bytes.set(
    [
      rotation.x1,
      x.y1,
      y.y1,
      z.y1,
      rotation.y1,
      x.x2,
      y.x2,
      z.x2,
      rotation.x2,
      x.y2,
      y.y2,
      z.y2,
      rotation.y2,
      0,
      0,
      0,
    ],
    48,
  );

  return bytes;
}

function validateBoneBezierCurve(curve: BezierCurve): void {
  const values = [curve.x1, curve.y1, curve.x2, curve.y2];

  if (
    values.some((value) => !Number.isInteger(value) || value < 0 || value > 255)
  ) {
    throw new RangeError(
      "Bone interpolation values must be integers between 0 and 255.",
    );
  }
}

export function writeBoneInterpolation(
  interpolation: BoneInterpolation,
  writer: BinaryWriter,
  rawInterpolation?: Uint8Array,
): void {
  if (rawInterpolation && rawInterpolation.length !== 64) {
    throw new RangeError("Bone interpolation must be 64 bytes.");
  }

  const originalInterpolation = rawInterpolation
    ? readBoneInterpolation(rawInterpolation)
    : undefined;

  if (
    originalInterpolation &&
    isSameBoneInterpolation(interpolation, originalInterpolation)
  ) {
    writer.writeBytes(rawInterpolation!);
    return;
  }

  const bytes = createBoneInterpolationBytes(interpolation);
  writer.writeBytes(bytes);
}

export function writeMorphKeyframe(
  keyframe: MorphKeyframe,
  writer: BinaryWriter,
): void {
  const morphName =
    keyframe.morphName === keyframe.originalMorphName
      ? keyframe.rawMorphName
      : encodeShiftJIS(keyframe.morphName);

  if (morphName.length > 15) {
    throw new RangeError("Morph name exceeds 15 bytes.");
  }

  writer.writeBytes(morphName);

  if (morphName.length < 15) {
    writer.writeBytes(new Uint8Array(15 - morphName.length));
  }

  writer.writeUint32(keyframe.frameNumber);

  writer.writeFloat32(keyframe.weight);
}

export function writeMorphKeyframes(
  keyframes: MorphKeyframe[],
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframes.length);

  for (const keyframe of keyframes) {
    writeMorphKeyframe(keyframe, writer);
  }
}

export function writeCameraKeyframe(
  keyframe: CameraKeyframe,
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframe.frameNumber);
  writer.writeFloat32(keyframe.distance);

  writer.writeFloat32(keyframe.position.x);
  writer.writeFloat32(keyframe.position.y);
  writer.writeFloat32(keyframe.position.z);

  writer.writeFloat32(keyframe.rotation.x);
  writer.writeFloat32(keyframe.rotation.y);
  writer.writeFloat32(keyframe.rotation.z);

  writeCameraInterpolation(
    keyframe.interpolation,
    writer,
    keyframe.rawInterpolation,
  );

  writer.writeUint32(keyframe.viewAngle);

  writer.writeUint8(keyframe.perspective ? 0 : 1);
}

export function writeCameraKeyframes(
  keyframes: CameraKeyframe[],
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframes.length);

  for (const keyframe of keyframes) {
    writeCameraKeyframe(keyframe, writer);
  }
}

function createCameraInterpolationBytes(
  interpolation: CameraInterpolation,
): Uint8Array {
  const curves = [
    interpolation.x,
    interpolation.y,
    interpolation.z,
    interpolation.rotation,
    interpolation.distance,
    interpolation.viewAngle,
  ];

  for (const curve of curves) {
    validateCameraBezierCurve(curve);
  }

  const bytes = new Uint8Array(24);

  curves.forEach((curve, index) => {
    const offset = index * 4;

    bytes[offset] = curve.x1;
    bytes[offset + 1] = curve.x2;
    bytes[offset + 2] = curve.y1;
    bytes[offset + 3] = curve.y2;
  });

  return bytes;
}

function isSameCameraInterpolation(
  a: CameraInterpolation,
  b: CameraInterpolation,
): boolean {
  const curves = ["x", "y", "z", "rotation", "distance", "viewAngle"] as const;

  return curves.every((key) => {
    const left = a[key];
    const right = b[key];

    return (
      left.x1 === right.x1 &&
      left.y1 === right.y1 &&
      left.x2 === right.x2 &&
      left.y2 === right.y2
    );
  });
}

function validateCameraBezierCurve(curve: BezierCurve): void {
  const values = [curve.x1, curve.y1, curve.x2, curve.y2];

  if (
    values.some((value) => !Number.isInteger(value) || value < 0 || value > 255)
  ) {
    throw new RangeError(
      "Camera interpolation values must be integers between 0 and 255.",
    );
  }
}

export function writeCameraInterpolation(
  interpolation: CameraInterpolation,
  writer: BinaryWriter,
  rawInterpolation?: Uint8Array,
): void {
  if (rawInterpolation && rawInterpolation.length !== 24) {
    throw new RangeError("Camera interpolation must be 24 bytes.");
  }

  const originalInterpolation = rawInterpolation
    ? readCameraInterpolation(rawInterpolation)
    : undefined;

  if (
    originalInterpolation &&
    isSameCameraInterpolation(interpolation, originalInterpolation)
  ) {
    writer.writeBytes(rawInterpolation!);
    return;
  }

  const bytes = createCameraInterpolationBytes(interpolation);
  writer.writeBytes(bytes);
}

export function writeLightKeyframe(
  keyframe: LightKeyframe,
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframe.frameNumber);

  writer.writeFloat32(keyframe.color.x);
  writer.writeFloat32(keyframe.color.y);
  writer.writeFloat32(keyframe.color.z);

  writer.writeFloat32(keyframe.direction.x);
  writer.writeFloat32(keyframe.direction.y);
  writer.writeFloat32(keyframe.direction.z);
}

export function writeLightKeyframes(
  keyframes: LightKeyframe[],
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframes.length);

  for (const keyframe of keyframes) {
    writeLightKeyframe(keyframe, writer);
  }
}

export function writeSelfShadowKeyframe(
  keyframe: SelfShadowKeyframe,
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframe.frameNumber);

  writer.writeUint8(keyframe.mode);

  writer.writeFloat32(keyframe.distance);
}

export function writeSelfShadowKeyframes(
  keyframes: SelfShadowKeyframe[],
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframes.length);

  for (const keyframe of keyframes) {
    writeSelfShadowKeyframe(keyframe, writer);
  }
}

export function writeModelDisplayKeyframe(
  keyframe: ModelDisplayKeyframe,
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframe.frameNumber);

  writer.writeUint8(keyframe.visible ? 1 : 0);

  writer.writeUint32(keyframe.ikStates.length);

  for (const ikState of keyframe.ikStates) {
    writeIKState(ikState, writer);
  }
}

export function writeIKState(ikState: IKState, writer: BinaryWriter): void {
  const ikName =
    ikState.name === ikState.originalName
      ? ikState.rawName
      : encodeShiftJIS(ikState.name);

  if (ikName.length > 20) {
    throw new RangeError("IK state name exceeds 20 bytes.");
  }

  writer.writeBytes(ikName);

  if (ikName.length < 20) {
    writer.writeBytes(new Uint8Array(20 - ikName.length));
  }

  writer.writeUint8(ikState.enabled ? 1 : 0);
}

export function writeModelDisplayKeyframes(
  keyframes: ModelDisplayKeyframe[],
  writer: BinaryWriter,
): void {
  writer.writeUint32(keyframes.length);

  for (const keyframe of keyframes) {
    writeModelDisplayKeyframe(keyframe, writer);
  }
}

export function writeVMD(vmd: VMD): Uint8Array {
  const writer = new BinaryWriter();

  writeVMDHeader(vmd.header, writer);
  writeBoneKeyframes(vmd.boneKeyframes, writer);
  writeMorphKeyframes(vmd.morphKeyframes, writer);
  writeCameraKeyframes(vmd.cameraKeyframes, writer);
  writeLightKeyframes(vmd.lightKeyframes, writer);
  writeSelfShadowKeyframes(vmd.selfShadowKeyframes, writer);
  writeModelDisplayKeyframes(vmd.modelDisplayKeyframes, writer);

  writer.writeBytes(vmd.remainingData);

  return writer.getBytes();
}
