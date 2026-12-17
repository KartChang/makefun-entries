// CashMaker BTC Ledger bot: capital preservation.
// Score = final BTC x (1 - worst drawdown). Every trade costs 0.3% and short-horizon
// alt/BTC moves on 15-minute candles are close to a coin flip, so the expected value of
// active trading is negative after fees. This bot does the smallest trade that meets the
// "at least one filled trade" bar (buy 20% of the calmest asset, sell it on the next
// candle), then sits in BTC for the rest of the window, keeping drawdown near zero.

const HOLD = { action: 'hold' };
const MIN_PCT = 20;
const WARMUP = 4; // candles per asset observed before choosing the asset to trade
const STEP_MS = 900_000; // one 15-minute step

type Candle = { asset: string; t: number; open: bigint; high: bigint; low: bigint; close: bigint };

const history = new Map<string, Candle[]>();
let phase: 'warmup' | 'bought' | 'done' = 'warmup';
let target: string | null = null;
let boughtAt = -1; // t of the line the buy was decided on

function parse(line: string): Candle | null {
  let c: any;
  try {
    c = JSON.parse(line);
  } catch {
    return null;
  }
  if (c === null || typeof c !== 'object') return null;
  const num = (v: unknown) => (typeof v === 'string' && /^[0-9]{1,20}$/.test(v) ? BigInt(v) : null);
  const open = num(c.open), high = num(c.high), low = num(c.low), close = num(c.close);
  if (typeof c.asset !== 'string' || !Number.isSafeInteger(c.t) || open === null || close === null) return null;
  return { asset: c.asset, t: c.t, open, high: high ?? open, low: low ?? open, close };
}

// Relative range (high-low)/close in parts per million: a cheap volatility proxy.
function rangePpm(c: Candle): number {
  if (c.close === 0n) return Number.MAX_SAFE_INTEGER;
  return Number(((c.high - c.low) * 1_000_000n) / c.close);
}

function calmest(): string | null {
  let best: string | null = null;
  let bestVol = Infinity;
  for (const [asset, hs] of history) {
    if (hs.length < WARMUP) continue;
    const recent = hs.slice(-WARMUP);
    const vol = recent.reduce((s, c) => s + rangePpm(c), 0) / recent.length;
    if (vol < bestVol) {
      bestVol = vol;
      best = asset;
    }
  }
  return best;
}

export function decide(line: string): object {
  const c = parse(line);
  if (c === null) return HOLD;
  let hs = history.get(c.asset);
  if (hs === undefined) history.set(c.asset, (hs = []));
  hs.push(c);
  if (hs.length > 64) hs.shift();

  if (phase === 'warmup') {
    // Pick the calmest asset once every asset has a few candles, buy it on its own line.
    if (target === null && history.size >= 3 && [...history.values()].every((h) => h.length >= WARMUP)) target = calmest();
    if (target !== null && c.asset === target) {
      phase = 'bought';
      boughtAt = c.t;
      return { action: 'buy', pct: MIN_PCT };
    }
    return HOLD;
  }
  if (phase === 'bought' && c.asset === target && c.t > boughtAt) {
    if (c.t - boughtAt > STEP_MS) {
      // The asset skipped a step, so the buy was rejected (no candle to fill at): try again.
      boughtAt = c.t;
      return { action: 'buy', pct: MIN_PCT };
    }
    // The buy filled at this candle's open; close it out now (fills at the next open).
    phase = 'done';
    return { action: 'sell', pct: 100 };
  }
  return HOLD;
}

async function* stdinLines(): AsyncGenerator<string> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

async function main(): Promise<void> {
  for await (const line of stdinLines()) {
    process.stdout.write(JSON.stringify(decide(line)) + '\n');
  }
}

main();
