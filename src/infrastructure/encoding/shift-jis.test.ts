import { describe, expect, it } from "vitest";
import {
  decodeShiftJIS,
  encodeShiftJIS,
} from "./shift-jis.js";

describe("encodeShiftJIS()", () => {
  it("encodes Japanese text", () => {
    const result = encodeShiftJIS("初音ミク");

    expect(result).toEqual(
      new Uint8Array([
        0x8f, 0x89,
        0x89, 0xb9,
        0x83, 0x7e,
        0x83, 0x4e,
      ]),
    );
  });

  it("encodes ASCII text", () => {
    const result = encodeShiftJIS("Miku");

    expect(result).toEqual(
      new Uint8Array([0x4d, 0x69, 0x6b, 0x75]),
    );
  });

  it("encodes an empty string", () => {
    expect(encodeShiftJIS("")).toEqual(new Uint8Array());
  });
});

describe("decodeShiftJIS()", () => {
  it("decodes Japanese text", () => {
    const bytes = encodeShiftJIS("初音ミク");

    expect(decodeShiftJIS(bytes)).toBe("初音ミク");
  });

  it("decodes ASCII text", () => {
    const bytes = new Uint8Array([0x4d, 0x69, 0x6b, 0x75]);

    expect(decodeShiftJIS(bytes)).toBe("Miku");
  });

  it("stops decoding at the first null byte", () => {
    const bytes = new Uint8Array([
      0x4d, 0x69, 0x00, 0x6b, 0x75,
    ]);

    expect(decodeShiftJIS(bytes)).toBe("Mi");
  });
});