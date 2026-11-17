// The ten biggest holders of a token, by wallet, with pools and bonding curves labelled.
//   SOLANA_RPC_URL="https://mainnet.helius-rpc.com/?api-key=YOUR_KEY" node examples/basic.js [mint]
// Needs an RPC that serves getTokenLargestAccounts: the public endpoint refuses it, the free plans of Helius,
// QuickNode, Alchemy and Triton serve it.
import { topHolders } from "../src/index.js";

const rpcUrl = process.env.SOLANA_RPC_URL;
if (!rpcUrl) {
  console.error("Set SOLANA_RPC_URL to an RPC with a key (a free Helius or QuickNode plan works). The public Solana RPC refuses getTokenLargestAccounts.");
  process.exit(1);
}
const mint = process.argv[2] || "DxYWLXgKJpQmfhTG7ikK6oX6oDhxMhN5wCs5BJekpump";

try {
  const r = await topHolders(mint, { rpcUrl });
  console.log(`${mint} at slot ${r.slot}`);
  console.log(`top 10 wallets: ${r.top10Pct}%  (as an explorer counts it: ${r.top10PctWithPrograms}%)  pools and curves: ${r.programPct}%`);
  for (const h of r.holders.slice(0, 10)) {
    console.log(`${String(h.rank).padStart(2)}  ${String(h.pct ?? "?").padStart(8)}%  ${h.owner ?? h.accounts[0]}  ${h.kind}`);
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
