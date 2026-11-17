# sol-holders API

```js
import { topHolders, countHolders, summarize, pumpCurveAddress, isOnCurve, PUBLIC_RPC } from "sol-holders";
```

ESM only, Node 20+. TypeScript declarations ship in [`index.d.ts`](../index.d.ts).

- [`topHolders(mint, options?)`](#topholdersmint-options)
- [`countHolders(mint, options?)`](#countholdersmint-options)
- [`summarize(input)`](#summarizeinput)
- [`pumpCurveAddress(mint)`](#pumpcurveaddressmint)
- [`isOnCurve(bytes)`](#isoncurvebytes)
- [`PUBLIC_RPC`](#public_rpc)
- [Errors](#errors)

## `topHolders(mint, options?)`

The biggest holders of a token, merged by owner wallet, with program-owned accounts labelled.

Makes three JSON-RPC calls, four with `dev`:

1. `getTokenSupply` and 2. `getTokenLargestAccounts` (in parallel),
3. `getMultipleAccounts` (`jsonParsed`) to read each token account's owner, skipped when no account has a balance,
4. `getTokenAccountsByOwner` for the `dev` wallet, when given.

**Needs an RPC that serves `getTokenLargestAccounts`.** The public endpoint (`PUBLIC_RPC`) answers it with a rate-limit error every time; the free plans of Helius, QuickNode, Alchemy and Triton serve it.

| Option | Type | Default | |
|---|---|---|---|
| `rpcUrl` | `string` | `PUBLIC_RPC` | JSON-RPC HTTP endpoint. |
| `dev` | `string \| null` | `null` | A wallet whose balance of this token is read too. |
| `commitment` | `string` | `"confirmed"` | Sent with every call. |
| `fetch` | `typeof fetch` | global `fetch` | For tests and proxies. |
| `timeoutMs` | `number` | `15000` | Per request. |

Resolves with:

| Field | Type | |
|---|---|---|
| `mint` | `string` | The mint you passed. |
| `supply` | `number` | Supply in UI units (decimals applied). |
| `decimals` | `number \| null` | From `getTokenSupply`. |
| `slot` | `number \| null` | Context slot of the `getTokenLargestAccounts` answer. |
| `holders` | `Holder[]` | Merged by owner, largest first. Empty token accounts are dropped. At most 20 entries. |
| `top10Pct` | `number` | Share of supply held by the ten biggest **wallets** (programs left out), 2 decimals. |
| `top10PctWithPrograms` | `number` | Share held by the ten biggest holders of any kind, as an explorer shows it. |
| `programPct` | `number` | Share held by program-owned accounts (pools, curves, vaults, locks). |
| `largestWalletPct` | `number` | The biggest wallet's share; `0` if no holder is a wallet. |
| `dev` | `{ wallet, amount, pct } \| null` | Only when `dev` was passed. `amount` sums every token account the wallet has for this mint. |
| `blix` | `string` | `https://blixvip.com/#/coin/<mint>`. |

A `Holder` is:

| Field | Type | |
|---|---|---|
| `rank` | `number` | 1-based, after merging. |
| `owner` | `string \| null` | Owner of the token accounts; `null` if it could not be read (then the holder stands for a single account). |
| `amount` | `number` | Tokens, UI units. |
| `pct` | `number \| null` | Share of supply in percent, 4 decimals; `null` when supply is 0. |
| `kind` | `"wallet" \| "pump.fun bonding curve" \| "program (pool, vault or lock)"` | See below. |
| `isDev` | `boolean` | `owner === dev`. |
| `accounts` | `string[]` | Token-account addresses merged into this holder. |

`kind` is decided offline: an owner that is not on the ed25519 curve is a program-derived address and is labelled `"program (pool, vault or lock)"`; the coin's own pump.fun bonding curve (derived from the mint) is labelled `"pump.fun bonding curve"`. An owner that could not be read counts as a `"wallet"`.

## `countHolders(mint, options?)`

How many token accounts of the mint hold a balance. Two calls: `getAccountInfo` on the mint (to learn whether it belongs to the Token or Token-2022 program), then one `getProgramAccounts` over that program, filtered to the mint and asking only for the 8 balance bytes of each account.

Options: `rpcUrl`, `commitment`, `fetch`, `timeoutMs` as above. The `getProgramAccounts` call uses a 60 s timeout unless you pass `timeoutMs`.

Resolves with `{ mint, accounts, holders }`: `accounts` is every token account of the mint, `holders` is those with a balance above zero. A wallet with more than one token account for the mint is counted once per account.

Most free and public RPCs refuse this call, and a large coin returns hundreds of thousands of accounts.

Throws `no such mint` when the mint account does not exist.

## `summarize(input)`

The pure step `topHolders` uses: no network. Useful for tests, or when you already have the RPC answers.

`input`: `{ mint, supply, largest, owners, dev?, devAmount? }`

- `largest`: `[{ address, uiAmount }]`, token accounts and balances in UI units (a numeric string is accepted).
- `owners`: `{ [tokenAccount]: ownerWallet }`.
- `devAmount`: the dev wallet's balance in UI units, or `null`.

Returns the same object as `topHolders` without `decimals` and `slot`. Unlike `topHolders`, it does not drop accounts with a zero balance.

## `pumpCurveAddress(mint)`

The pump.fun bonding-curve address for a mint: the program-derived address of `["bonding-curve", mint]` under `6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P`. Pure. Throws on an invalid address.

## `isOnCurve(bytes)`

`true` when the 32 bytes are a point on the ed25519 curve (a key that can have a private key: a wallet), `false` otherwise, including for any input that is not 32 bytes long.

## `PUBLIC_RPC`

`"https://api.mainnet-beta.solana.com"`. The default `rpcUrl`. Fine for `countHolders`' first call, but it refuses `getTokenLargestAccounts`.

## Errors

All errors are plain `Error` instances with a readable message. None include your RPC URL.

| When | Message |
|---|---|
| `mint` or `dev` is not a valid address | `not a base58 address` or `not a Solana address: <first 12 chars>…` |
| A request takes longer than `timeoutMs` | `the RPC did not answer <method> in time` |
| Network failure | `the RPC could not be reached` |
| HTTP 429 | `the RPC is rate limiting <method> (429): wait a moment, or set your own RPC URL` |
| Other non-2xx HTTP status | `the RPC answered <status> to <method>` |
| JSON-RPC error that mentions a rate limit (the public RPC on `getTokenLargestAccounts`) | `the RPC is rate limiting <method>. The public Solana RPC refuses this call outright: use a keyed RPC ...` |
| Any other JSON-RPC error | The node's own message |
| `countHolders` on a missing mint | `no such mint` |
