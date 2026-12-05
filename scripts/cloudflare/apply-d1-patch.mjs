// 在 lunatv 的 src/lib/db.ts 注入 D1 儲存支援（建置期執行，不動上游檔案）。
//
// 做法：對 db.ts 做三處精確的字串替換（錨點找不到就直接失敗，讓部署停下來，
// 而不是靜悄悄地部署出一個沒有 D1 的版本）：
//   1. STORAGE_TYPE 的聯合型別加上 'd1'
//   2. createStorage() 的 switch 加上 'd1' 分支（動態 require，避免客戶端打包）
//   3. 檔案開頭的註解補上 'd1'
// 上游改了 db.ts 導致錨點對不上時，請對照新版 db.ts 更新錨點。

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DB_PATH = join(process.cwd(), 'src', 'lib', 'db.ts');

function replaceOnce(src, anchor, replacement, label) {
  const count = src.split(anchor).length - 1;
  if (count !== 1) {
    console.error(
      `[D1 patch] 錨點 "${label}" 在 src/lib/db.ts 出現 ${count} 次（預期 1 次），請檢查上游是否改了 db.ts`,
    );
    process.exit(1);
  }
  return src.replace(anchor, replacement);
}

let src = readFileSync(DB_PATH, 'utf8');

src = replaceOnce(
  src,
  "    | 'sqlite'\n    | undefined) || 'localstorage';",
  "    | 'sqlite'\n    | 'd1'\n    | undefined) || 'localstorage';",
  'STORAGE_TYPE union',
);

src = replaceOnce(
  src,
  "    case 'localstorage':",
  `    case 'd1': {
      // D1 只能在服務端使用；動態 require 避免客戶端打包（同 MoonTVPlus 的做法）
      if (typeof window !== 'undefined') {
        throw new Error('D1Storage can only be used on the server side');
      }
      const { getD1Adapter } = require('./d1-adapter');
      const { D1Storage } = require('./d1.db');
      return new D1Storage(getD1Adapter());
    }
    case 'localstorage':`,
  "createStorage 'd1' case",
);

src = replaceOnce(
  src,
  "// storage type 常量: 'localstorage' | 'redis' | 'upstash'，默认 'localstorage'",
  "// storage type 常量: 'localstorage' | 'redis' | 'upstash' | 'kvrocks' | 'sqlite' | 'd1'，默认 'localstorage'",
  'storage type comment',
);

writeFileSync(DB_PATH, src);
console.log('[D1 patch] src/lib/db.ts 已注入 D1 支援');
