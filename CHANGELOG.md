# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `index.d.ts` TypeScript declarations for the public API (`"types"` in package.json).
- `docs/API.md`: every export, option, return field and error message.
- `examples/`: `offline-summary.js` (no network), `basic.js` and `dev-share.js` (need `SOLANA_RPC_URL`).
- `CHANGELOG.md`, `SECURITY.md` and a CI workflow running `npm test` on Node 20, 22 and 24.

### Changed

- README: Examples, API and Limitations sections; `countHolders` is described as counting token accounts with a balance, which is what it does.

## [1.0.0] - 2026-11-17

### Added

- `topHolders(mint, options)`: the 20 largest token accounts merged by owner wallet, with `top10Pct` (programs left out), `top10PctWithPrograms`, `programPct`, `largestWalletPct`, an optional `dev` wallet share, `decimals`, `slot` and a `blix` link.
- Holder `kind`: `"wallet"`, `"pump.fun bonding curve"` (derived from the mint) or `"program (pool, vault or lock)"` (any owner off the ed25519 curve).
- `countHolders(mint, options)`: token accounts of the mint with a balance, via one `getProgramAccounts` (SPL Token and Token-2022).
- `summarize(input)`: the pure, offline step behind `topHolders`.
- `pumpCurveAddress(mint)`, `isOnCurve(bytes)` and `PUBLIC_RPC`.
- Options `rpcUrl`, `dev`, `commitment`, `fetch`, `timeoutMs`; every RPC call has a timeout.
- Plain-language errors for bad addresses, timeouts, unreachable RPCs, HTTP errors and rate limits, naming the public RPC's refusal of `getTokenLargestAccounts`.
- CLI `sol-holders <mint> [--dev <wallet>] [--count] [--json] [--rpc <url>]`, reading `SOLANA_RPC_URL`.
- Zero runtime dependencies; Node 20+.
