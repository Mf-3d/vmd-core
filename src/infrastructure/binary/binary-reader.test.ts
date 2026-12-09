import { describe, expect, it } from "vitest";
import { BinaryReader } from "./binary-reader.js";

describe("BinaryReader", () => {
  describe("readBytes()", () => {
    it("Reads a specified number of bytes", () => {
      const data = new Uint8Array([10, 20, 30, 40]);
      const reader = new BinaryReader(data);

      const result = reader.readBytes(3);

      expect(result).toEqual(new Uint8Array([10, 20, 30]));
    });

    it("Moves the reading position forward and read the next data", () => {
      const data = new Uint8Array([10, 20, 30, 40]);
      const reader = new BinaryReader(data);

      const first = reader.readBytes(2);
      const second = reader.readBytes(2);

      expect(first).toEqual(new Uint8Array([10, 20]));
      expect(second).toEqual(new Uint8Array([30, 40]));
    });

    it("Attempting to read past the end of the data results in an error", () => {
      const data = new Uint8Array([10, 20, 30, 40]);
      const reader = new BinaryReader(data);

      expect(() => reader.readBytes(5)).toThrow(
        "Unexpected end of binary data.",
      );
    });
  });

  describe("readUint32()", () => {
    it("Reads 4 bytes as a little-endian integer", () => {
      const data = new Uint8Array([0x78, 0x56, 0x34, 0x12]);
      const reader = new BinaryReader(data);

      expect(reader.readUint32()).toBe(0x12345678);
    });
  });

  describe("readFloat32()", () => {
    it("Reads 4 bytes as a little-endian floating-point number", () => {
      const data = new Uint8Array([0x00, 0x00, 0x80, 0x3f]);
      const reader = new BinaryReader(data);

      expect(reader.readFloat32()).toBe(1);
    });
  });

  describe("readUint8()", () => {
    it("Uint8を読み取れる", () => {
      const reader = new BinaryReader(new Uint8Array([0, 1, 255]));

      expect(reader.readUint8()).toBe(0);
      expect(reader.readUint8()).toBe(1);
      expect(reader.readUint8()).toBe(255);
    });
  });
  
  describe("readString()", () => {
    it("Reads a Shift_JIS-encoded string", () => {
      const data = new Uint8Array([
        0x8f,
        0x89,
        0x89,
        0xb9,
        0x83,
        0x7e,
        0x83,
        0x4e,
        0x00,
        ...new Array(11).fill(0xfd),
      ]);

      const reader = new BinaryReader(data);

      expect(reader.readString(20, "shift_jis")).toBe("初音ミク");
    });
  });
});
