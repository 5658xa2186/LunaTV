// Cloudflare Workers 自訂入口 —— wrangler.toml 的 main 指向本文件。
//
// OpenNext 生成的 .open-next/worker.js 只匯出 fetch，
// Cloudflare 的定時任務要在入口 export 一個 scheduled，所以這裡把 OpenNext 的 fetch 轉發過來，再補上 scheduled。
// lunatv 沒有觀影室 Durable Object，也不用 socket.io，所以比 MoonTVPlus 的入口更簡單。
//
// 參考：https://opennext.js.org/cloudflare/howtos/custom-worker

// @ts-ignore 構建期由 opennextjs-cloudflare 生成
import openNextWorker from './.open-next/worker.js';

// 轉發 OpenNext 自帶的具名匯出（DOQueueHandler / DOShardedTagCache / BucketCachePurge）。
// 目前 open-next.config.ts 用的是 dummy 快取/佇列，暫時用不到；但一旦換成真快取，
// 這些類別必須在入口註冊，所以這裡原樣轉發。
// @ts-ignore 構建期由 opennextjs-cloudflare 生成
export * from './.open-next/worker.js';

type OpenNextFetch = (
  request: Request,
  env: unknown,
  ctx: unknown
) => Promise<Response>;

const fetchWithOpenNext = openNextWorker as unknown as {
  fetch: OpenNextFetch;
};

export default {
  async fetch(
    request: Request,
    env: unknown,
    ctx: unknown
  ): Promise<Response> {
    return fetchWithOpenNext.fetch(request, env, ctx);
  },

  // 定時任務：直接內部打一次 /api/cron（Docker 版 start.js 每小時做同樣的事）。
  async scheduled(
    _event: unknown,
    env: unknown,
    ctx: unknown
  ): Promise<void> {
    const url = new URL('/api/cron', 'https://internal.invalid');
    await fetchWithOpenNext.fetch(new Request(url), env, ctx);
  },
};
