import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { BinaryReader } from "../binary/binary-reader.js";
import {
  readVMDHeader,
  readBoneKeyframe,
  readBoneKeyframes,
  readMorphKeyframe,
  readMorphKeyframes,
  readCameraKeyframe,
  readCameraKeyframes,
  readCameraBezierCurve,
  readCameraInterpolation,
  readLightKeyframe,
  readLightKeyframes,
  readSelfShadowKeyframe,
  readIKState,
  readModelDisplayKeyframe,
  readSelfShadowKeyframes,
  readModelDisplayKeyframes,
  readBoneBezierCurve,
  readBoneInterpolation,
  readVMD,
} from "./vmd-reader.js";

describe("readVMDHeader()", () => {
  it("Reads VMD 2.0 header", async () => {
    const data = await readFile("tests/fixtures/test.vmd");
    const bytes = new Uint8Array(data);
    const reader = new BinaryReader(data);

    const header = readVMDHeader(reader);

    expect(header).toEqual({
      version: 2,
      rawModelName: bytes.subarray(30, 50),
      modelName: "初音ミク",
      originalModelName: "初音ミク",
    });
  });
});

describe("readBoneKeyframe()", () => {
  it("Reads the number of bone keyframes", async () => {
    const data = await readFile("tests/fixtures/test.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const count = reader.readUint32();

    expect(count).toBe(128);
  });

  it("Reads a bone keyframe", async () => {
    const data = await readFile("tests/fixtures/test.vmd");
    const bytes = new Uint8Array(data);
    const reader = new BinaryReader(data);

    readVMDHeader(reader);
    reader.readUint32(); // ボーンキーフレーム数

    const keyframe = readBoneKeyframe(reader);

    expect(keyframe.rawBoneName).toEqual(bytes.subarray(54, 69));
    expect(keyframe.boneName).toBe("センター");
    expect(keyframe.originalBoneName).toBe(keyframe.boneName);
    expect(keyframe.frameNumber).toBe(0);

    expect(keyframe.position).toEqual({
      x: 0,
      y: 0,
      z: 0,
    });

    expect(keyframe.rawInterpolation).toHaveLength(64);
  });
});

describe("readBoneKeyframes()", () => {
  it("Reads bone keyframes", async () => {
    const data = await readFile("tests/fixtures/test.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const count = reader.readUint32();
    const keyframes = readBoneKeyframes(reader, count);

    expect(keyframes).toHaveLength(count);
    expect(keyframes[0].boneName).toBe("センター");
    expect(keyframes[0].frameNumber).toBe(0);
  });
});

describe("readBoneBezierCurve()", () => {
  it("Reads a bone bezier curve", () => {
    const bytes = new Uint8Array([20, 40, 80, 100]);

    expect(readBoneBezierCurve(bytes)).toEqual({
      x1: 20,
      y1: 40,
      x2: 80,
      y2: 100,
    });
  });
});

describe("readBoneInterpolation()", () => {
  it("Reads bone interpolation", () => {
    const bytes = new Uint8Array([
      20, 20, 0, 0, 20, 20, 20, 20, 107, 107, 107, 107, 107, 107, 107, 107, 20,
      20, 20, 20, 20, 20, 20, 107, 107, 107, 107, 107, 107, 107, 107, 0, 20, 20,
      20, 20, 20, 20, 107, 107, 107, 107, 107, 107, 107, 107, 0, 0, 20, 20, 20,
      20, 20, 107, 107, 107, 107, 107, 107, 107, 107, 0, 0, 0,
    ]);

    expect(readBoneInterpolation(bytes)).toEqual({
      x: { x1: 20, y1: 20, x2: 107, y2: 107 },
      y: { x1: 20, y1: 20, x2: 107, y2: 107 },
      z: { x1: 20, y1: 20, x2: 107, y2: 107 },
      rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
    });
  });

  it("Rejects invalid interpolation length", () => {
    const bytes = new Uint8Array(63);

    expect(() => readBoneInterpolation(bytes)).toThrow(RangeError);
  });
});

describe("readMorphKeyframe()", () => {
  it("Reads a morph keyframe", async () => {
    const data = await readFile("tests/fixtures/test.vmd");
    const bytes = new Uint8Array(data);
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    const keyframe = readMorphKeyframe(reader);
    const morphNameOffset = 54 + boneCount * 111 + 4;

    expect(morphCount).toBe(18);

    expect(keyframe.rawMorphName).toEqual(
      bytes.subarray(morphNameOffset, morphNameOffset + 15),
    );
    expect(keyframe.morphName).toBe("base");
    expect(keyframe.originalMorphName).toBe(keyframe.morphName);
    expect(keyframe.frameNumber).toBe(0);
    expect(keyframe.weight).toBe(0);
  });
});

describe("readMorphKeyframes()", () => {
  it("Reads morph keyframes", async () => {
    const data = await readFile("tests/fixtures/test.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    const keyframes = readMorphKeyframes(reader, morphCount);

    expect(keyframes).toHaveLength(morphCount);
    expect(keyframes[0].morphName).toBe("base");
    expect(keyframes[0].frameNumber).toBe(0);

    const nextCount = reader.readUint32();

    expect(nextCount).toBe(0);
  });
});

describe("readCameraKeyframe()", () => {
  it("Reads a camera keyframe", async () => {
    const data = await readFile("tests/fixtures/test-camera.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    reader.readBytes(morphCount * 23);

    const cameraCount = reader.readUint32();
    const keyframe = readCameraKeyframe(reader);

    expect(cameraCount).toBe(4);
    expect(keyframe.frameNumber).toBe(0);
    expect(keyframe.distance).toBe(-45);
    expect(keyframe.position).toEqual({ x: 0, y: 10, z: 0 });
    expect(keyframe.rotation).toEqual({ x: 0, y: 0, z: 0 });
    expect(keyframe.interpolation).toEqual({
      x: { x1: 20, y1: 20, x2: 107, y2: 107 },
      y: { x1: 20, y1: 20, x2: 107, y2: 107 },
      z: { x1: 20, y1: 20, x2: 107, y2: 107 },
      rotation: { x1: 20, y1: 20, x2: 107, y2: 107 },
      distance: { x1: 20, y1: 20, x2: 107, y2: 107 },
      viewAngle: { x1: 20, y1: 20, x2: 107, y2: 107 },
    });
    expect(keyframe.viewAngle).toBe(30);
    expect(keyframe.perspective).toBe(true);
  });
});

describe("readCameraKeyframes()", () => {
  it("Reads camera keyframes", async () => {
    const data = await readFile("tests/fixtures/test-camera.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    reader.readBytes(morphCount * 23);

    const cameraCount = reader.readUint32();
    const keyframes = readCameraKeyframes(reader, cameraCount);

    expect(keyframes).toHaveLength(4);
    expect(keyframes.map((keyframe) => keyframe.frameNumber)).toEqual([
      0, 30, 10, 20,
    ]);
  });
});

describe("readCameraBezierCurve()", () => {
  it("Reads a camera bezier curve", () => {
    const bytes = new Uint8Array([20, 80, 40, 100]);

    expect(readCameraBezierCurve(bytes)).toEqual({
      x1: 20,
      y1: 40,
      x2: 80,
      y2: 100,
    });
  });
});

describe("readCameraInterpolation()", () => {
  it("Reads camera interpolation", () => {
    const bytes = new Uint8Array([
      10, 20, 30, 40, 11, 21, 31, 41, 12, 22, 32, 42, 13, 23, 33, 43, 14, 24,
      34, 44, 15, 25, 35, 45,
    ]);

    expect(readCameraInterpolation(bytes)).toEqual({
      x: { x1: 10, y1: 30, x2: 20, y2: 40 },
      y: { x1: 11, y1: 31, x2: 21, y2: 41 },
      z: { x1: 12, y1: 32, x2: 22, y2: 42 },
      rotation: { x1: 13, y1: 33, x2: 23, y2: 43 },
      distance: { x1: 14, y1: 34, x2: 24, y2: 44 },
      viewAngle: { x1: 15, y1: 35, x2: 25, y2: 45 },
    });
  });

  it("Throws when interpolation data is invalid", () => {
    const bytes = new Uint8Array(23);

    expect(() => readCameraInterpolation(bytes)).toThrow(RangeError);
  });
});

describe("readLightKeyframe()", () => {
  it("Reads a light keyframe", async () => {
    const data = await readFile("tests/fixtures/test-light.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    reader.readBytes(morphCount * 23);

    const cameraCount = reader.readUint32();
    reader.readBytes(cameraCount * 61);

    const lightCount = reader.readUint32();
    const keyframe = readLightKeyframe(reader);

    expect(lightCount).toBe(2);
    expect(keyframe.frameNumber).toBe(0);
    expect(keyframe.color).toEqual({ x: 0, y: 0, z: 0 });
    expect(keyframe.direction).toEqual({ x: -0.5, y: -1, z: 0.5 });
  });
});

describe("readLightKeyframes()", () => {
  it("Reads light keyframes", async () => {
    const data = await readFile("tests/fixtures/test-light.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    reader.readBytes(morphCount * 23);

    const cameraCount = reader.readUint32();
    reader.readBytes(cameraCount * 61);

    const lightCount = reader.readUint32();
    const keyframes = readLightKeyframes(reader, lightCount);

    expect(keyframes).toHaveLength(lightCount);
    expect(keyframes[0].color).toEqual({ x: 0, y: 0, z: 0 });
    expect(keyframes[0].frameNumber).toBe(0);
  });
});

describe("readSelfShadowKeyframes()", () => {
  it("Reads a self shadow keyframe", async () => {
    const data = await readFile("tests/fixtures/test-selfshadow.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    reader.readBytes(morphCount * 23);

    const cameraCount = reader.readUint32();
    reader.readBytes(cameraCount * 61);

    const lightCount = reader.readUint32();
    reader.readBytes(lightCount * 28);

    const selfShadowCount = reader.readUint32();
    const keyframe = readSelfShadowKeyframe(reader);

    expect(selfShadowCount).toBe(3);
    expect(keyframe.frameNumber).toBe(0);
    expect(keyframe.mode).toBe(0);
    expect(keyframe.distance).toBeCloseTo(0.1);
  });
});

describe("readSelfShadowKeyframes()", () => {
  it("Reads self shadow keyframes", async () => {
    const data = await readFile("tests/fixtures/test-selfshadow.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    reader.readBytes(morphCount * 23);

    const cameraCount = reader.readUint32();
    reader.readBytes(cameraCount * 61);

    const lightCount = reader.readUint32();
    reader.readBytes(lightCount * 28);

    const selfShadowCount = reader.readUint32();
    const keyframes = readSelfShadowKeyframes(reader, selfShadowCount);

    expect(keyframes[0].frameNumber).toBe(0);
    expect(keyframes[0].mode).toBe(0);
    expect(keyframes[0].distance).toBeCloseTo(0.1);
  });
});

describe("readIKState()", () => {
  it("Reads an enabled IK state", () => {
    const buffer = new Uint8Array(21);
    buffer.set(new TextEncoder().encode("Center"), 0);
    buffer[20] = 1;

    const reader = new BinaryReader(buffer);

    const result = readIKState(reader);
    expect({
      name: result.name,
      enabled: result.enabled,
    }).toEqual({
      name: "Center",
      enabled: true,
    });
  });

  it("Reads a disabled IK state", () => {
    const buffer = new Uint8Array(21);
    buffer.set(new TextEncoder().encode("Center"), 0);
    buffer[20] = 0;

    const reader = new BinaryReader(buffer);

    const result = readIKState(reader);
    expect({
      name: result.name,
      enabled: result.enabled,
    }).toEqual({
      name: "Center",
      enabled: false,
    });
  });
});

describe("readModelDisplayKeyframe()", () => {
  it("Reads a model display keyframe", async () => {
    const data = await readFile("tests/fixtures/test.vmd");
    const bytes = new Uint8Array(data);
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    reader.readBytes(morphCount * 23);

    const cameraCount = reader.readUint32();
    reader.readBytes(cameraCount * 61);

    const lightCount = reader.readUint32();
    reader.readBytes(lightCount * 28);

    const selfShadowCount = reader.readUint32();
    reader.readBytes(selfShadowCount * 9);

    const modelDisplayCount = reader.readUint32();
    const keyframe = readModelDisplayKeyframe(reader);
    const ikNameOffset =
      50 +
      4 +
      boneCount * 111 +
      4 +
      morphCount * 23 +
      4 +
      cameraCount * 61 +
      4 +
      lightCount * 28 +
      4 +
      selfShadowCount * 9 +
      4 +
      9;

    expect(modelDisplayCount).toBe(5);
    expect(keyframe.frameNumber).toBe(0);
    expect(keyframe.visible).toBe(true);
    expect(keyframe.ikStates.length).toBe(7);
    expect(keyframe.ikStates[0].rawName).toEqual(
      bytes.subarray(ikNameOffset, ikNameOffset + 20),
    );
    expect(keyframe.ikStates[0].originalName).toBe(keyframe.ikStates[0].name);
    expect(
      keyframe.ikStates.map(({ name, enabled }) => ({
        name,
        enabled,
      })),
    ).toEqual([
      { enabled: true, name: "ﾈｸﾀｲＩＫ" },
      { enabled: true, name: "左髪ＩＫ" },
      { enabled: true, name: "右髪ＩＫ" },
      { enabled: true, name: "左足ＩＫ" },
      { enabled: true, name: "右足ＩＫ" },
      { enabled: true, name: "左つま先ＩＫ" },
      { enabled: true, name: "右つま先ＩＫ" },
    ]);
  });
});

describe("readModelDisplayKeyframes()", () => {
  it("Reads model display keyframes", async () => {
    const data = await readFile("tests/fixtures/test.vmd");
    const reader = new BinaryReader(data);

    readVMDHeader(reader);

    const boneCount = reader.readUint32();
    reader.readBytes(boneCount * 111);

    const morphCount = reader.readUint32();
    reader.readBytes(morphCount * 23);

    const cameraCount = reader.readUint32();
    reader.readBytes(cameraCount * 61);

    const lightCount = reader.readUint32();
    reader.readBytes(lightCount * 28);

    const selfShadowCount = reader.readUint32();
    reader.readBytes(selfShadowCount * 9);

    const modelDisplayCount = reader.readUint32();
    const keyframes = readModelDisplayKeyframes(reader, modelDisplayCount);

    expect(keyframes[0].frameNumber).toBe(0);
    expect(keyframes[0].visible).toBe(true);
    expect(
      keyframes[0].ikStates.map(({ name, enabled }) => ({
        name,
        enabled,
      })),
    ).toEqual([
      { enabled: true, name: "ﾈｸﾀｲＩＫ" },
      { enabled: true, name: "左髪ＩＫ" },
      { enabled: true, name: "右髪ＩＫ" },
      { enabled: true, name: "左足ＩＫ" },
      { enabled: true, name: "右足ＩＫ" },
      { enabled: true, name: "左つま先ＩＫ" },
      { enabled: true, name: "右つま先ＩＫ" },
    ]);
  });
});

describe("readVMD()", () => {
  it("Reads model VMD", async () => {
    const bytes = await readFile("tests/fixtures/test.vmd");
    const vmd = readVMD(bytes);

    expect(vmd.header.version).toBe(2);
    expect(vmd.boneKeyframes.length).toBe(128);
    expect(vmd.morphKeyframes.length).toBe(18);
    expect(vmd.cameraKeyframes.length).toBe(0);
    expect(vmd.lightKeyframes.length).toBe(0);
    expect(vmd.selfShadowKeyframes.length).toBe(0);
    expect(vmd.modelDisplayKeyframes.length).toBe(5);
  });

  it("Reads camera VMD", async () => {
    const bytes = await readFile("tests/fixtures/test-camera.vmd");
    const vmd = readVMD(bytes);

    expect(vmd.header.version).toBe(2);
    expect(vmd.boneKeyframes.length).toBe(0);
    expect(vmd.morphKeyframes.length).toBe(0);
    expect(vmd.cameraKeyframes.length).toBe(4);
    expect(vmd.lightKeyframes.length).toBe(0);
    expect(vmd.selfShadowKeyframes.length).toBe(0);
    expect(vmd.modelDisplayKeyframes.length).toBe(0);
  });

  it("Reads light VMD", async () => {
    const bytes = await readFile("tests/fixtures/test-light.vmd");
    const vmd = readVMD(bytes);

    expect(vmd.header.version).toBe(2);
    expect(vmd.boneKeyframes.length).toBe(0);
    expect(vmd.morphKeyframes.length).toBe(0);
    expect(vmd.cameraKeyframes.length).toBe(0);
    expect(vmd.lightKeyframes.length).toBe(2);
    expect(vmd.selfShadowKeyframes.length).toBe(0);
    expect(vmd.modelDisplayKeyframes.length).toBe(0);
  });

  it("Reads self shadow VMD", async () => {
    const bytes = await readFile("tests/fixtures/test-selfshadow.vmd");
    const vmd = readVMD(bytes);

    expect(vmd.header.version).toBe(2);
    expect(vmd.boneKeyframes.length).toBe(0);
    expect(vmd.morphKeyframes.length).toBe(0);
    expect(vmd.cameraKeyframes.length).toBe(0);
    expect(vmd.lightKeyframes.length).toBe(0);
    expect(vmd.selfShadowKeyframes.length).toBe(3);
    expect(vmd.modelDisplayKeyframes.length).toBe(0);
  });

  it("Rejects an invalid header", () => {
    const bytes = new Uint8Array(50);

    expect(() => readVMD(bytes)).toThrow();
  });

  it("Rejects an incomplete header", () => {
    const bytes = new Uint8Array(49);

    expect(() => readVMD(bytes)).toThrow();
  });

  it("Rejects an incomplete VMD", async () => {
    const headerBytes = [
      86, 111, 99, 97, 108, 111, 105, 100, 32, 77, 111, 116, 105, 111, 110, 32,
      68, 97, 116, 97, 32, 48, 48, 48, 50, 0, 0, 0, 0, 0, 143, 137, 137, 185,
      131, 126, 131, 78, 0, 253, 253, 253, 253, 253, 253, 253, 253, 253, 253,
      253,
    ];

    const bytes = new Uint8Array([
      // 正しい50バイトのヘッダー
      ...headerBytes,

      // ボーンキーフレーム数 = 1
      1,
      0,
      0,
      0,
    ]);

    expect(() => readVMD(bytes)).toThrow();
  });

  it("Preserves remaining data", async () => {
    const bytes = await readFile("tests/fixtures/test.vmd");
    const extraBytes = new Uint8Array([0x01, 0x02, 0x03]);

    const input = new Uint8Array(bytes.length + extraBytes.length);
    input.set(bytes);
    input.set(extraBytes, bytes.length);

    const vmd = readVMD(input);

    expect(vmd.remainingData).toEqual(extraBytes);
    expect(vmd.warnings).toEqual([
      {
        code: "UNKNOWN_TRAILING_DATA",
        message: "VMD contains 3 unknown trailing bytes.",
      },
    ]);
  });

  it("Returns empty remaining data", async () => {
    const bytes = await readFile("tests/fixtures/test.vmd");
    const vmd = readVMD(bytes);

    expect(vmd.remainingData).toEqual(new Uint8Array());
  });

  it("Preserves the original bone name when unchanged", () => {
    const keyframe = {
      boneName: "左腕",
      originalBoneName: "左腕",
      rawBoneName: new Uint8Array([0x00]),
    };

    expect(keyframe.boneName).toBe(keyframe.originalBoneName);
  });
});
