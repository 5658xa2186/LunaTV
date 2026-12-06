// 把 Next 16 的 src/proxy.ts（Node.js runtime，不可改）轉回舊版 src/middleware.ts（Edge runtime），
// 讓 @opennextjs/cloudflare 的建置能通過（它拒絕 Node.js middleware）。
//
// 背景：Next.js 16 把 middleware.ts 改名 proxy.ts，同時把 runtime 鎖死成 Node.js，
// Edge 選項被移除；@opennextjs/cloudflare 1.18.0 只接受 Edge middleware。
// lunatv 的 proxy 內容本身是 Edge 相容的（Web Crypto、fetch、無 Node API），
// 所以只要換回 middleware.ts 並宣告 runtime: 'experimental-edge' 就能用。
// middleware.ts 在 Next 16.3.6 仍受支援（deprecated，未移除）；runtime 要寫
// 'experimental-edge'（'edge' 在 16.3.6 已被拒，建置會報錯改要 experimental-edge）。
// 若上游升到 16.4.5+，'experimental-edge' 仍是正確值（Edge runtime 已廢棄，
// 但 experimental-edge 在 16.4.5 實測可建）。
//
// 做法：讀 src/proxy.ts → 改函式名 proxy→middleware、config 加 runtime: 'experimental-edge' →
// 寫成 src/middleware.ts、刪除 src/proxy.ts（兩者並存會讓建置失敗）。
// 錨點對不上就失敗停下，不要靜悄悄部署出沒有 auth 攔截的版本。

import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const PROXY_PATH = join(process.cwd(), 'src', 'proxy.ts');
const MIDDLEWARE_PATH = join(process.cwd(), 'src', 'middleware.ts');

function replaceOnce(src, anchor, replacement, label) {
  const count = src.split(anchor).length - 1;
  if (count !== 1) {
    console.error(
      `[Edge middleware patch] 錨點 "${label}" 在 src/proxy.ts 出現 ${count} 次（預期 1 次），請檢查上游是否改了 proxy.ts`,
    );
    process.exit(1);
  }
  return src.replace(anchor, replacement);
}

let src = readFileSync(PROXY_PATH, 'utf8');

src = replaceOnce(
  src,
  'export async function proxy(request: NextRequest) {',
  'export async function middleware(request: NextRequest) {',
  'proxy function rename',
);

src = replaceOnce(
  src,
  'export const config = {\n  matcher: [',
  "export const config = {\n  runtime: 'experimental-edge',\n  matcher: [",
  'middleware config runtime',
);

writeFileSync(MIDDLEWARE_PATH, src);
rmSync(PROXY_PATH);
console.log(
  '[Edge middleware patch] src/proxy.ts 已轉為 src/middleware.ts（Edge runtime）',
);
