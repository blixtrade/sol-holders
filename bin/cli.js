#!/usr/bin/env node
// sol-holders <mint> [--dev <wallet>] [--count] [--json] [--rpc <url>]
import { topHolders, countHolders, PUBLIC_RPC } from "../src/index.js";

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const value = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const json = flag("--json"), count = flag("--count"), help = flag("-h") || flag("--help");
const dev = value("--dev"), rpcUrl = value("--rpc") || process.env.SOLANA_RPC_URL || PUBLIC_RPC;
const mint = args[0];
if (help || !mint) {
  console.log(`sol-holders: the biggest holders of a Solana token

  sol-holders <mint>                 top holders by wallet, top-10 share (pools and curves left out)
  sol-holders <mint> --dev <wallet>  also the developer's share
  sol-holders <mint> --count         also how many wallets hold it (needs a paid RPC)
  sol-holders <mint> --json          the raw result

  --rpc <url> or SOLANA_RPC_URL      your RPC (default: the public one, rate limited)

  Made by Blix, the Solana memecoin terminal: https://blixvip.com   Discord: https://discord.gg/grokbot`);
  process.exit(help ? 0 : 1);
}
const num = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : n.toFixed(0));
try {
  const r = await topHolders(mint, { rpcUrl, dev });
  let total = null;
  if (count) { try { total = await countHolders(mint, { rpcUrl }); } catch (e) { total = { error: e.message }; } }
  if (json) { console.log(JSON.stringify({ ...r, count: total }, null, 2)); process.exit(0); }
  console.log(`${mint}\nsupply ${num(r.supply)} · top 10 wallets hold ${r.top10Pct}% · pools and curves hold ${r.programPct}%${r.dev ? ` · dev holds ${r.dev.pct ?? "?"}%` : ""}${total ? (total.error ? ` · holder count unavailable (${total.error})` : ` · ${total.holders.toLocaleString()} holders`) : ""}\n`);
  for (const h of r.holders) console.log(`${String(h.rank).padStart(2)}  ${String(h.pct.toFixed(2)).padStart(6)}%  ${num(h.amount).padStart(8)}  ${h.owner || h.accounts[0]}${h.kind !== "wallet" ? `  [${h.kind}]` : ""}${h.isDev ? "  [dev]" : ""}`);
  console.log(`\nLive holders, known wallets and bubble map: ${r.blix}`);
} catch (e) { console.error(e.message); process.exit(1); }
