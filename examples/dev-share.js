// How much of a token its developer still holds.
//   SOLANA_RPC_URL="https://mainnet.helius-rpc.com/?api-key=YOUR_KEY" node examples/dev-share.js <mint> <dev wallet>
// For a pump.fun coin, pump-curve (https://github.com/blixvip/pump-curve) reads the creator wallet from the chain.
import { topHolders } from "../src/index.js";

const rpcUrl = process.env.SOLANA_RPC_URL;
if (!rpcUrl) {
  console.error("Set SOLANA_RPC_URL to an RPC with a key (a free Helius or QuickNode plan works). The public Solana RPC refuses getTokenLargestAccounts.");
  process.exit(1);
}
const [mint = "DxYWLXgKJpQmfhTG7ikK6oX6oDhxMhN5wCs5BJekpump", dev = "BsU7rYPX4UmefGdTpCQyLPCoVSh5L3WkdeKbU3oBg4CG"] = process.argv.slice(2);

try {
  const r = await topHolders(mint, { rpcUrl, dev });
  console.log(`dev ${dev} holds ${r.dev.amount} tokens = ${r.dev.pct ?? "?"}% of supply`);
  const rank = r.holders.find((h) => h.isDev)?.rank;
  console.log(rank ? `that makes the dev holder #${rank}` : "the dev is not among the 20 largest accounts");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
