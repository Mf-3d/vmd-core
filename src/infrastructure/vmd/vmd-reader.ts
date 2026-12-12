import type {
  BoneInterpolation,
  BoneKeyframe,
} from "../../domain/keyframes/bone-keyframe.js";
import type {
  CameraInterpolation,
  CameraKeyframe,
} from "../../domain/keyframes/camera-keyframe.js";
import { LightKeyframe } from "../../domain/keyframes/light-keyframe.js";
import {
  IKState,
  ModelDisplayKeyframe,
} from "../../domain/keyframes/modeldisplay-keyframe.js";
import { MorphKeyframe } from "../../domain/keyframes/morph-keyframe.js";
import { SelfShadowKeyframe } from "../../domain/keyframes/selfshadow-keyframe.js";
import { BezierCurve } from "../../domain/types/bezier-curve.js";
import { VMDWarning } from "../../domain/types/vmd-warning.js";
import type { VMD, VMDHeader } from "../../domain/vmd.js";
import { BinaryReader } from "../binary/binary-reader.js";

const VMD_SIGNATURE = "Vocaloid Motion Data 0002";

export function readVMDHeader(reader: BinaryReader): VMDHeader {
  const signature = decodeShiftJIS(reader.readBytes(30));

  if (signature !== VMD_SIGNATURE) {
    throw new Error("Invalid VMD signature.");
  }

  const rawModelName = reader.readBytes(20);
  const modelName = decodeShiftJIS(rawModelName);

  return {
    version: 2 as const,
    rawModelName,
    modelName,
  };
}

export function decodeShiftJIS(bytes: Uint8Array): string {
  const nullIndex = bytes.indexOf(0);
  const stringBytes = nullIndex === -1 ? bytes : bytes.subarray(0, nullIndex);
  return new TextDecoder("shift_jis").decode(stringBytes);
}

export function readBoneKeyframe(reader: BinaryReader): BoneKeyframe {
  const rawBoneName = reader.readBytes(15);
  const boneName = decodeShiftJIS(rawBoneName);
  const frameNumber = reader.readUint32();

  const position = {
    x: reader.readFloat32(),
    y: reader.readFloat32(),
    z: reader.readFloat32(),
  };

  const rotation = {
    x: reader.readFloat32(),
    y: reader.readFloat32(),
    z: reader.readFloat32(),
    w: reader.readFloat32(),
  };

  const rawInterpolation = reader.readBytes(64);
  const interpolation = readBoneInterpolation(rawInterpolation);

  return {
    rawBoneName,
    boneName,
    originalBoneName: boneName,
    frameNumber,
    position,
    rotation,
    interpolation,
    rawInterpolation,
  };
}

export function readBoneKeyframes(
  reader: BinaryReader,
  count: number,
): BoneKeyframe[] {
  const keyframes: BoneKeyframe[] = [];

  for (let i = 0; i < count; i++) {
    keyframes.push(readBoneKeyframe(reader));
  }

  return keyframes;
}

export function readBoneBezierCurve(bytes: Uint8Array): BezierCurve {
  return {
    x1: bytes[0],
    y1: bytes[1],
    x2: bytes[2],
    y2: bytes[3],
  };
}

export function readBoneInterpolation(bytes: Uint8Array): BoneInterpolation {
  if (bytes.length !== 64) {
    throw new RangeError("Bone interpolation must be 64 bytes.");
  }

  const xBytes = new Uint8Array([bytes[0], bytes[4], bytes[8], bytes[12]]);
  const yBytes = new Uint8Array([bytes[16], bytes[20], bytes[24], bytes[28]]);
  const zBytes = new Uint8Array([bytes[32], bytes[36], bytes[40], bytes[44]]);
  const rotationBytes = new Uint8Array([
    bytes[48],
    bytes[52],
    bytes[56],
    bytes[60],
  ]);

  return {
    x: readBoneBezierCurve(xBytes),
    y: readBoneBezierCurve(yBytes),
    z: readBoneBezierCurve(zBytes),
    rotation: readBoneBezierCurve(rotationBytes),
  };
}

export function readMorphKeyframe(reader: BinaryReader): MorphKeyframe {
  const rawMorphName = reader.readBytes(15);
  const morphName = decodeShiftJIS(rawMorphName);
  const frameNumber = reader.readUint32();
  const weight = reader.readFloat32();

  return {
    rawMorphName,
    morphName,
    originalMorphName: morphName,
    frameNumber,
    weight,
  };
}

export function readMorphKeyframes(
  reader: BinaryReader,
  count: number,
): MorphKeyframe[] {
  const keyframes: MorphKeyframe[] = [];

  for (let i = 0; i < count; i++) {
    keyframes.push(readMorphKeyframe(reader));
  }

  return keyframes;
}

export function readCameraKeyframe(reader: BinaryReader): CameraKeyframe {
  const frameNumber = reader.readUint32();
  const distance = reader.readFloat32();

  const position = {
    x: reader.readFloat32(),
    y: reader.readFloat32(),
    z: reader.readFloat32(),
  };

  const rotation = {
    x: reader.readFloat32(),
    y: reader.readFloat32(),
    z: reader.readFloat32(),
  };

  const interpolation = readCameraInterpolation(reader.readBytes(24));
  const viewAngle = reader.readUint32();
  const perspective = reader.readUint8() === 0;

  return {
    frameNumber,
    distance,
    position,
    rotation,
    interpolation,
    viewAngle,
    perspective,
  };
}

export function readCameraKeyframes(
  reader: BinaryReader,
  count: number,
): CameraKeyframe[] {
  const keyframes: CameraKeyframe[] = [];

  for (let i = 0; i < count; i++) {
    keyframes.push(readCameraKeyframe(reader));
  }

  return keyframes;
}

export function readCameraBezierCurve(bytes: Uint8Array): BezierCurve {
  return {
    x1: bytes[0],
    y1: bytes[2],
    x2: bytes[1],
    y2: bytes[3],
  };
}

export function readCameraInterpolation(
  bytes: Uint8Array,
): CameraInterpolation {
  if (bytes.length !== 24) {
    throw new RangeError("Camera interpolation must be 24 bytes.");
  }

  const curves: BezierCurve[] = [];

  for (let i = 0; i < 6; i++) {
    const curveBytes = bytes.slice(i * 4, (i + 1) * 4);
    curves.push(readCameraBezierCurve(curveBytes));
  }

  return {
    x: curves[0],
    y: curves[1],
    z: curves[2],
    rotation: curves[3],
    distance: curves[4],
    viewAngle: curves[5],
  };
}

export function readLightKeyframe(reader: BinaryReader): LightKeyframe {
  const frameNumber = reader.readUint32();

  const color = {
    x: reader.readFloat32(),
    y: reader.readFloat32(),
    z: reader.readFloat32(),
  };

  const direction = {
    x: reader.readFloat32(),
    y: reader.readFloat32(),
    z: reader.readFloat32(),
  };

  return {
    frameNumber,
    color,
    direction,
  };
}

export function readLightKeyframes(
  reader: BinaryReader,
  count: number,
): LightKeyframe[] {
  const keyframes: LightKeyframe[] = [];

  for (let i = 0; i < count; i++) {
    keyframes.push(readLightKeyframe(reader));
  }

  return keyframes;
}

export function readSelfShadowKeyframe(
  reader: BinaryReader,
): SelfShadowKeyframe {
  const frameNumber = reader.readUint32();
  const mode = reader.readUint8();
  const distance = reader.readFloat32();

  if (mode !== 0 && mode !== 1 && mode !== 2) {
    throw new RangeError("Invalid self shadow mode.");
  }

  return {
    frameNumber,
    mode,
    distance,
  };
}

export function readSelfShadowKeyframes(
  reader: BinaryReader,
  count: number,
): SelfShadowKeyframe[] {
  const keyframes: SelfShadowKeyframe[] = [];

  for (let i = 0; i < count; i++) {
    keyframes.push(readSelfShadowKeyframe(reader));
  }

  return keyframes;
}

export function readModelDisplayKeyframe(
  reader: BinaryReader,
): ModelDisplayKeyframe {
  const frameNumber = reader.readUint32();
  const visible = reader.readUint8() !== 0;
  const ikCount = reader.readUint32();
  const ikStates: IKState[] = [];

  for (let i = 0; i < ikCount; i++) {
    ikStates.push(readIKState(reader));
  }

  return {
    frameNumber,
    visible,
    ikStates,
  };
}

export function readIKState(reader: BinaryReader): IKState {
  const rawName = reader.readBytes(20);
  const name = decodeShiftJIS(rawName);
  const enabled = reader.readUint8() !== 0;

  return {
    rawName,
    name,
    originalName: name,
    enabled,
  };
}

export function readModelDisplayKeyframes(
  reader: BinaryReader,
  count: number,
): ModelDisplayKeyframe[] {
  const keyframes: ModelDisplayKeyframe[] = [];

  for (let i = 0; i < count; i++) {
    keyframes.push(readModelDisplayKeyframe(reader));
  }

  return keyframes;
}

export function readVMD(bytes: Uint8Array): VMD {
  const reader = new BinaryReader(bytes);

  const header = readVMDHeader(reader);

  const boneCount = reader.readUint32();
  const boneKeyframes = readBoneKeyframes(reader, boneCount);

  const morphCount = reader.readUint32();
  const morphKeyframes = readMorphKeyframes(reader, morphCount);

  const cameraCount = reader.readUint32();
  const cameraKeyframes = readCameraKeyframes(reader, cameraCount);

  const lightCount = reader.readUint32();
  const lightKeyframes = readLightKeyframes(reader, lightCount);

  const selfShadowCount = reader.readUint32();
  const selfShadowKeyframes = readSelfShadowKeyframes(reader, selfShadowCount);

  const modelDisplayCount = reader.readUint32();
  const modelDisplayKeyframes = readModelDisplayKeyframes(
    reader,
    modelDisplayCount,
  );

  const remainingData = reader.readBytes(bytes.length - reader.getOffset());

  const warnings: VMDWarning[] = [];

  if (remainingData.length > 0) {
    warnings.push({
      code: "UNKNOWN_TRAILING_DATA",
      message: `VMD contains ${remainingData.length} unknown trailing bytes.`,
    });
  }

  return {
    header,
    boneKeyframes,
    morphKeyframes,
    cameraKeyframes,
    lightKeyframes,
    selfShadowKeyframes,
    modelDisplayKeyframes,
    remainingData,
    warnings,
  };
}
