// summarize() is the pure half of topHolders(): give it the RPC's answers and it merges accounts by wallet and
// labels programs. No network, so it runs anywhere:  node examples/offline-summary.js
import { summarize, pumpCurveAddress } from "../src/index.js";

const mint = "DxYWLXgKJpQmfhTG7ikK6oX6oDhxMhN5wCs5BJekpump";
const curve = pumpCurveAddress(mint);                        // derived offline from the mint
const whale = "BsU7rYPX4UmefGdTpCQyLPCoVSh5L3WkdeKbU3oBg4CG";
const small = "E8MKbuvjXEKX8zgjhyNuWYoTBmxGCjkdNx8uYdRBuV7t";

const r = summarize({
  mint,
  supply: 1_000_000_000,
  // What getTokenLargestAccounts returns (token accounts, UI amounts) ...
  largest: [{ address: "acc1", uiAmount: 300_000_000 }, { address: "acc2", uiAmount: 40_000_000 }, { address: "acc3", uiAmount: 25_000_000 }, { address: "acc4", uiAmount: 10_000_000 }],
  // ... and who owns each account, from getMultipleAccounts. The whale has two accounts.
  owners: { acc1: curve, acc2: whale, acc3: small, acc4: whale },
});

for (const h of r.holders) console.log(`${h.rank}. ${h.pct}%  ${h.owner.slice(0, 8)}…  ${h.kind}  (${h.accounts.length} account${h.accounts.length > 1 ? "s" : ""})`);
console.log(`top 10 wallets ${r.top10Pct}% · with programs ${r.top10PctWithPrograms}% · programs ${r.programPct}%`);
