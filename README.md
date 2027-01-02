# sol-holders

**Who holds a Solana token.** The biggest holders by wallet, the top 10 holder percentage with liquidity pools and bonding curves left out, and the developer's share. Works for SPL and Token-2022 mints, pump.fun coins included. Zero dependencies.

![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)
![node: 20+](https://img.shields.io/badge/node-20%2B-blue)
[![license: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)
[![Discord](https://img.shields.io/badge/Discord-join-5865F2?logo=discord&logoColor=white)](https://discord.gg/grokbot)

<a href="https://blixvip.com"><img src="assets/blix-hero.jpg" width="100%" alt="BLIX: AI-powered Solana memecoin terminal. Trade memes first."></a>

**[Start trading at blixvip.com →](https://blixvip.com)** &nbsp;·&nbsp; [Public API](https://blixvip.com/api) &nbsp;·&nbsp; [MCP server](https://blixvip.com/mcp) &nbsp;·&nbsp; [Discord](https://discord.gg/grokbot)

Built by the team behind **[Blix](https://blixvip.com)**, the 0% fee Solana memecoin terminal. Blix keeps a live ledger of every holder of every coin it lists; this is a small, open version of the first thing that ledger answers.

## The problem

"Top 10 holders own 60%" sounds like a rug. Often it is not: the biggest "holder" of a new coin is its bonding curve or its liquidity pool, which is nobody's bag. Explorers list those beside real wallets, and one wallet's tokens can be split across several token accounts. To judge concentration you need holders grouped by wallet, with program-owned accounts taken out.

## Try it

```bash
export SOLANA_RPC_URL="https://mainnet.helius-rpc.com/?api-key=YOUR_KEY"
npx github:blixvip/sol-holders <mint>
```

```
DxYWLXgKJpQmfhTG7ikK6oX6oDhxMhN5wCs5BJekpump
supply 999.85M · top 10 wallets hold 20.84% · pools and curves hold 35.22%

 1   31.85%   318.45M  6FrLSW5z5uNP3ovpFYUQCoY5d7sXF1mEMsFvvQdeu8dF  [pump.fun bonding curve]
 2    3.37%    33.73M  Fcmx6A…  [program (pool, vault or lock)]
 3    2.29%    22.88M  EnBnpP…
 …

Live holders, known wallets and bubble map: https://blixvip.com/#/coin/DxYWLXgKJpQmfhTG7ikK6oX6oDhxMhN5wCs5BJekpump
```

Add `--dev <wallet>` for the developer's share, `--count` for the number of holders (paid RPC, see below), `--json` for the raw result.

> **You need an RPC URL with a key.** The public Solana endpoint refuses `getTokenLargestAccounts`. The free plans of Helius, QuickNode, Alchemy and Triton all serve it.

## Install

```bash
npm install github:blixvip/sol-holders
```

Node 20 or newer. No dependencies.

## Use it

```js
import { topHolders, countHolders } from "sol-holders";

const r = await topHolders("<mint>", { rpcUrl: process.env.SOLANA_RPC_URL, dev: "<dev wallet>" });

r.top10Pct;               // 20.84   the ten biggest wallets, programs left out
r.top10PctWithPrograms;   //         the ten biggest of anything, as an explorer shows it
r.programPct;             // 35.22   held by pools, bonding curves, vaults and locks
r.largestWalletPct;       // 2.29
r.dev;                    // { wallet, amount, pct }
r.holders;                // [{ rank, owner, amount, pct, kind, isDev, accounts }]
r.blix;                   // the coin's page on Blix

// How many wallets hold it at all (one large getProgramAccounts: paid RPC only).
const { holders } = await countHolders("<mint>", { rpcUrl });
```

`kind` is `"wallet"`, `"pump.fun bonding curve"` or `"program (pool, vault or lock)"`.

## How it works

Three RPC calls, four with a dev wallet:

1. `getTokenSupply` for the supply.
2. `getTokenLargestAccounts` for the 20 largest token accounts.
3. `getMultipleAccounts` to find which wallet owns each of those accounts.
4. `getTokenAccountsByOwner` for the dev wallet, when you pass one.

Accounts are then merged by owner. An owner that is not a point on the ed25519 curve cannot be a wallet with a private key: it is a program-derived address, which means a pool, a bonding curve, a vault or a lock. Those are labelled and left out of `top10Pct`. A coin's own pump.fun bonding curve is recognised by deriving its address from the mint.

## Limits

- The RPC reports only the 20 largest token accounts, so `holders` is the top of the list. That is enough for a top-10 share; it is not every holder.
- A program-owned account is not always harmless: a team's multisig or a vesting contract is also program-owned. `kind` tells you it is not a plain wallet; it does not tell you whose it is.
- `countHolders` scans every token account of the mint. Most free endpoints refuse it, and for a large coin the answer is big.

## What this is not

This is the simple version: one snapshot when you ask. It does not follow holders trade by trade, flag snipers and bundles, link wallets that were funded together, show each holder's entry price and profit, or name the known traders among them. [Blix](https://blixvip.com) does all of that live on every coin page, with a bubble map. Every result here carries a `blix` link to it.

## FAQ

**How do I get the top holders of a Solana token?** `getTokenLargestAccounts` gives the 20 largest token accounts; resolve their owners with `getMultipleAccounts` and merge by wallet. That is what this library does.

**How do I calculate the top 10 holders percentage?** Sum the ten largest wallets' balances and divide by `getTokenSupply`. Leave out program-owned accounts, or a new coin's bonding curve will dominate the figure.

**Why is the top holder a pool or a bonding curve?** Unsold pump.fun tokens sit in the curve account, and after migration the liquidity sits in the pool's vault. They show up as the largest account and are not a person.

**Does it work for Token-2022 and pump.fun coins?** Yes to both.

**How do I check a dev's holdings?** Pass `dev: "<wallet>"`. You get the amount and its share of supply. For a pump.fun coin, [pump-curve](https://github.com/blixvip/pump-curve) reads the creator's wallet from the chain.

## Contributing

Pull requests are welcome, and this is a good first open source project: the whole library is a few hundred lines, there is nothing to install, and `npm test` runs in a second.

[![good first issues](https://img.shields.io/github/issues/blixvip/sol-holders/good%20first%20issue?label=good%20first%20issues&color=7057ff)](https://github.com/blixvip/sol-holders/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22)
[![help wanted](https://img.shields.io/github/issues/blixvip/sol-holders/help%20wanted?label=help%20wanted&color=008672)](https://github.com/blixvip/sol-holders/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22)
[![Discord](https://img.shields.io/badge/Discord-ask%20before%20you%20build-5865F2?logo=discord&logoColor=white)](https://discord.gg/grokbot)

1. Pick a [good first issue](https://github.com/blixvip/sol-holders/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) and comment that you are taking it.
2. `git clone`, change the code, add a test, `npm test`.
3. Open a pull request. Contributors are credited in the release notes.

See [CONTRIBUTING.md](CONTRIBUTING.md). Questions go in the [Discord](https://discord.gg/grokbot).

Prefer GitLab? The same code is mirrored at [gitlab.com/blix_vip/sol-holders](https://gitlab.com/blix_vip/sol-holders), and merge requests there are welcome too. Issues are tracked on GitHub.

<a href="https://github.com/blixvip/sol-holders/graphs/contributors"><img src="https://contrib.rocks/image?repo=blixvip/sol-holders" alt="Contributors to sol-holders"></a>

## More from Blix

| | |
|---|---|
| [pump-curve](https://github.com/blixvip/pump-curve) | Read a pump.fun bonding curve: price, market cap, progress, migration |
| [pump-stream](https://github.com/blixvip/pump-stream) | Every pump.fun launch and trade, live over one WebSocket |
| [solana-swap-parser](https://github.com/blixvip/solana-swap-parser) | What a Solana transaction traded: wallet, sold, bought, price, DEX |
| [solana-rpc-pool](https://github.com/blixvip/solana-rpc-pool) | A Solana RPC load balancer: several endpoints, rate limits, failover |
| [solana-ws-keepalive](https://github.com/blixvip/solana-ws-keepalive) | Solana WebSocket subscriptions that reconnect on their own |

**[Blix](https://blixvip.com)** is a Solana memecoin terminal with 0% fees on every trade: every pump.fun launch live, AI coin ratings, narratives, wallet and X tracking, and one-click trading.

- Website: **https://blixvip.com**
- This project's page: https://blixvip.github.io/sol-holders/
- Guide: [How to calculate a Solana token's top 10 holders percentage (and why explorers overstate it)](https://blixvip.github.io/sol-holders/solana-token-top-10-holders-percentage.html)
- Public API: https://blixvip.com/api &nbsp;·&nbsp; MCP server for AI agents: https://blixvip.com/mcp
- More open source from the same team: https://github.com/blixvip
- Questions, ideas, or help with this library: **[discord.gg/grokbot](https://discord.gg/grokbot)**


## 🔌 Hosted API & Data Feeds

Building a trading bot, dashboard, or AI agent? **[memecoinapi.com](https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=sol-holders)** provides 88+ hosted endpoints for Solana, pump.fun, and multi-chain token data (metadata, rug checks, holders, bundles, wallet PnL, trending, live WebSocket & MCP). **[Get an API key →](https://memecoinapi.com/keys?utm_source=github&utm_medium=readme&utm_campaign=sol-holders)**

## License

MIT
