import { describe, expect, it } from "vitest";
import {
  writeBoneKeyframe,
  writeBoneKeyframes,
  writeVMDHeader,
} from "./vmd-writer.js";
import { BinaryWriter } from "../binary/binary-writer.js";
import { BoneKeyframe } from "../../domain/keyframes/bone-keyframe.js";

describe("writeVMDHeader()", () => {
  it("writes a 50-byte VMD 2.0 header", () => {
    const writer = new BinaryWriter();

    writeVMDHeader(
      {
        version: 2,
        modelName: "Miku",
        rawModelName: new Uint8Array([
          0x4d, 0x69, 0x6b, 0x75, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0,
        ]),
        originalModelName: "Miku",
      },
      writer,
    );

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(50);
    expect(bytes.slice(0, 30)).toEqual(
      new Uint8Array([
        ...new TextEncoder().encode("Vocaloid Motion Data 0002"),
        ...new Uint8Array(5),
      ]),
    );
  });
});

describe("writeBoneKeyframe()", () => {
  it("Writes a bone keyframe", () => {
    const writer = new BinaryWriter();

    const keyframe: BoneKeyframe = {
      boneName: "センター",
      originalBoneName: "センター",
      rawBoneName: new Uint8Array(15),
      frameNumber: 30,
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(64),
    };

    writeBoneKeyframe(keyframe, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(111);

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint32(15, true)).toBe(30);

    expect(view.getFloat32(19, true)).toBe(1);
    expect(view.getFloat32(23, true)).toBe(2);
    expect(view.getFloat32(27, true)).toBe(3);

    expect(view.getFloat32(31, true)).toBe(0);
    expect(view.getFloat32(35, true)).toBe(0);
    expect(view.getFloat32(39, true)).toBe(0);
    expect(view.getFloat32(43, true)).toBe(1);
  });

  it("Encodes a modified bone name using Shift_JIS", () => {
    const writer = new BinaryWriter();

    const keyframe: BoneKeyframe = {
      boneName: "右腕",
      originalBoneName: "左腕",
      rawBoneName: new Uint8Array(15),
      frameNumber: 30,
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(64),
    };

    writeBoneKeyframe(keyframe, writer);

    expect(writer.getBytes().slice(0, 15)).toEqual(
      new Uint8Array([0x89, 0x45, 0x98, 0x72, ...new Uint8Array(11)]),
    );
  });

  it("Preserves the raw interpolation data", () => {
    const rawInterpolation = new Uint8Array(
      Array.from({ length: 64 }, (_, i) => i),
    );

    const keyframe = {
      // 既存のテストデータ
      boneName: "センター",
      originalBoneName: "センター",
      rawBoneName: new Uint8Array(15),
      frameNumber: 30,
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation,
    };

    const writer = new BinaryWriter();
    writeBoneKeyframe(keyframe, writer);

    expect(writer.getBytes().slice(47, 111)).toEqual(rawInterpolation);
  });
});

describe("writeBoneKeyframes()", () => {
  it("Writes multiple bone keyframes with their count", () => {
    const writer = new BinaryWriter();

    const keyframes: BoneKeyframe[] = [
      {
        boneName: "センター",
        originalBoneName: "センター",
        rawBoneName: new Uint8Array(15),
        frameNumber: 0,
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        interpolation: {
          x: { x1: 20, y1: 20, x2: 107, y2: 107 },
          y: { x1: 20, y1: 20, x2: 107, y2: 107 },
          z: { x1: 20, y1: 20, x2: 107, y2: 107 },
          rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        },
        rawInterpolation: new Uint8Array(64),
      },
      {
        boneName: "右腕",
        originalBoneName: "右腕",
        rawBoneName: new Uint8Array(15),
        frameNumber: 30,
        position: { x: 1, y: 2, z: 3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        interpolation: {
          x: { x1: 20, y1: 20, x2: 107, y2: 107 },
          y: { x1: 20, y1: 20, x2: 107, y2: 107 },
          z: { x1: 20, y1: 20, x2: 107, y2: 107 },
          rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        },
        rawInterpolation: new Uint8Array(64),
      },
    ];

    writeBoneKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4 + 111 * 2);

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getUint32(0, true)).toBe(2);
  });
});
