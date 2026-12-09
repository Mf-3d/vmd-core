export class BinaryReader {
  private offset = 0;
  private readonly view: DataView;

  constructor(private readonly data: Uint8Array) {
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  }

  private ensureAvailable(length: number): void {
    if (this.offset + length > this.data.byteLength) {
      throw new RangeError("Unexpected end of binary data.");
    }
  }

  getOffset(): number {
    return this.offset;
  }

  readBytes(length: number): Uint8Array {
    if (!Number.isInteger(length) || length < 0) {
      throw new RangeError("Invalid byte length.");
    }

    if (this.offset + length > this.data.byteLength) {
      throw new RangeError("Unexpected end of binary data.");
    }

    const bytes = new Uint8Array(
      this.data.subarray(this.offset, this.offset + length),
    );
    this.offset += length;

    return bytes;
  }

  readUint8(): number {
    this.ensureAvailable(1);

    const value = this.view.getUint8(this.offset);
    this.offset += 1;

    return value;
  }

  readUint32(): number {
    this.ensureAvailable(4);

    const value = this.view.getUint32(this.offset, true);
    this.offset += 4;

    return value;
  }

  readFloat32(): number {
    this.ensureAvailable(4);

    const value = this.view.getFloat32(this.offset, true);
    this.offset += 4;

    return value;
  }

  readString(length: number, encoding: string): string {
    const bytes = this.readBytes(length);
    const nullIndex = bytes.indexOf(0);
    const stringBytes = nullIndex === -1 ? bytes : bytes.subarray(0, nullIndex);

    return new TextDecoder(encoding).decode(stringBytes);
  }
}
