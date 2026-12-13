import { describe, expect, it } from "vitest";
import {
  writeBoneBezierCurve,
  writeBoneInterpolation,
  writeBoneKeyframe,
  writeBoneKeyframes,
  writeCameraInterpolation,
  writeCameraKeyframe,
  writeCameraKeyframes,
  writeIKState,
  writeLightKeyframe,
  writeLightKeyframes,
  writeModelDisplayKeyframe,
  writeModelDisplayKeyframes,
  writeMorphKeyframe,
  writeMorphKeyframes,
  writeSelfShadowKeyframe,
  writeSelfShadowKeyframes,
  writeVMD,
  writeVMDHeader,
} from "./vmd-writer.js";
import { BinaryWriter } from "../binary/binary-writer.js";
import type { VMD } from "../../domain/vmd.js";
import type {
  BoneInterpolation,
  BoneKeyframe,
} from "../../domain/keyframes/bone-keyframe.js";
import type { MorphKeyframe } from "../../domain/keyframes/morph-keyframe.js";
import type {
  CameraInterpolation,
  CameraKeyframe,
} from "../../domain/keyframes/camera-keyframe.js";
import type { LightKeyframe } from "../../domain/keyframes/light-keyframe.js";
import type {
  SelfShadowKeyframe,
  SelfShadowMode,
} from "../../domain/keyframes/selfshadow-keyframe.js";
import type {
  IKState,
  ModelDisplayKeyframe,
} from "../../domain/keyframes/modeldisplay-keyframe.js";
import { decodeShiftJIS, encodeShiftJIS } from "../encoding/shift-jis.js";
import { readFile } from "node:fs/promises";
import {
  readBoneBezierCurve,
  readBoneInterpolation,
  readCameraInterpolation,
  readVMD,
} from "./vmd-reader.js";
import { BezierCurve } from "../../domain/types/bezier-curve.js";

export function createBezierCurve(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): BezierCurve {
  return { x1, y1, x2, y2 };
}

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
  it("Writes a bone keyframe as 111 bytes", () => {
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

  // it("preserves raw interpolation bytes", () => {
  //   const writer = new BinaryWriter();

  //   const rawInterpolation = new Uint8Array(
  //     Array.from({ length: 64 }, (_, i) => i),
  //   );

  //   const keyframe: BoneKeyframe = {
  //     boneName: "センター",
  //     originalBoneName: "センター",
  //     rawBoneName: new Uint8Array(15),
  //     frameNumber: 30,
  //     position: { x: 0, y: 0, z: 0 },
  //     rotation: { x: 0, y: 0, z: 0, w: 1 },
  //     interpolation: {
  //       x: { x1: 20, y1: 20, x2: 107, y2: 107 },
  //       y: { x1: 20, y1: 20, x2: 107, y2: 107 },
  //       z: { x1: 20, y1: 20, x2: 107, y2: 107 },
  //       rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
  //     },
  //     rawInterpolation,
  //   };

  //   writeBoneKeyframe(keyframe, writer);

  //   const bytes = writer.getBytes();

  //   expect(bytes.slice(47, 111)).toEqual(rawInterpolation);
  // });

  it("Writes frame number, position, and rotation correctly", () => {
    const writer = new BinaryWriter();

    const keyframe: BoneKeyframe = {
      boneName: "センター",
      originalBoneName: "センター",
      rawBoneName: new Uint8Array(15),
      frameNumber: 30,
      position: { x: 1.5, y: -2.5, z: 3.5 },
      rotation: { x: 0.1, y: 0.2, z: 0.3, w: 1 },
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
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Frame number (offset 15)
    expect(view.getUint32(15, true)).toBe(30);

    // Position (offset 19)
    expect(view.getFloat32(19, true)).toBe(1.5);
    expect(view.getFloat32(23, true)).toBe(-2.5);
    expect(view.getFloat32(27, true)).toBe(3.5);

    // Rotation (offset 31)
    expect(view.getFloat32(31, true)).toBeCloseTo(0.1);
    expect(view.getFloat32(35, true)).toBeCloseTo(0.2);
    expect(view.getFloat32(39, true)).toBeCloseTo(0.3);
    expect(view.getFloat32(43, true)).toBe(1);
  });
  //   const writer = new BinaryWriter();

  //   const keyframe: BoneKeyframe = {
  //     boneName: "センター",
  //     originalBoneName: "センター",
  //     rawBoneName: new Uint8Array(15),
  //     frameNumber: 30,
  //     position: { x: 1.5, y: -2.5, z: 3.5 },
  //     rotation: { x: 0.1, y: 0.2, z: 0.3, w: 1 },
  //     interpolation: {
  //       x: createBezierCurve(10, 30, 20, 40),
  //       y: createBezierCurve(50, 70, 60, 80),
  //       z: createBezierCurve(90, 110, 100, 120),
  //       rotation: createBezierCurve(130, 150, 140, 160),
  //     },
  //     rawInterpolation: new Uint8Array(64),
  //   };

  //   writeBoneKeyframe(keyframe, writer);

  //   expect(writer.getBytes().slice(47, 63)).toEqual(
  //     new Uint8Array([
  //       10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160,
  //     ]),
  //   );
  // });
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

describe("writeBoneBezierCurve", () => {
  it("Writes a bone bezier curve", () => {
    const bytes = new Uint8Array(16);

    writeBoneBezierCurve({ x1: 10, y1: 30, x2: 20, y2: 40 }, bytes, 0);

    expect(bytes).toEqual(
      new Uint8Array([10, 0, 0, 0, 30, 0, 0, 0, 20, 0, 0, 0, 40, 0, 0, 0]),
    );
  });

  it("Rejects values outside the uint8 range", () => {
    const bytes = new Uint8Array(16);

    expect(() =>
      writeBoneBezierCurve({ x1: 256, y1: 30, x2: 20, y2: 40 }, bytes, 0),
    ).toThrow(RangeError);
  });
});

describe("writeBoneInterpolation()", () => {
  it("Writes all bone interpolation curves correctly", () => {
    const interpolation: BoneInterpolation = {
      x: { x1: 1, y1: 3, x2: 2, y2: 4 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const expected = new Uint8Array([
      // 0–15
      1, 5, 0, 0, 3, 7, 11, 15, 2, 6, 10, 14, 4, 8, 12, 16,

      // 16–31
      5, 9, 13, 3, 7, 11, 15, 2, 6, 10, 14, 4, 8, 12, 16, 0,

      // 32–47
      9, 13, 3, 7, 11, 15, 2, 6, 10, 14, 4, 8, 12, 16, 0, 0,

      // 48–63
      13, 3, 7, 11, 15, 2, 6, 10, 14, 4, 8, 12, 16, 0, 0, 0,
    ]);

    const writer = new BinaryWriter();

    writeBoneInterpolation(interpolation, writer);

    expect(writer.getBytes()).toEqual(expected);
  });

  it("Writes and reads bone interpolation correctly", () => {
    const interpolation: BoneInterpolation = {
      x: { x1: 10, y1: 30, x2: 20, y2: 40 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const writer = new BinaryWriter();

    writeBoneInterpolation(interpolation, writer);

    const actual = readBoneInterpolation(writer.getBytes());

    expect(actual).toEqual(interpolation);
  });

  it("Writes modified bone interpolation correctly", () => {
    const original: BoneInterpolation = {
      x: { x1: 10, y1: 30, x2: 20, y2: 40 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const rawWriter = new BinaryWriter();
    writeBoneInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const modified: BoneInterpolation = {
      ...original,
      x: { ...original.x, x1: 25 },
    };

    const writer = new BinaryWriter();
    writeBoneInterpolation(modified, writer, rawInterpolation);

    const actual = readBoneInterpolation(writer.getBytes());

    expect(actual).toEqual(modified);
  });

  it("Writes multiple modified bone interpolation curves correctly", () => {
    const original: BoneInterpolation = {
      x: { x1: 10, y1: 30, x2: 20, y2: 40 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const rawWriter = new BinaryWriter();
    writeBoneInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const modified: BoneInterpolation = {
      ...original,
      x: { ...original.x, x1: 25 },
      rotation: { ...original.rotation, y2: 35 },
    };

    const writer = new BinaryWriter();
    writeBoneInterpolation(modified, writer, rawInterpolation);

    const actual = readBoneInterpolation(writer.getBytes());

    expect(actual).toEqual(modified);
  });

  it("Throws RangeError for negative interpolation values", () => {
    const interpolation: BoneInterpolation = {
      x: { x1: -1, y1: 30, x2: 20, y2: 40 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const writer = new BinaryWriter();

    expect(() => writeBoneInterpolation(interpolation, writer)).toThrow(
      RangeError,
    );
  });

  it("Throws RangeError for interpolation values above the upper limit", () => {
    const interpolation: BoneInterpolation = {
      x: { x1: 256, y1: 30, x2: 20, y2: 40 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const writer = new BinaryWriter();

    expect(() => writeBoneInterpolation(interpolation, writer)).toThrow(
      RangeError,
    );
  });

  it("Throws RangeError for non-integer interpolation values", () => {
    const interpolation: BoneInterpolation = {
      x: { x1: 12.5, y1: 30, x2: 20, y2: 40 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const writer = new BinaryWriter();

    expect(() => writeBoneInterpolation(interpolation, writer)).toThrow(
      RangeError,
    );
  });

  it("Throws RangeError for modified interpolation values above the upper limit", () => {
    const original: BoneInterpolation = {
      x: { x1: 10, y1: 30, x2: 20, y2: 40 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const rawWriter = new BinaryWriter();
    writeBoneInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const modified: BoneInterpolation = {
      ...original,
      x: { ...original.x, x1: 256 },
    };

    const writer = new BinaryWriter();

    expect(() =>
      writeBoneInterpolation(modified, writer, rawInterpolation),
    ).toThrow(RangeError);
  });

  it("Throws RangeError for modified interpolation values below the lower limit", () => {
    const original: BoneInterpolation = {
      x: { x1: 10, y1: 30, x2: 20, y2: 40 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const rawWriter = new BinaryWriter();
    writeBoneInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const modified: BoneInterpolation = {
      ...original,
      x: { ...original.x, x1: -1 },
    };

    const writer = new BinaryWriter();

    expect(() =>
      writeBoneInterpolation(modified, writer, rawInterpolation),
    ).toThrow(RangeError);
  });

  it("Writes boundary interpolation values correctly", () => {
    const interpolation: BoneInterpolation = {
      x: { x1: 0, y1: 255, x2: 255, y2: 0 },
      y: { x1: 5, y1: 7, x2: 6, y2: 8 },
      z: { x1: 9, y1: 11, x2: 10, y2: 12 },
      rotation: { x1: 13, y1: 15, x2: 14, y2: 16 },
    };

    const writer = new BinaryWriter();

    writeBoneInterpolation(interpolation, writer);

    const actual = readBoneInterpolation(writer.getBytes());

    expect(actual).toEqual(interpolation);
  });
});

describe("writeMorphKeyframe()", () => {
  it("Writes a morph keyframe as 23 bytes", () => {
    const writer = new BinaryWriter();

    const keyframe: MorphKeyframe = {
      morphName: "base",
      originalMorphName: "base",
      rawMorphName: new Uint8Array(15),
      frameNumber: 30,
      weight: 0.1,
    };

    writeMorphKeyframe(keyframe, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(23);
  });

  it("Writes frame number and weight correctly", () => {
    const writer = new BinaryWriter();

    const keyframe: MorphKeyframe = {
      morphName: "base",
      originalMorphName: "base",
      rawMorphName: new Uint8Array(15),
      frameNumber: 30,
      weight: 0.1,
    };

    writeMorphKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint32(15, true)).toBe(30);
    expect(view.getFloat32(19, true)).toBeCloseTo(0.1);
  });

  it("Preserves the original morph name bytes", () => {
    const writer = new BinaryWriter();

    const rawMorphName = new Uint8Array([
      0x62,
      0x61,
      0x73,
      0x65,
      ...new Uint8Array(11),
    ]);

    const keyframe: MorphKeyframe = {
      morphName: "base",
      originalMorphName: "base",
      rawMorphName,
      frameNumber: 30,
      weight: 0.1,
    };

    writeMorphKeyframe(keyframe, writer);

    expect(writer.getBytes().slice(0, 15)).toEqual(rawMorphName);
  });

  it("Encodes a modified morph name using Shift_JIS", () => {
    const writer = new BinaryWriter();

    const keyframe: MorphKeyframe = {
      morphName: "初音ミク",
      originalMorphName: "base",
      rawMorphName: new Uint8Array(15),
      frameNumber: 30,
      weight: 0.1,
    };

    writeMorphKeyframe(keyframe, writer);

    expect(writer.getBytes().slice(0, 15)).toEqual(
      new Uint8Array([
        0x8f,
        0x89,
        0x89,
        0xb9,
        0x83,
        0x7e,
        0x83,
        0x4e,
        ...new Uint8Array(7),
      ]),
    );
  });

  it("Throws when the morph name exceeds 15 bytes", () => {
    const writer = new BinaryWriter();

    const keyframe: MorphKeyframe = {
      morphName: "初音ミク初音ミク",
      originalMorphName: "",
      rawMorphName: new Uint8Array(15),
      frameNumber: 30,
      weight: 0.1,
    };

    expect(() => writeMorphKeyframe(keyframe, writer)).toThrow(RangeError);
  });
});

describe("writeMorphKeyframes()", () => {
  it("Writes an empty keyframe array", () => {
    const writer = new BinaryWriter();

    const keyframes: MorphKeyframe[] = [];

    writeMorphKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4);
  });

  it("Writes a single morph keyframe", () => {
    const writer = new BinaryWriter();

    const keyframes: MorphKeyframe[] = [
      {
        originalMorphName: "base",
        morphName: "base",
        rawMorphName: new Uint8Array(15),
        frameNumber: 0,
        weight: 0.1,
      },
    ];

    writeMorphKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4 + 23 * keyframes.length);
  });

  it("Writes multiple morph keyframes in the original order", () => {
    const writer = new BinaryWriter();

    const keyframes: MorphKeyframe[] = [
      {
        originalMorphName: "base",
        morphName: "base",
        rawMorphName: new Uint8Array(15),
        frameNumber: 30,
        weight: 1.0,
      },
      {
        originalMorphName: "base",
        morphName: "base",
        rawMorphName: new Uint8Array(15),
        frameNumber: 0,
        weight: 0.1,
      },
    ];

    writeMorphKeyframes(keyframes, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Keyframe count
    expect(view.getUint32(0, true)).toBe(keyframes.length);

    // First keyframe
    expect(view.getUint32(19, true)).toBe(30);
    expect(view.getFloat32(23, true)).toBeCloseTo(1);

    // Second keyframe
    expect(view.getUint32(42, true)).toBe(0);
    expect(view.getFloat32(46, true)).toBeCloseTo(0.1);
  });
});

describe("writeCameraKeyframe()", () => {
  it("Writes a camera keyframe as 61 bytes", () => {
    const writer = new BinaryWriter();

    const keyframe: CameraKeyframe = {
      frameNumber: 0,
      distance: -45.0,
      position: { x: 0, y: 10, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
        viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(24),
      viewAngle: 30,
      perspective: true,
    };

    writeCameraKeyframe(keyframe, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(61);
  });

  it("Writes frame number, distance, position, and rotation correctly", () => {
    const writer = new BinaryWriter();

    const keyframe: CameraKeyframe = {
      frameNumber: 0,
      distance: -45.0,
      position: { x: 0, y: 10, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
        viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(24),
      viewAngle: 30,
      perspective: true,
    };

    writeCameraKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint32(0, true)).toBe(keyframe.frameNumber);
    expect(view.getFloat32(4, true)).toBe(keyframe.distance);

    expect(view.getFloat32(8, true)).toBe(keyframe.position.x);
    expect(view.getFloat32(12, true)).toBe(keyframe.position.y);
    expect(view.getFloat32(16, true)).toBe(keyframe.position.z);

    expect(view.getFloat32(20, true)).toBe(keyframe.rotation.x);
    expect(view.getFloat32(24, true)).toBe(keyframe.rotation.y);
    expect(view.getFloat32(28, true)).toBe(keyframe.rotation.z);
  });

  it("Preserves raw interpolation bytes", () => {
    const writer = new BinaryWriter();

    const keyframe: CameraKeyframe = {
      frameNumber: 0,
      distance: -45.0,
      position: { x: 0, y: 10, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
        viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(),
      viewAngle: 30,
      perspective: true,
    };

    const rawWriter = new BinaryWriter();
    writeCameraInterpolation(keyframe.interpolation, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    keyframe.interpolation = readCameraInterpolation(rawInterpolation);
    keyframe.rawInterpolation = rawInterpolation;

    writeCameraKeyframe(keyframe, writer);

    expect(writer.getBytes().slice(32, 56)).toEqual(rawInterpolation);
  });

  it("Writes view angle correctly", () => {
    const writer = new BinaryWriter();

    const keyframe: CameraKeyframe = {
      frameNumber: 0,
      distance: -45.0,
      position: { x: 0, y: 10, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
        viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(24),
      viewAngle: 30,
      perspective: true,
    };

    writeCameraKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint32(56, true)).toBe(keyframe.viewAngle);
  });

  it("Throws RangeError for invalid view angle", () => {
    const writer = new BinaryWriter();

    const keyframe: CameraKeyframe = {
      frameNumber: 0,
      distance: -45.0,
      position: { x: 0, y: 10, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
        viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(24),
      viewAngle: -1,
      perspective: true,
    };

    expect(() => writeCameraKeyframe(keyframe, writer)).toThrow(RangeError);
  });

  it("Writes perspective as 0 when enabled", () => {
    const writer = new BinaryWriter();

    const keyframe: CameraKeyframe = {
      frameNumber: 0,
      distance: -45.0,
      position: { x: 0, y: 10, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
        viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(24),
      viewAngle: 30,
      perspective: true,
    };

    writeCameraKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint8(60)).toBe(0);
  });

  it("Writes perspective as 1 when disabled", () => {
    const writer = new BinaryWriter();

    const keyframe: CameraKeyframe = {
      frameNumber: 0,
      distance: -45.0,
      position: { x: 0, y: 10, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      interpolation: {
        x: { x1: 20, y1: 20, x2: 107, y2: 107 },
        y: { x1: 20, y1: 20, x2: 107, y2: 107 },
        z: { x1: 20, y1: 20, x2: 107, y2: 107 },
        rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
        distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
        viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
      },
      rawInterpolation: new Uint8Array(24),
      viewAngle: 30,
      perspective: false,
    };

    writeCameraKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint8(60)).toBe(1);
  });
});

describe("writeCameraInterpolation()", () => {
  it("Writes camera interpolation correctly", () => {
    const interpolation: CameraInterpolation = {
      x: { x1: 10, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 22, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 41, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const writer = new BinaryWriter();

    writeCameraInterpolation(interpolation, writer);

    const actual = readCameraInterpolation(writer.getBytes());

    expect(actual).toEqual(interpolation);
  });

  it("Preserves original camera interpolation when unchanged", () => {
    const original: CameraInterpolation = {
      x: { x1: 10, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 22, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 41, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const rawWriter = new BinaryWriter();
    writeCameraInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const writer = new BinaryWriter();
    writeCameraInterpolation(original, writer, rawInterpolation);

    expect(writer.getBytes()).toEqual(rawInterpolation);
  });

  it("Writes modified camera interpolation correctly", () => {
    const original: CameraInterpolation = {
      x: { x1: 10, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 22, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 41, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const rawWriter = new BinaryWriter();
    writeCameraInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const modified: CameraInterpolation = {
      ...original,
      x: { ...original.x, x1: 25 },
    };

    const writer = new BinaryWriter();

    writeCameraInterpolation(modified, writer, rawInterpolation);

    const actual = readCameraInterpolation(writer.getBytes());

    expect(actual).toEqual(modified);
  });

  it("Writes multiple modified camera interpolation curves correctly", () => {
    const original: CameraInterpolation = {
      x: { x1: 10, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 22, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 41, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const rawWriter = new BinaryWriter();
    writeCameraInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const modified: CameraInterpolation = {
      ...original,
      x: { ...original.x, x1: 25 },
      rotation: { ...original.rotation, y2: 35 },
      viewAngle: { ...original.viewAngle, x2: 45 },
    };

    const writer = new BinaryWriter();

    writeCameraInterpolation(modified, writer, rawInterpolation);

    const actual = readCameraInterpolation(writer.getBytes());

    expect(actual).toEqual(modified);
  });

  it("Throws RangeError for interpolation values below the lower limit", () => {
    const interpolation: CameraInterpolation = {
      x: { x1: -1, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 22, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 41, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const writer = new BinaryWriter();

    expect(() => writeCameraInterpolation(interpolation, writer)).toThrow(
      RangeError,
    );
  });

  it("Throws RangeError for interpolation values above the upper limit", () => {
    const interpolation: CameraInterpolation = {
      x: { x1: 10, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 22, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 256, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const writer = new BinaryWriter();

    expect(() => writeCameraInterpolation(interpolation, writer)).toThrow(
      RangeError,
    );
  });

  it("Throws RangeError for non-integer interpolation values", () => {
    const interpolation: CameraInterpolation = {
      x: { x1: 10, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 12.5, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 41, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const writer = new BinaryWriter();

    expect(() => writeCameraInterpolation(interpolation, writer)).toThrow(
      RangeError,
    );
  });

  it("Throws RangeError for modified interpolation values above the upper limit", () => {
    const original: CameraInterpolation = {
      x: { x1: 10, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 22, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 41, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const rawWriter = new BinaryWriter();
    writeCameraInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const modified: CameraInterpolation = {
      ...original,
      distance: { ...original.distance, x1: 256 },
    };

    const writer = new BinaryWriter();

    expect(() =>
      writeCameraInterpolation(modified, writer, rawInterpolation),
    ).toThrow(RangeError);
  });

  it("Throws RangeError for modified interpolation values below the lower limit", () => {
    const original: CameraInterpolation = {
      x: { x1: 10, y1: 11, x2: 12, y2: 13 },
      y: { x1: 20, y1: 21, x2: 22, y2: 23 },
      z: { x1: 30, y1: 31, x2: 32, y2: 33 },
      rotation: { x1: 40, y1: 41, x2: 42, y2: 43 },
      distance: { x1: 50, y1: 51, x2: 52, y2: 53 },
      viewAngle: { x1: 60, y1: 61, x2: 62, y2: 63 },
    };

    const rawWriter = new BinaryWriter();
    writeCameraInterpolation(original, rawWriter);

    const rawInterpolation = rawWriter.getBytes();

    const modified: CameraInterpolation = {
      ...original,
      distance: { ...original.distance, x1: -1 },
    };

    const writer = new BinaryWriter();

    expect(() =>
      writeCameraInterpolation(modified, writer, rawInterpolation),
    ).toThrow(RangeError);
  });
});

describe("writeCameraKeyframes()", () => {
  it("Writes an empty keyframe array", () => {
    const writer = new BinaryWriter();

    writeCameraKeyframes([], writer);

    expect(writer.getBytes().length).toBe(4);
  });

  it("Writes a single camera keyframe", () => {
    const writer = new BinaryWriter();

    const keyframes: CameraKeyframe[] = [
      {
        frameNumber: 0,
        distance: -45.0,
        position: { x: 0, y: 10, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        interpolation: {
          x: { x1: 20, y1: 20, x2: 107, y2: 107 },
          y: { x1: 20, y1: 20, x2: 107, y2: 107 },
          z: { x1: 20, y1: 20, x2: 107, y2: 107 },
          rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
          distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
          viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
        },
        rawInterpolation: new Uint8Array(24),
        viewAngle: 30,
        perspective: true,
      },
    ];
    writeCameraKeyframes(keyframes, writer);

    expect(writer.getBytes().length).toBe(4 + 61 * keyframes.length);
  });

  it("Writes multiple camera keyframes in the original order", () => {
    const writer = new BinaryWriter();

    const keyframes: CameraKeyframe[] = [
      {
        frameNumber: 30,
        distance: -45.0,
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 90, z: 0 },
        interpolation: {
          x: { x1: 20, y1: 20, x2: 107, y2: 107 },
          y: { x1: 20, y1: 20, x2: 107, y2: 107 },
          z: { x1: 20, y1: 20, x2: 107, y2: 107 },
          rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
          distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
          viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
        },
        rawInterpolation: new Uint8Array(24),
        viewAngle: 30,
        perspective: true,
      },
      {
        frameNumber: 0,
        distance: -45.0,
        position: { x: 0, y: 10, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        interpolation: {
          x: { x1: 20, y1: 20, x2: 107, y2: 107 },
          y: { x1: 20, y1: 20, x2: 107, y2: 107 },
          z: { x1: 20, y1: 20, x2: 107, y2: 107 },
          rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
          distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
          viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
        },
        rawInterpolation: new Uint8Array(24),
        viewAngle: 30,
        perspective: true,
      },
    ];
    writeCameraKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4 + 61 * keyframes.length);

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getUint32(0, true)).toBe(keyframes.length);
    expect(view.getUint32(4, true)).toBe(30);
    expect(view.getUint32(65, true)).toBe(0);
  });
});

describe("writeLightKeyframe()", () => {
  it("Writes a light keyframe as 28 bytes", () => {
    const writer = new BinaryWriter();

    const keyframe: LightKeyframe = {
      frameNumber: 0,
      color: {
        x: 1,
        y: 0,
        z: 1,
      },
      direction: {
        x: 3,
        y: 2,
        z: 3,
      },
    };

    writeLightKeyframe(keyframe, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(28);
  });

  it("Writes frame number, color and direction correctly", () => {
    const writer = new BinaryWriter();

    const keyframe: LightKeyframe = {
      frameNumber: 0,
      color: {
        x: 1,
        y: 0,
        z: 1,
      },
      direction: {
        x: 3,
        y: 2,
        z: 3,
      },
    };

    writeLightKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint32(0, true)).toBe(keyframe.frameNumber);

    expect(view.getFloat32(4, true)).toBe(keyframe.color.x);
    expect(view.getFloat32(8, true)).toBe(keyframe.color.y);
    expect(view.getFloat32(12, true)).toBe(keyframe.color.z);

    expect(view.getFloat32(16, true)).toBe(keyframe.direction.x);
    expect(view.getFloat32(20, true)).toBe(keyframe.direction.y);
    expect(view.getFloat32(24, true)).toBe(keyframe.direction.z);
  });

  it("Throws RangeError for invalid frame number", () => {
    const writer = new BinaryWriter();

    const keyframe: LightKeyframe = {
      frameNumber: -1,
      color: { x: 1, y: 0, z: 1 },
      direction: { x: 3, y: 2, z: 3 },
    };

    expect(() => writeLightKeyframe(keyframe, writer)).toThrow(RangeError);
  });
});

describe("writeLightKeyframes()", () => {
  it("Writes an empty keyframe array", () => {
    const writer = new BinaryWriter();

    const keyframes: LightKeyframe[] = [];

    writeLightKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4);
  });

  it("Writes a single light keyframe", () => {
    const writer = new BinaryWriter();

    const keyframes: LightKeyframe[] = [
      {
        frameNumber: 0,
        color: {
          x: 1,
          y: 0,
          z: 1,
        },
        direction: {
          x: 3,
          y: 2,
          z: 3,
        },
      },
    ];

    writeLightKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4 + 28 * keyframes.length);
  });

  it("Writes multiple light keyframes in the original order", () => {
    const writer = new BinaryWriter();

    const keyframes: LightKeyframe[] = [
      {
        frameNumber: 30,
        color: {
          x: 1,
          y: 0,
          z: 1,
        },
        direction: {
          x: 3,
          y: 2,
          z: 3,
        },
      },
      {
        frameNumber: 0,
        color: {
          x: 0,
          y: 1,
          z: 1,
        },
        direction: {
          x: 0,
          y: 1,
          z: 2,
        },
      },
    ];

    writeLightKeyframes(keyframes, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Keyframe count
    expect(view.getUint32(0, true)).toBe(keyframes.length);

    // First keyframe
    expect(view.getUint32(4, true)).toBe(30);

    // Second keyframe
    expect(view.getUint32(32, true)).toBe(0);
  });
});

describe("writeSelfShadowKeyframe()", () => {
  it("Writes a self shadow keyframe as 9 bytes", () => {
    const writer = new BinaryWriter();

    const keyframe: SelfShadowKeyframe = {
      frameNumber: 0,
      mode: 0,
      distance: 1,
    };

    writeSelfShadowKeyframe(keyframe, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(9);
  });

  it("Writes frame number, mode and distance correctly", () => {
    const writer = new BinaryWriter();

    const keyframe: SelfShadowKeyframe = {
      frameNumber: 0,
      mode: 0,
      distance: 1,
    };

    writeSelfShadowKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint32(0, true)).toBe(keyframe.frameNumber);

    expect(view.getUint8(4)).toBe(keyframe.mode);

    expect(view.getFloat32(5, true)).toBe(keyframe.distance);
  });

  it("Throws RangeError for invalid mode", () => {
    const writer = new BinaryWriter();

    const keyframe: SelfShadowKeyframe = {
      frameNumber: 0,
      mode: 256 as SelfShadowMode,
      distance: 1,
    };

    expect(() => writeSelfShadowKeyframe(keyframe, writer)).toThrow(RangeError);
  });
});

describe("writeSelfShadowKeyframes()", () => {
  it("Writes an empty keyframe array", () => {
    const writer = new BinaryWriter();

    const keyframes: SelfShadowKeyframe[] = [];

    writeSelfShadowKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4);
  });

  it("Writes a single self shadow keyframe", () => {
    const writer = new BinaryWriter();

    const keyframes: SelfShadowKeyframe[] = [
      {
        frameNumber: 0,
        mode: 0,
        distance: 1,
      },
    ];

    writeSelfShadowKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4 + 9 * keyframes.length);
  });

  it("Writes multiple self shadow keyframes in the original order", () => {
    const writer = new BinaryWriter();

    const keyframes: SelfShadowKeyframe[] = [
      {
        frameNumber: 30,
        mode: 1,
        distance: 1,
      },
      {
        frameNumber: 0,
        mode: 0,
        distance: 1,
      },
    ];

    writeSelfShadowKeyframes(keyframes, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Keyframe count
    expect(view.getUint32(0, true)).toBe(keyframes.length);

    // First keyframe
    expect(view.getUint32(4, true)).toBe(30);

    // Second keyframe
    expect(view.getUint32(13, true)).toBe(0);
  });
});

describe("writeModelDisplayKeyframe()", () => {
  it("Writes a model display keyframe without IK states", () => {
    const writer = new BinaryWriter();

    const keyframe: ModelDisplayKeyframe = {
      frameNumber: 0,
      visible: true,
      ikStates: [],
    };

    writeModelDisplayKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(bytes.length).toBe(9);
    expect(view.getUint32(0, true)).toBe(0);
    expect(view.getUint8(4)).toBe(1);
    expect(view.getUint32(5, true)).toBe(0);
  });

  it("Writes a model display keyframe with 7 IK states", () => {
    const writer = new BinaryWriter();

    const keyframe: ModelDisplayKeyframe = {
      frameNumber: 0,
      visible: true,
      ikStates: [
        {
          enabled: true,
          rawName: new Uint8Array(),
          name: "ﾈｸﾀｲＩＫ",
          originalName: "",
        },
        {
          enabled: false,
          rawName: new Uint8Array(),
          name: "左髪ＩＫ",
          originalName: "",
        },
        {
          enabled: true,
          rawName: new Uint8Array(),
          name: "右髪ＩＫ",
          originalName: "",
        },
        {
          enabled: false,
          rawName: new Uint8Array(),
          name: "左足ＩＫ",
          originalName: "",
        },
        {
          enabled: true,
          rawName: new Uint8Array(),
          name: "右足ＩＫ",
          originalName: "",
        },
        {
          enabled: false,
          rawName: new Uint8Array(),
          name: "左つま先ＩＫ",
          originalName: "",
        },
        {
          enabled: true,
          rawName: new Uint8Array(),
          name: "右つま先ＩＫ",
          originalName: "",
        },
      ],
    };

    writeModelDisplayKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // First IK state
    expect(view.getUint8(29)).toBe(1);

    // Second IK state
    expect(view.getUint8(50)).toBe(0);

    expect(bytes.length).toBe(9 + 21 * keyframe.ikStates.length);
    expect(view.getUint32(5, true)).toBe(keyframe.ikStates.length);
  });

  it("Writes visibility as 0 when hidden", () => {
    const writer = new BinaryWriter();

    const keyframe: ModelDisplayKeyframe = {
      frameNumber: 0,
      visible: false,
      ikStates: [],
    };

    writeModelDisplayKeyframe(keyframe, writer);

    const bytes = writer.getBytes();

    expect(bytes[4]).toBe(0);
  });
});

describe("writeIKState()", () => {
  it("Writes an IK state as 21 bytes", () => {
    const writer = new BinaryWriter();

    const ikState: IKState = {
      name: "左足ＩＫ",
      rawName: new Uint8Array(),
      originalName: "",
      enabled: true,
    };

    writeIKState(ikState, writer);

    expect(writer.getBytes().length).toBe(21);
  });

  it("Writes enabled state as 1", () => {
    const writer = new BinaryWriter();

    const ikState: IKState = {
      name: "左足ＩＫ",
      rawName: new Uint8Array(),
      originalName: "",
      enabled: true,
    };

    writeIKState(ikState, writer);

    expect(writer.getBytes()[20]).toBe(1);
  });

  it("Writes disabled state as 0", () => {
    const writer = new BinaryWriter();

    const ikState: IKState = {
      name: "左足ＩＫ",
      rawName: new Uint8Array(),
      originalName: "",
      enabled: false,
    };

    writeIKState(ikState, writer);

    expect(writer.getBytes()[20]).toBe(0);
  });

  it("Preserves original IK name bytes", () => {
    const writer = new BinaryWriter();

    const rawName = new Uint8Array(20);
    rawName.set([0x8d, 0xb6, 0x91, 0xab]);

    const ikState: IKState = {
      name: "左足ＩＫ",
      rawName,
      originalName: "左足ＩＫ",
      enabled: true,
    };

    writeIKState(ikState, writer);

    expect(writer.getBytes().slice(0, 20)).toEqual(rawName);
  });

  it("Encodes modified IK name as Shift_JIS", () => {
    const writer = new BinaryWriter();

    const ikState: IKState = {
      name: "初音ミク",
      rawName: new Uint8Array(20),
      originalName: "別の名前",
      enabled: true,
    };

    writeIKState(ikState, writer);

    const expected = encodeShiftJIS("初音ミク");
    const bytes = writer.getBytes();

    expect(bytes.slice(0, expected.length)).toEqual(expected);
  });

  it("Throws RangeError when IK name exceeds 20 bytes", () => {
    const writer = new BinaryWriter();

    const ikState: IKState = {
      name: "あ".repeat(11),
      rawName: new Uint8Array(20),
      originalName: "",
      enabled: true,
    };

    expect(() => writeIKState(ikState, writer)).toThrow(RangeError);
  });

  it("Writes modified IK name into 20 bytes", () => {
    const writer = new BinaryWriter();

    const ikState: IKState = {
      name: "初音ミク",
      rawName: new Uint8Array(20),
      originalName: "別の名前",
      enabled: true,
    };

    writeIKState(ikState, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(21);
    const expected = new Uint8Array(20);
    expected.set(encodeShiftJIS("初音ミク"));

    expect(bytes.slice(0, 20)).toEqual(expected);
  });
});

describe("writeModelDisplayKeyframe()", () => {
  it("Writes enabled state as 1", () => {
    const writer = new BinaryWriter();

    const keyframe: ModelDisplayKeyframe = {
      frameNumber: 0,
      visible: true,
      ikStates: [],
    };

    writeModelDisplayKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint8(4)).toBe(1);
  });

  it("Writes disabled state as 0", () => {
    const writer = new BinaryWriter();

    const keyframe: ModelDisplayKeyframe = {
      frameNumber: 0,
      visible: false,
      ikStates: [],
    };

    writeModelDisplayKeyframe(keyframe, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint8(4)).toBe(0);
  });
});

describe("writeModelDisplayKeyframes()", () => {
  it("Writes an empty keyframe array", () => {
    const writer = new BinaryWriter();

    const keyframes: ModelDisplayKeyframe[] = [];

    writeModelDisplayKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4);
  });

  it("Writes a single model display keyframe", () => {
    const writer = new BinaryWriter();

    const keyframes: ModelDisplayKeyframe[] = [
      {
        frameNumber: 0,
        visible: true,
        ikStates: [],
      },
    ];

    writeModelDisplayKeyframes(keyframes, writer);

    const bytes = writer.getBytes();

    expect(bytes.length).toBe(4 + 9 * keyframes.length);
  });

  it("Writes multiple model display keyframes", () => {
    const writer = new BinaryWriter();

    const keyframes: ModelDisplayKeyframe[] = [
      {
        frameNumber: 30,
        visible: true,
        ikStates: [
          {
            enabled: false,
            rawName: new Uint8Array(),
            name: "左足ＩＫ",
            originalName: "",
          },
          {
            enabled: true,
            rawName: new Uint8Array(),
            name: "右足ＩＫ",
            originalName: "",
          },
        ],
      },
      {
        frameNumber: 0,
        visible: true,
        ikStates: [],
      },
    ];

    writeModelDisplayKeyframes(keyframes, writer);

    const bytes = writer.getBytes();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(view.getUint32(0, true)).toBe(2);

    // First keyframe
    expect(view.getUint32(4, true)).toBe(30);
    expect(view.getUint32(9, true)).toBe(2);
    expect(view.getUint8(33)).toBe(0);

    // Second keyframe
    expect(view.getUint32(55, true)).toBe(0);
    expect(view.getUint32(60, true)).toBe(0);
    expect(view.getUint8(54)).toBe(1);
  });
});

describe("writeVMD()", () => {
  it("Writes an empty VMD", () => {
    const vmd: VMD = {
      header: {
        version: 2,
        modelName: "初音ミク",
        rawModelName: new Uint8Array(),
        originalModelName: "",
      },
      boneKeyframes: [],
      morphKeyframes: [],
      cameraKeyframes: [],
      lightKeyframes: [],
      selfShadowKeyframes: [],
      modelDisplayKeyframes: [],
      remainingData: new Uint8Array(),
      warnings: [],
    };

    const bytes = writeVMD(vmd);

    expect(bytes.length).toBe(50 + 6 * 4);
  });

  it("Writes the VMD header at the beginning", () => {
    const vmd: VMD = {
      header: {
        version: 2,
        modelName: "初音ミク",
        rawModelName: new Uint8Array(),
        originalModelName: "",
      },
      boneKeyframes: [],
      morphKeyframes: [],
      cameraKeyframes: [],
      lightKeyframes: [],
      selfShadowKeyframes: [],
      modelDisplayKeyframes: [],
      remainingData: new Uint8Array(),
      warnings: [],
    };

    const bytes = writeVMD(vmd);

    const signature = decodeShiftJIS(bytes.subarray(0, 30));

    expect(signature).toBe("Vocaloid Motion Data 0002");
  });

  it("Preserves the original model VMD data", async () => {
    const originalBytes = new Uint8Array(
      await readFile("tests/fixtures/test.vmd"),
    );

    const vmd = readVMD(originalBytes);
    const writtenBytes = writeVMD(vmd);

    expect(writtenBytes).toEqual(originalBytes);
    expect(vmd.modelDisplayKeyframes.length).toBeGreaterThan(0);
    expect(
      vmd.modelDisplayKeyframes.some(
        (keyframe) => keyframe.ikStates.length > 0,
      ),
    ).toBe(true);
  });

  it("Preserves the original camera VMD data", async () => {
    const originalBytes = new Uint8Array(
      await readFile("tests/fixtures/test-camera.vmd"),
    );

    const vmd = readVMD(originalBytes);
    const writtenBytes = writeVMD(vmd);

    expect(writtenBytes).toEqual(originalBytes);
  });

  it("Preserves the original light VMD data", async () => {
    const originalBytes = new Uint8Array(
      await readFile("tests/fixtures/test-light.vmd"),
    );

    const vmd = readVMD(originalBytes);
    const writtenBytes = writeVMD(vmd);

    expect(writtenBytes).toEqual(originalBytes);
  });

  it("Preserves the original self shadow VMD data", async () => {
    const originalBytes = new Uint8Array(
      await readFile("tests/fixtures/test-selfshadow.vmd"),
    );

    const vmd = readVMD(originalBytes);
    const writtenBytes = writeVMD(vmd);

    expect(writtenBytes).toEqual(originalBytes);
  });

  it("Writes modified bone interpolation correctly", async () => {
    const originalBytes = new Uint8Array(
      await readFile("tests/fixtures/test.vmd"),
    );

    const vmd = readVMD(originalBytes);

    const target = vmd.boneKeyframes[0];

    target.interpolation.x.x1 = 25;

    const bytes = writeVMD(vmd);
    const actual = readVMD(bytes);

    expect(actual.boneKeyframes[0].interpolation).toEqual(target.interpolation);
  });

  it("Writes modified camera interpolation correctly", async () => {
    const originalBytes = new Uint8Array(
      await readFile("tests/fixtures/test-camera.vmd"),
    );

    const vmd = readVMD(originalBytes);
    const target = vmd.cameraKeyframes[0];

    target.interpolation.x.x1 = 25;

    const bytes = writeVMD(vmd);
    const actual = readVMD(bytes);

    expect(actual.cameraKeyframes[0].interpolation).toEqual(
      target.interpolation,
    );
  });

  it("Writes remaining data at the end", () => {
    const remainingData = new Uint8Array([0x12, 0x34, 0x56]);

    const vmd: VMD = {
      header: {
        version: 2,
        modelName: "初音ミク",
        rawModelName: new Uint8Array(),
        originalModelName: "",
      },
      boneKeyframes: [],
      morphKeyframes: [],
      cameraKeyframes: [],
      lightKeyframes: [],
      selfShadowKeyframes: [],
      modelDisplayKeyframes: [],
      remainingData,
      warnings: [],
    };

    const bytes = writeVMD(vmd);

    expect(bytes.slice(-remainingData.length)).toEqual(remainingData);
  });
});
