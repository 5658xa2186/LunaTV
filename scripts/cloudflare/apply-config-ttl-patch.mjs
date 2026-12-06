// 把設定檔的記憶體快取關掉（CONFIG_TTL_MS 由 5 分鐘改為 0）。
//
// 背景：src/lib/config.ts 的 getConfig() 會把設定快取在 Worker 的記憶體裡 5 分鐘，
// clearConfigCache() 只清得到「當次請求那個 isolate」的快取。
// Cloudflare Workers 是多 isolate 執行、請求會散到不同 isolate，
// 所以新增使用者寫進 D1 後，後台讀設定可能打到另一個快取還沒過期的 isolate，
// 回傳舊清單——畫面顯示「添加成功」，但清單裡看不到新帳號（最長 5 分鐘）。
// 實測證實：新增帳號後平行打 12 次 GET /api/admin/config，11 次有新帳號、1 次沒有。
// 單機 Docker 沒這個問題（只有一個行程，快取一定清得到），Cloudflare 才有。
// 關掉記憶體快取後每次 getConfig() 都直接讀 D1，後台永遠看到最新設定；
// D1 讀取便宜，對個人站的流量來說成本可忽略。
// 錨點對不上就失敗停下。

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const CONFIG_PATH = join(process.cwd(), 'src', 'lib', 'config.ts');

const ANCHOR = 'const CONFIG_TTL_MS = 5 * 60 * 1000;';
const REPLACEMENT =
  "const CONFIG_TTL_MS = 0; // Cloudflare Workers 多 isolate：記憶體快取會跨 isolate 過期不同步，新增使用者後台看不到，改為每次直接讀 D1";

const src = readFileSync(CONFIG_PATH, 'utf8');
const count = src.split(ANCHOR).length - 1;
if (count !== 1) {
  console.error(
    `[Config TTL patch] 錨點在 src/lib/config.ts 出現 ${count} 次（預期 1 次），請檢查上游是否改了 config.ts`,
  );
  process.exit(1);
}
writeFileSync(CONFIG_PATH, src.replace(ANCHOR, REPLACEMENT));
console.log('[Config TTL patch] CONFIG_TTL_MS 已改為 0（關閉記憶體快取，每次直接讀 D1）');
