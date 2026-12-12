import { describe, expect, it } from "vitest";
import { BinaryWriter } from "./binary-writer.js";

describe("BinaryWriter", () => {
  describe("writeBytes()", () => {
    it("Writes bytes in order", () => {
      const writer = new BinaryWriter();

      writer.writeBytes(new Uint8Array([1, 2, 3]));

      expect(writer.getBytes()).toEqual(new Uint8Array([1, 2, 3]));
    });

    it("Writes multiple byte arrays sequentially", () => {
      const writer = new BinaryWriter();

      writer.writeBytes(new Uint8Array([1, 2]));
      writer.writeBytes(new Uint8Array([3, 4]));

      expect(writer.getBytes()).toEqual(new Uint8Array([1, 2, 3, 4]));
    });

    it("Returns an empty byte array when no bytes are written", () => {
      const writer = new BinaryWriter();

      expect(writer.getBytes()).toEqual(new Uint8Array());
    });
  });

  describe("writeUint8()", () => {
    it("Writes an unsigned 8-bit integer", () => {
      const writer = new BinaryWriter();

      writer.writeUint8(0);
      writer.writeUint8(128);
      writer.writeUint8(255);

      expect(writer.getBytes()).toEqual(new Uint8Array([0, 128, 255]));
    });

    it("Throws when the value is out of range", () => {
      const writer = new BinaryWriter();

      expect(() => writer.writeUint8(-1)).toThrow(RangeError);
      expect(() => writer.writeUint8(256)).toThrow(RangeError);
    });

    it("Throws when the value is not an integer", () => {
      const writer = new BinaryWriter();

      expect(() => writer.writeUint8(1.5)).toThrow(RangeError);
    });
  });

  describe("writeUint32()", () => {
    it("Writes an unsigned 32-bit integer in little-endian order", () => {
      const writer = new BinaryWriter();

      writer.writeUint32(0x12345678);

      expect(writer.getBytes()).toEqual(
        new Uint8Array([0x78, 0x56, 0x34, 0x12]),
      );
    });

    it("Supports boundary values", () => {
      const writer = new BinaryWriter();

      writer.writeUint32(0);
      writer.writeUint32(0xffffffff);

      expect(writer.getBytes()).toEqual(
        new Uint8Array([0, 0, 0, 0, 255, 255, 255, 255]),
      );
    });

    it("Throws when the value is out of range", () => {
      const writer = new BinaryWriter();

      expect(() => writer.writeUint32(-1)).toThrow(RangeError);
      expect(() => writer.writeUint32(0x100000000)).toThrow(RangeError);
      expect(() => writer.writeUint32(1.5)).toThrow(RangeError);
    });
  });

  describe("writeFloat32()", () => {
    it("Writes a positive float32 value", () => {
      const writer = new BinaryWriter();

      writer.writeFloat32(1.5);

      const buffer = new ArrayBuffer(4);
      const view = new DataView(buffer);
      view.setFloat32(0, 1.5, true);

      expect(writer.getBytes()).toEqual(new Uint8Array(buffer));
    });

    it("Writes a negative float32 value", () => {
      const writer = new BinaryWriter();

      writer.writeFloat32(-2.5);

      const buffer = new ArrayBuffer(4);
      const view = new DataView(buffer);
      view.setFloat32(0, -2.5, true);

      expect(writer.getBytes()).toEqual(new Uint8Array(buffer));
    });

    it("Writes float32 values in little-endian order", () => {
      const writer = new BinaryWriter();

      writer.writeFloat32(1.0);

      expect(writer.getBytes()).toEqual(
        new Uint8Array([0x00, 0x00, 0x80, 0x3f]),
      );
    });
  });

  describe("writeString()", () => {
    it("Writes ASCII text and pads the remaining bytes with zeros", () => {
      const writer = new BinaryWriter();

      writer.writeString("Miku", 8);

      expect(writer.getBytes()).toEqual(
        new Uint8Array([0x4d, 0x69, 0x6b, 0x75, 0x00, 0x00, 0x00, 0x00]),
      );
    });

    it("Writes Japanese text using Shift_JIS", () => {
      const writer = new BinaryWriter();

      writer.writeString("初音ミク", 10);

      expect(writer.getBytes()).toEqual(
        new Uint8Array([
          0x8f, 0x89, 0x89, 0xb9, 0x83, 0x7e, 0x83, 0x4e, 0x00, 0x00,
        ]),
      );
    });

    it("Writes text without padding when byte lengths match", () => {
      const writer = new BinaryWriter();

      writer.writeString("Miku", 4);

      expect(writer.getBytes()).toEqual(
        new Uint8Array([0x4d, 0x69, 0x6b, 0x75]),
      );
    });

    it("Writes zeros for an empty string", () => {
      const writer = new BinaryWriter();

      writer.writeString("", 4);

      expect(writer.getBytes()).toEqual(new Uint8Array([0, 0, 0, 0]));
    });

    it("Throws when the encoded text exceeds the specified byte length", () => {
      const writer = new BinaryWriter();

      expect(() => writer.writeString("初音ミク", 7)).toThrow(RangeError);
    });
  });
});
