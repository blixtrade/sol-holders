import test from "node:test";
import assert from "node:assert/strict";
import { summarize, topHolders, countHolders, pumpCurveAddress, isOnCurve } from "../src/index.js";

const MINT = "DxYWLXgKJpQmfhTG7ikK6oX6oDhxMhN5wCs5BJekpump";
const CURVE = "6FrLSW5z5uNP3ovpFYUQCoY5d7sXF1mEMsFvvQdeu8dF";            // its pump.fun bonding curve (a program's address)
const W1 = "BsU7rYPX4UmefGdTpCQyLPCoVSh5L3WkdeKbU3oBg4CG", W2 = "E8MKbuvjXEKX8zgjhyNuWYoTBmxGCjkdNx8uYdRBuV7t", W3 = "5oEGNGfSi9rLMkSBe8pqshw2naPqwBtdhbtiqM6XmvR5";

test("the pump.fun curve address is derived from the mint", () => {
  assert.equal(pumpCurveAddress(MINT), CURVE);
});

test("accounts are merged by wallet; the curve is named and left out of the top-10 share", () => {
  const r = summarize({ mint: MINT, supply: 1000, dev: W2,
    largest: [{ address: "acc1", uiAmount: 400 }, { address: "acc2", uiAmount: 100 }, { address: "acc3", uiAmount: 50 }, { address: "acc4", uiAmount: 30 }, { address: "acc5", uiAmount: 20 }],
    owners: { acc1: CURVE, acc2: W1, acc3: W2, acc4: W1, acc5: W3 }, devAmount: 50 });
  assert.deepEqual(r.holders.map((h) => [h.owner, h.amount, h.kind]), [[CURVE, 400, "pump.fun bonding curve"], [W1, 130, "wallet"], [W2, 50, "wallet"], [W3, 20, "wallet"]]);
  assert.equal(r.top10Pct, 20, "130 + 50 + 20 of 1000");
  assert.equal(r.top10PctWithPrograms, 60);
  assert.equal(r.programPct, 40);
  assert.equal(r.largestWalletPct, 13);
  assert.deepEqual(r.dev, { wallet: W2, amount: 50, pct: 5 });
  assert.equal(r.holders.find((h) => h.owner === W2).isDev, true);
  assert.equal(r.blix, `https://blixvip.com/#/coin/${MINT}`);
});

test("one wallet with three accounts appears once with every address and the total", () => {
  const largest = [30, 20, 10, 5].map((uiAmount, i) => ({ address: "a" + i, uiAmount }));
  const { holders } = summarize({ mint: MINT, supply: 100, largest, owners: { a0: W1, a1: W2, a2: W1, a3: W1 } });
  const matches = holders.filter(h => h.owner === W1);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].amount, 45);
  assert.deepEqual(matches[0].accounts, ["a0", "a2", "a3"]);
});

test("any program-owned account counts as a program, not only pump.fun's", () => {
  const other = pumpCurveAddress("G71iRHbh9FYPqVF5zDy3Zb4HRZkJV31Sg2MHpm3tpump");   // off the ed25519 curve, like a pool's vault
  assert.equal(isOnCurve(Buffer.alloc(32, 7)), isOnCurve(Buffer.alloc(32, 7)));
  const r = summarize({ mint: MINT, supply: 100, largest: [{ address: "a", uiAmount: 60 }, { address: "b", uiAmount: 10 }], owners: { a: other, b: W1 } });
  assert.equal(r.holders[0].kind, "program (pool, vault or lock)");
  assert.equal(r.top10Pct, 10);
});

test("an account whose owner could not be read still counts, on its own", () => {
  const r = summarize({ mint: MINT, supply: 100, largest: [{ address: "a", uiAmount: 5 }], owners: {} });
  assert.deepEqual([r.holders[0].owner, r.holders[0].kind, r.holders[0].pct], [null, "wallet", 5]);
});

// A fetch that answers each RPC method from a table.
const fakeRpc = (answers, calls = []) => async (url, init) => {
  const { method, params } = JSON.parse(init.body); calls.push(method);
  const a = typeof answers[method] === "function" ? answers[method](params) : answers[method];
  return { ok: true, status: 200, json: async () => (a?.error ? { error: a.error } : { result: a }) };
};

test("topHolders makes three calls, four with a dev wallet", async () => {
  const calls = [];
  const fetch = fakeRpc({
    getTokenSupply: { value: { uiAmountString: "1000000000", decimals: 6 } },
    getTokenLargestAccounts: { context: { slot: 5 }, value: [{ address: "acc1", uiAmountString: "250000000" }, { address: "acc2", uiAmountString: "50000000" }, { address: "empty", uiAmountString: "0" }] },
    getMultipleAccounts: { value: [{ data: { parsed: { info: { owner: CURVE } } } }, { data: { parsed: { info: { owner: W1 } } } }] },
    getTokenAccountsByOwner: { value: [{ account: { data: { parsed: { info: { tokenAmount: { uiAmountString: "50000000" } } } } } }] },
  }, calls);
  const r = await topHolders(MINT, { fetch, dev: W1 });
  assert.deepEqual(calls.sort(), ["getMultipleAccounts", "getTokenAccountsByOwner", "getTokenLargestAccounts", "getTokenSupply"]);
  assert.deepEqual([r.supply, r.decimals, r.slot, r.top10Pct, r.programPct, r.dev.pct], [1e9, 6, 5, 5, 25, 5]);
  assert.equal(r.holders.length, 2, "empty accounts are not holders");
});

test("a rate limit and a bad address are said plainly", async () => {
  await assert.rejects(topHolders(MINT, { fetch: fakeRpc({ getTokenSupply: { value: {} }, getTokenLargestAccounts: { error: { code: 429, message: "Too many requests for a specific RPC call" } } }) }), /rate limiting getTokenLargestAccounts/);
  await assert.rejects(topHolders("nope"), /not a Solana address|base58/);
});

test("countHolders counts accounts with a balance", async () => {
  const bal = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return { account: { data: [b.toString("base64"), "base64"] } }; };
  const r = await countHolders(MINT, { fetch: fakeRpc({ getAccountInfo: { value: { owner: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" } }, getProgramAccounts: [bal(5), bal(0), bal(9)] }) });
  assert.deepEqual([r.accounts, r.holders], [3, 2]);
});

test("random balance slices and malformed RPC rows never leak a TypeError (seed 3219)", async () => {
  let seed = 3219;
  const byte = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24;
  const invalid = [null, {}, { account: {} }, { account: { data: [] } }, { account: { data: [42] } }];
  for (const value of [null, {}, "invalid"]) {
    const fetch = fakeRpc({ getAccountInfo: { value: { owner: "token-program" } }, getProgramAccounts: value });
    await assert.rejects(countHolders(MINT, { fetch }), /expected an array/);
  }
  for (let i = 0; i < 2500; i++) {
    const bytes = Buffer.from(Array.from({ length: byte() % 17 }, byte));
    if (i % 7 === 0) bytes.fill(0);
    const row = { account: { data: [bytes.toString("base64"), "base64"] } };
    const malformed = i % 5 === 0;
    const fetch = fakeRpc({
      getAccountInfo: { value: { owner: "token-program" } },
      getProgramAccounts: malformed ? [row, invalid[byte() % invalid.length]] : [row],
    });
    if (malformed) {
      await assert.rejects(countHolders(MINT, { fetch }), err =>
        err.constructor === Error && /getProgramAccounts/.test(err.message));
      continue;
    }
    const result = await countHolders(MINT, { fetch });
    const positive = bytes.length >= 8 && bytes.subarray(0, 8).some(b => b !== 0);
    assert.deepEqual(result, { mint: MINT, accounts: 1, holders: Number(positive) });
  }
});
