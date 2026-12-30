// sol-holders: who holds a Solana token. The biggest holders by wallet, the top-10 share with pools and bonding
// curves left out, and the developer's share, from plain RPC calls. Works for SPL and Token-2022 mints, pump.fun
// coins included. No dependencies. Node 20+.
//
// A small, open piece of what powers Blix (https://blixvip.com), the Solana memecoin terminal.
import { pubkey, isOnCurve, findProgramAddress, b58decode } from "./solana.js";

export const PUBLIC_RPC = "https://api.mainnet-beta.solana.com";
const PUMP_PROGRAM = "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

async function rpc(rpcUrl, method, params, { fetch: fetchFn = globalThis.fetch, timeoutMs = 15_000 } = {}) {
  let res;
  try { res = await fetchFn(rpcUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(timeoutMs) }); }
  catch (e) { throw new Error(e?.name === "TimeoutError" ? `the RPC did not answer ${method} in time` : "the RPC could not be reached"); }
  if (res.status === 429) throw new Error(`the RPC is rate limiting ${method} (429): wait a moment, or set your own RPC URL`);
  if (!res.ok) throw new Error(`the RPC answered ${res.status} to ${method}`);
  const j = await res.json();
  // The public endpoint (api.mainnet-beta.solana.com) answers this for getTokenLargestAccounts every time: it does not serve that call.
  if (j.error) throw new Error(/rate limit|too many requests/i.test(j.error.message || "") ? `the RPC is rate limiting ${method}. The public Solana RPC refuses this call outright: use a keyed RPC (the free plans of Helius, QuickNode, Alchemy or Triton work) with --rpc <url> or SOLANA_RPC_URL` : j.error.message || "RPC error");
  return j.result;
}

/** The pump.fun bonding-curve address for a mint (it holds the unsold tokens of a coin still on its curve). */
export const pumpCurveAddress = (mint) => findProgramAddress([Buffer.from("bonding-curve"), pubkey(mint)], PUMP_PROGRAM)[0];

/**
 * Turn the RPC's answers into a holder list. Pure: no network (this is what the tests exercise).
 * @param {object} input  { mint, supply, largest: [{ address, uiAmount }], owners: { [tokenAccount]: wallet }, dev?, devAmount? }
 */
export function summarize({ mint, supply, largest, owners, dev = null, devAmount = null }) {
  const curve = (() => { try { return pumpCurveAddress(mint); } catch { return null; } })();
  const byOwner = new Map();
  for (const a of largest) {
    const owner = owners[a.address] || null, key = owner || `account:${a.address}`;
    const h = byOwner.get(key) || { owner, amount: 0, accounts: [] };
    h.amount += Number(a.uiAmount) || 0; h.accounts.push(a.address);
    byOwner.set(key, h);
  }
  const holders = [...byOwner.values()].sort((x, y) => y.amount - x.amount).map((h, i) => {
    // A wallet is a point on the ed25519 curve. An owner that is not is a program's account: a liquidity pool, a
    // bonding curve, a vault, a lock. Its tokens are not somebody's bag, so it is left out of the top-10 share.
    let program = false;
    try { program = h.owner ? !isOnCurve(b58decode(h.owner)) : false; } catch {}
    const kind = h.owner && h.owner === curve ? "pump.fun bonding curve" : program ? "program (pool, vault or lock)" : "wallet";
    return { rank: i + 1, owner: h.owner, amount: h.amount, pct: supply > 0 ? +((h.amount / supply) * 100).toFixed(4) : null, kind, isDev: Boolean(dev && h.owner === dev), accounts: h.accounts };
  });
  const wallets = holders.filter((h) => h.kind === "wallet");
  const share = (list) => +list.reduce((s, h) => s + (h.pct || 0), 0).toFixed(2);
  return {
    mint, supply,
    holders,
    top10Pct: share(wallets.slice(0, 10)),                 // the ten biggest wallets, programs left out
    top10PctWithPrograms: share(holders.slice(0, 10)),     // the ten biggest of anything, as explorers show it
    programPct: share(holders.filter((h) => h.kind !== "wallet")),
    largestWalletPct: wallets[0]?.pct ?? 0,
    dev: dev ? { wallet: dev, amount: devAmount, pct: devAmount != null && supply > 0 ? +((devAmount / supply) * 100).toFixed(4) : null } : null,
    blix: `https://blixvip.com/#/coin/${mint}`,
  };
}

/**
 * The biggest holders of a token.
 * Three RPC calls (four with `dev`). The RPC only reports a mint's 20 largest token accounts, so this is the top of
 * the list, not every holder; for the full count see countHolders().
 * @param {string} mint
 * @param {object} [options]  rpcUrl, dev (a wallet: its share is read too), commitment, fetch, timeoutMs
 */
export async function topHolders(mint, { rpcUrl = PUBLIC_RPC, dev = null, commitment = "confirmed", ...net } = {}) {
  pubkey(mint); if (dev) pubkey(dev);
  const [supplyRes, largestRes] = await Promise.all([
    rpc(rpcUrl, "getTokenSupply", [mint, { commitment }], net),
    rpc(rpcUrl, "getTokenLargestAccounts", [mint, { commitment }], net),
  ]);
  const supply = Number(supplyRes?.value?.uiAmountString ?? supplyRes?.value?.uiAmount) || 0;
  const largest = (largestRes?.value || []).map((a) => ({ address: a.address, uiAmount: Number(a.uiAmountString ?? a.uiAmount) || 0 })).filter((a) => a.uiAmount > 0);
  const owners = {};
  if (largest.length) {
    const info = await rpc(rpcUrl, "getMultipleAccounts", [largest.map((a) => a.address), { encoding: "jsonParsed", commitment }], net);
    (info?.value || []).forEach((acc, i) => { const o = acc?.data?.parsed?.info?.owner; if (o) owners[largest[i].address] = o; });
  }
  let devAmount = null;
  if (dev) {
    const r = await rpc(rpcUrl, "getTokenAccountsByOwner", [dev, { mint }, { encoding: "jsonParsed", commitment }], net);
    devAmount = (r?.value || []).reduce((s, a) => s + (Number(a.account?.data?.parsed?.info?.tokenAmount?.uiAmountString) || 0), 0);
  }
  return { ...summarize({ mint, supply, largest, owners, dev, devAmount }), decimals: supplyRes?.value?.decimals ?? null, slot: largestRes?.context?.slot ?? null };
}

/**
 * How many wallets hold the token at all. One getProgramAccounts over the token program: most free and public RPCs
 * refuse it, so this needs a paid endpoint, and a coin with hundreds of thousands of holders is a large answer.
 */
export async function countHolders(mint, { rpcUrl = PUBLIC_RPC, commitment = "confirmed", ...net } = {}) {
  pubkey(mint);
  const info = await rpc(rpcUrl, "getAccountInfo", [mint, { encoding: "base64", commitment }], net);
  const program = info?.value?.owner;
  if (!program) throw new Error("no such mint");
  const filters = [{ memcmp: { offset: 0, bytes: mint } }];
  if (program === TOKEN_PROGRAM) filters.unshift({ dataSize: 165 });
  // Only the 8 bytes of each account's balance are asked for.
  const accounts = await rpc(rpcUrl, "getProgramAccounts", [program, { encoding: "base64", commitment, filters, dataSlice: { offset: 64, length: 8 } }], { timeoutMs: 60_000, ...net });
  if (!Array.isArray(accounts)) throw new Error("invalid getProgramAccounts response: expected an array");
  let holding = 0;
  for (const row of accounts) {
    const data = row?.account?.data;
    if (!Array.isArray(data) || typeof data[0] !== "string") {
      throw new Error("invalid getProgramAccounts response: missing account data");
    }
    const balance = Buffer.from(data[0], "base64");
    if (balance.length >= 8 && balance.readBigUInt64LE(0) > 0n) holding++;
  }
  return { mint, accounts: accounts.length, holders: holding };
}

export { isOnCurve } from "./solana.js";
