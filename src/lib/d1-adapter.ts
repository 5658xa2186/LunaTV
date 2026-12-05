/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */

/**
 * Cloudflare D1 適配層（移植自 MoonTVPlus 的 src/lib/d1-adapter.ts，
 * 懶載入邏輯移植自其 db.ts 的 getD1Adapter）。
 *
 * D1 綁定（env.DB）透過 @opennextjs/cloudflare 的 getCloudflareContext() 取得，
 * 而且是懶載入：只有在第一次真正存取資料庫時才呼叫，避開建置期與請求上下文之外的呼叫。
 * 本檔案只在服務端使用。
 */

// Cloudflare D1 Database 介面
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: any[]): Promise<D1Result[]>;
  exec(query: string): Promise<D1Result>;
}

// D1 PreparedStatement 介面
export interface D1PreparedStatement {
  bind(...values: any[]): D1PreparedStatement;
  first<T = any>(colName?: string): Promise<T | null>;
  run<T = any>(): Promise<D1Result<T>>;
  all<T = any>(): Promise<D1Result<T>>;
}

export interface D1Result<T = any> {
  results?: T[];
  success: boolean;
  meta?: any;
  error?: string;
}

// 統一的資料庫介面（D1Storage 只依賴這個介面）
export interface DatabaseAdapter {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
  exec(query: string): Promise<D1Result>;
}

/** Cloudflare D1 適配器（生產環境） */
export class CloudflareD1Adapter implements DatabaseAdapter {
  constructor(private db: D1Database) {}

  prepare(query: string): D1PreparedStatement {
    return this.db.prepare(query);
  }

  async batch(statements: D1PreparedStatement[]): Promise<D1Result[]> {
    return this.db.batch(statements as any);
  }

  async exec(query: string): Promise<D1Result> {
    return this.db.exec(query);
  }
}

/**
 * 取得 D1 適配器（懶載入 Proxy）。
 * 呼叫本身不碰 Cloudflare 環境；第一次存取 prepare/batch/exec 時才
 * 呼叫 getCloudflareContext() 拿 env.DB（必須在請求上下文內）。
 */
export function getD1Adapter(): DatabaseAdapter {
  let cached: DatabaseAdapter | null = null;

  const lazy = new Proxy(
    {},
    {
      get(_target, prop) {
        if (!cached) {
          try {
            const {
              getCloudflareContext,
            } = require('@opennextjs/cloudflare') as {
              getCloudflareContext: () => { env: Record<string, any> };
            };
            const { env } = getCloudflareContext();

            if (!env.DB) {
              throw new Error(
                'D1 database binding (DB) not found in Cloudflare environment',
              );
            }

            console.log('[D1] 使用 Cloudflare D1 資料庫');
            cached = new CloudflareD1Adapter(env.DB as D1Database);
          } catch (error) {
            console.error('[D1] 初始化 Cloudflare D1 失敗:', error);
            throw error;
          }
        }

        return (cached as any)[prop];
      },
    },
  );

  return lazy as unknown as DatabaseAdapter;
}
