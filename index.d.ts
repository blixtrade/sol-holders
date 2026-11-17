// Type declarations for sol-holders. Hand-written; they describe src/index.js.

/** The public Solana mainnet RPC. It refuses `getTokenLargestAccounts`, so `topHolders` needs your own RPC URL. */
export declare const PUBLIC_RPC: "https://api.mainnet-beta.solana.com";

/** How a holder is classified. */
export type HolderKind = "wallet" | "pump.fun bonding curve" | "program (pool, vault or lock)";

/** Network options shared by the functions that call the RPC. */
export interface NetworkOptions {
  /** JSON-RPC HTTP endpoint. Default: `PUBLIC_RPC`. */
  rpcUrl?: string;
  /** Commitment for every call. Default: `"confirmed"`. */
  commitment?: "processed" | "confirmed" | "finalized";
  /** A fetch to use instead of the global one (tests, proxies). */
  fetch?: typeof globalThis.fetch;
  /** Per-request timeout in milliseconds. Default 15000 (60000 for the getProgramAccounts call in `countHolders`). */
  timeoutMs?: number;
}

export interface TopHoldersOptions extends NetworkOptions {
  /** A wallet whose balance of this token is read too (one extra RPC call). */
  dev?: string | null;
}

export interface Holder {
  /** 1-based position after merging by owner, largest first. */
  rank: number;
  /** The wallet or program address that owns the token accounts; `null` when the owner could not be read. */
  owner: string | null;
  /** Tokens held, in UI units (decimals applied). */
  amount: number;
  /** Share of supply in percent (4 decimals); `null` when supply is 0. */
  pct: number | null;
  kind: HolderKind;
  /** True when `owner` equals the `dev` wallet that was passed. */
  isDev: boolean;
  /** The token-account addresses merged into this holder. */
  accounts: string[];
}

export interface DevShare {
  wallet: string;
  /** Tokens the dev wallet holds (UI units); `null` when not read. */
  amount: number | null;
  /** Share of supply in percent (4 decimals); `null` when unknown or supply is 0. */
  pct: number | null;
}

export interface HolderSummary {
  mint: string;
  /** Supply in UI units. */
  supply: number;
  holders: Holder[];
  /** The ten biggest wallets' share, programs left out (2 decimals). */
  top10Pct: number;
  /** The ten biggest holders of any kind, as an explorer shows them (2 decimals). */
  top10PctWithPrograms: number;
  /** Share held by program-owned accounts: pools, bonding curves, vaults, locks (2 decimals). */
  programPct: number;
  /** The biggest wallet's share; 0 when there is no wallet among the holders. */
  largestWalletPct: number;
  /** Present only when a `dev` wallet was passed. */
  dev: DevShare | null;
  /** The coin's page on Blix. */
  blix: string;
}

export interface TopHoldersResult extends HolderSummary {
  /** Token decimals from `getTokenSupply`, or `null`. */
  decimals: number | null;
  /** Slot of the `getTokenLargestAccounts` answer, or `null`. */
  slot: number | null;
}

export interface SummarizeInput {
  mint: string;
  /** Supply in UI units. */
  supply: number;
  /** Token accounts and their balances in UI units. */
  largest: Array<{ address: string; uiAmount: number | string }>;
  /** Token-account address to owner wallet. Accounts missing here are kept as their own holder with `owner: null`. */
  owners: Record<string, string>;
  dev?: string | null;
  devAmount?: number | null;
}

export interface HolderCount {
  mint: string;
  /** Token accounts of the mint, empty ones included. */
  accounts: number;
  /** Token accounts with a balance above zero. */
  holders: number;
}

/** The pump.fun bonding-curve address for a mint. Pure: no network. Throws on an invalid address. */
export declare function pumpCurveAddress(mint: string): string;

/** Turn RPC answers into a holder summary. Pure: no network. */
export declare function summarize(input: SummarizeInput): HolderSummary;

/**
 * The biggest holders of a token, merged by owner. Three RPC calls (four with `dev`).
 * Only the 20 largest token accounts are reported by the RPC. Needs an RPC that serves `getTokenLargestAccounts`.
 */
export declare function topHolders(mint: string, options?: TopHoldersOptions): Promise<TopHoldersResult>;

/** How many token accounts of the mint hold a balance. One `getProgramAccounts` call: most free RPCs refuse it. */
export declare function countHolders(mint: string, options?: NetworkOptions): Promise<HolderCount>;

/** Whether 32 bytes are a point on the ed25519 curve (wallets are, program-derived addresses are not). False for any other length. */
export declare function isOnCurve(bytes: Uint8Array): boolean;
