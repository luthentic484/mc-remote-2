export interface D1Meta {
  changes?: number;
}

export interface D1Result<T = Record<string, unknown>> {
  results?: T[];
  success: boolean;
  meta?: D1Meta;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
}

export interface Fetcher {
  fetch(input: Request | string | URL, init?: RequestInit): Promise<Response>;
}

export interface CloudflareEnv {
  DB?: D1Database;
  ASSETS?: Fetcher;
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
  ADMIN_DISCORD_ID?: string;
  ADMIN_DISCORD_IDS?: string;
  DISCORD_ALLOWED_USER_IDS?: string;
  APP_URL?: string;
  BRIDGE_GIST_ID?: string;
  BRIDGE_MASTER_PIN?: string;
  BRIDGE_API_URL?: string;
  BRIDGE_API_TOKEN?: string;
  BRIDGE_VIEWER_TOKEN?: string;
  DISCORD_WEBHOOK_URL?: string;
  BOT_SYNC_SECRET?: string;
  DISCORD_PUBLIC_KEY?: string;
}

export interface PagesContext<Env = CloudflareEnv> {
  request: Request;
  env: Env;
  params: Record<string, string | string[]>;
  next: (input?: Request | string, init?: RequestInit) => Promise<Response>;
  waitUntil: (promise: Promise<unknown>) => void;
}

export type PagesHandler<Env = CloudflareEnv> = (context: PagesContext<Env>) => Promise<Response> | Response;
