import { BoneKeyframe } from "../../domain/keyframes/bone-keyframe.js";
import { CameraKeyframe } from "../../domain/keyframes/camera-keyframe.js";
import { LightKeyframe } from "../../domain/keyframes/light-keyframe.js";
import {
  IKState,
  ModelDisplayKeyframe,
} from "../../domain/keyframes/modeldisplay-keyframe.js";
import { MorphKeyframe } from "../../domain/keyframes/morph-keyframe.js";
import { SelfShadowKeyframe } from "../../domain/keyframes/selfshadow-keyframe.js";
import { VMD, VMDHeader } from "../../domain/vmd.js";
import { BinaryWriter } from "../binary/binary-writer.js";
import { encodeShiftJIS } from "../encoding/shift-jis.js";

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

  // TODO: 変換作業を挟む
  writer.writeBytes(keyframe.rawInterpolation);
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

  writer.writeBytes(keyframe.rawInterpolation);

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
