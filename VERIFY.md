# Verification — sol-holders (oss-standards, 2026-11-17)

Run on Windows 11, Node v24.15.0. Live checks used only the public RPC `https://api.mainnet-beta.solana.com`, a handful of sequential calls. No keyed RPC was used.

## Tests

```
$ npm test
ℹ tests 7
ℹ pass 7
ℹ fail 0
```

All offline (fake fetch).

## Type declarations

```
$ npx -y -p typescript@5.6.3 tsc --noEmit --strict index.d.ts
(exit 0)
```

A consumer file importing `sol-holders` (through a `node_modules` junction to this folder) with the README's `topHolders`/`countHolders` usage type-checks under `--strict` with `moduleResolution` `nodenext`, `bundler` and `node10`: the `exports` map's `types` condition resolves.

## Examples

```
$ node examples/offline-summary.js
1. 30%  6FrLSW5z…  pump.fun bonding curve  (1 account)
2. 5%  BsU7rYPX…  wallet  (2 accounts)
3. 2.5%  E8MKbuvj…  wallet  (1 account)
top 10 wallets 7.5% · with programs 37.5% · programs 30%

$ node examples/basic.js            # no SOLANA_RPC_URL
Set SOLANA_RPC_URL to an RPC with a key (a free Helius or QuickNode plan works). The public Solana RPC refuses getTokenLargestAccounts.
(exit 1)

$ node examples/dev-share.js        # no SOLANA_RPC_URL
(same message, exit 1)

$ SOLANA_RPC_URL=https://api.mainnet-beta.solana.com node examples/basic.js
the RPC is rate limiting getTokenLargestAccounts (429): wait a moment, or set your own RPC URL
(exit 1)
```

## CLI

```
$ node bin/cli.js --help            # prints usage, exit 0
$ node bin/cli.js DxYWLXgKJpQmfhTG7ikK6oX6oDhxMhN5wCs5BJekpump     # public RPC
the RPC is rate limiting getTokenLargestAccounts (429): wait a moment, or set your own RPC URL
Assertion failed: !(handle->flags & UV_HANDLE_CLOSING), file src\win\async.c, line 76   (exit 127)
```

## Live facts checked

- The public RPC answers `getTokenLargestAccounts` with **HTTP 429** (not a JSON-RPC error), so the README's "you need an RPC URL with a key" holds; the library's special "the public Solana RPC refuses this call outright" message is only shown for a JSON-RPC rate-limit error and does not appear here.
- `pumpCurveAddress("DxYW…pump")` = `6FrLSW5z5uNP3ovpFYUQCoY5d7sXF1mEMsFvvQdeu8dF`, and `getAccountInfo` on the public RPC shows that account is owned by the pump.fun program `6EF8rrec…F6P`.

## Not verified

- `topHolders`, `countHolders`, `examples/basic.js`, `examples/dev-share.js` and the CLI against a keyed RPC returning real holders (no keyed RPC in this run). Their logic is covered by the offline tests.
- The README "Try it" output block is from the original author, not re-run here.
- CI workflow (`.github/workflows/ci.yml`) has not run yet; it runs on GitHub after push.

## Known issues found (not changed: this branch does not change runtime behaviour)

- On Windows with Node 24 the CLI's `process.exit(1)` while a parallel fetch is still open trips a libuv assertion, so it exits 127 instead of 1.
- An HTTP 429 from the public RPC gives "wait a moment", which will not help; the public RPC never serves this call.
- The CLI prints `h.pct.toFixed(2)`, which throws if supply is 0 (`pct` is `null`).
