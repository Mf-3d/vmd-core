# vmd-core

Vocaloid Motion Data (VMD) ファイルの読み込みおよび書き込みを行うための、軽量なTypeScriptライブラリです。

## 特徴

- VMDファイルをバイナリデータから読み込みます。
- VMDファイルをバイナリデータとして書き出します。
- 可能な限り、元のバイナリデータを保持します。
- Shift_JISエンコーディングの文字列をサポートしています。
- 変更されていない補間データはそのまま保持されます。
- TypeScriptで記述されており、型定義が含まれています。

<!-- ## インストール

```bash
npm install vmd-core
``` -->

## 使い方

### VMDファイルの読み込み

```ts
import { readVMD } from "vmd-core";

const bytes = new Uint8Array(/* VMDファイルデータ */);
const vmd = readVMD(bytes);

console.log(vmd.boneKeyframes);
console.log(vmd.morphKeyframes);
```

### VMDファイルの書き出し

```ts
import { writeVMD } from "vmd-core";

const bytes = writeVMD(vmd);
```

戻り値は、シリアライズされたVMDデータを含む `Uint8Array` です。

### VMDファイルの読み込みと書き出し

```ts
import { readVMD, writeVMD } from "vmd-core";

const originalBytes = new Uint8Array(/* VMDファイルデータ */);

const vmd = readVMD(originalBytes);
const writtenBytes = writeVMD(vmd);
```

## API

### `readVMD(bytes: Uint8Array): VMD`

VMDバイナリデータを読み込み、`VMD` オブジェクトを返します。

### `writeVMD(vmd: VMD): Uint8Array`

`VMD` オブジェクトをバイナリデータにシリアライズします。

### `VMD`

VMDドキュメントを表すメインの型です。

```ts
import type { VMD } from "vmd-core";
```

## 開発

```bash
npm install
npm test
npm run lint
npm run build
```

## ライセンス

[MIT](LICENSE)