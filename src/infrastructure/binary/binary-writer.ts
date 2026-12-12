import { encodeShiftJIS } from "../encoding/shift-jis.js";

export class BinaryWriter {
  private data: number[] = [];

  writeBytes(bytes: Uint8Array): void {
    this.data.push(...bytes);
  }

  writeUint8(value: number): void {
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new RangeError("Value must be an integer between 0 and 255.");
    }

    this.data.push(value);
  }

  writeUint32(value: number): void {
    if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
      throw new RangeError("Value must be an unsigned 32-bit integer.");
    }

    this.writeBytes(
      new Uint8Array([
        value & 0xff,
        (value >>> 8) & 0xff,
        (value >>> 16) & 0xff,
        (value >>> 24) & 0xff,
      ]),
    );
  }

  writeFloat32(value: number): void {
    const buffer = new ArrayBuffer(4);
    const view = new DataView(buffer);

    view.setFloat32(0, value, true);

    this.writeBytes(new Uint8Array(buffer));
  }

  writeString(value: string, length: number): void {
    const bytes = encodeShiftJIS(value);

    if (!Number.isInteger(length) || length < 0) {
      throw new RangeError("Length must be an non-negative integer.");
    }

    if (bytes.length > length) {
      throw new RangeError("String exceeds the specified byte length.");
    }

    const result = new Uint8Array(length);
    result.set(bytes);

    this.writeBytes(result);
  }

  getBytes(): Uint8Array {
    return new Uint8Array(this.data);
  }
}
