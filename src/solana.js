// The few Solana primitives this needs, with no dependencies: base58, "is this address on the ed25519 curve", and
// program-derived addresses.
import crypto from "node:crypto";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function b58decode(text) {
  let n = 0n;
  for (const ch of String(text)) { const i = ALPHABET.indexOf(ch); if (i < 0) throw new Error("not a base58 address"); n = n * 58n + BigInt(i); }
  const out = [];
  while (n > 0n) { out.unshift(Number(n & 255n)); n >>= 8n; }
  for (const ch of String(text)) { if (ch !== "1") break; out.unshift(0); }
  return Buffer.from(out);
}
export function b58encode(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let out = "";
  while (n > 0n) { out = ALPHABET[Number(n % 58n)] + out; n /= 58n; }
  for (const b of bytes) { if (b !== 0) break; out = "1" + out; }
  return out;
}
/** A 32-byte address, or throws. */
export function pubkey(text) {
  const b = b58decode(text);
  if (b.length !== 32) throw new Error(`not a Solana address: ${String(text).slice(0, 12)}…`);
  return b;
}

// ed25519: is this 32-byte value a point on the curve? Wallets are; program-derived addresses never are.
const P = 2n ** 255n - 19n;
const mod = (a) => ((a % P) + P) % P;
function pow(base, exp) { let r = 1n, b = mod(base); for (let e = exp; e > 0n; e >>= 1n) { if (e & 1n) r = (r * b) % P; b = (b * b) % P; } return r; }
const D = mod(-121665n * pow(121666n, P - 2n));
export function isOnCurve(bytes) {
  if (bytes.length !== 32) return false;
  let y = 0n;
  for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(i === 31 ? bytes[i] & 0x7f : bytes[i]);
  if (y >= P) return false;
  const y2 = (y * y) % P, u = mod(y2 - 1n), v = mod(D * y2 + 1n);
  // x^2 = u / v has a root exactly when the candidate below squares back to u or -u.
  const v3 = (v * v * v) % P, v7 = (v3 * v3 * v) % P;
  const x = (u * v3 % P) * pow(u * v7, (P - 5n) / 8n) % P;
  const vx2 = (v * x % P) * x % P;
  return vx2 === u || vx2 === mod(-u);
}

/** The program-derived address for these seeds: [address, bump]. */
export function findProgramAddress(seeds, programId) {
  const program = typeof programId === "string" ? pubkey(programId) : programId;
  for (let bump = 255; bump >= 0; bump--) {
    const h = crypto.createHash("sha256");
    for (const s of seeds) h.update(s);
    const digest = h.update(Buffer.from([bump])).update(program).update("ProgramDerivedAddress").digest();
    if (!isOnCurve(digest)) return [b58encode(digest), bump];
  }
  throw new Error("no program-derived address for these seeds");
}
