import Encoding from "encoding-japanese";

export function decodeShiftJIS(bytes: Uint8Array): string {
  const nullIndex = bytes.indexOf(0);
  const stringBytes =
    nullIndex === -1 ? bytes : bytes.subarray(0, nullIndex);

  return new TextDecoder("shift_jis").decode(stringBytes);
}

export function encodeShiftJIS(value: string): Uint8Array {
  const encoded = Encoding.convert(value, {
    to: "SJIS",
    from: "UNICODE",
    type: "array",
  });

  return new Uint8Array(encoded);
}