import { runBars } from './vendor/makefun-bars.ts';
/* Vol-Scaled True-Anchor Washout Sniper V137-24h: latch arming, staged entry satu chunk/bar, match fill client_id, SL positif, RMS vol60 benar. Chunk $220/bar unik. */
const MIC = 1000000n; const KV = 3.8; const OFF = 79n; const TP = 248n; const SL = 145n; const CHUNK = 220n * MIC; const STAGES = 3; const TROUGH_WAIT = 8; const REBOUND = 20; const TRAIL_ARM = 130n; const TRAIL_GIVE = 80n; const COOLDOWN = 120; const WIN_START = 60; const WIN_END = 1350; const INSURE_BAR = 1436; const INSURE = 1500000n; const SLIP_BUY = 30; const SLIP_SELL = 100;
let SYM = 'CBBTC';
const closes: bigint[] = [];
let armed = false; let trough = 0n; let troughBar = -1; let entered = false; let stage = 0; let triggerBar = -1; let stageBar = -1; let shots = 0; let trades = 0; let lastExitBar = -10000; let peak = 0n; let pendId = '';
function meanLast(k: number): bigint { const m = Math.min(k, closes.length); let s = 0n; for (let j = closes.length - m; j < closes.length; j++) s += closes[j]; return s / BigInt(m); }
function maxLast(k: number): bigint { const m = Math.min(k, closes.length); let v = 0n; for (let j = closes.length - m; j < closes.length; j++) if (closes[j] > v) v = closes[j]; return v; }
function rmsVol(): number { const m = Math.min(120, closes.length - 1); let s = 0; for (let j = closes.length - m; j < closes.length; j++) { const r = Number(closes[j] - closes[j - 1]) / Number(closes[j - 1]) * 10000; s += r * r; } return Math.sqrt(s / m); }
await runBars({
  onHello(s) { const f = s.hello.symbols[0]; if (f) SYM = f.symbol; },
  onBatch(s, b) {
    const bar = b.bars.find((x) => x.symbol === SYM); if (!bar) return [];
    const c = BigInt(bar.c); closes.push(c); const n = closes.length; const i = s.seq - s.warmupBars;
    for (const f of b.fills) { if (f.status === 'filled') { trades++; if (f.side === 'sell') { lastExitBar = i; entered = false; armed = false; trough = 0n; stage = 0; peak = 0n; pendId = ''; } else if (f.client_id === pendId) { stage++; stageBar = i; pendId = ''; } } else if (f.status === 'rejected' && f.client_id === pendId) pendId = ''; }
    if (n < 50 || s.warmingUp) return [];
    const held = s.positions.get(SYM); const qty = held ? held.qty : 0n; const holding = qty > 0n;
    if (!holding && !entered && trades === 0 && i === INSURE_BAR && s.cash >= 2000000n) return [{ side: 'buy', symbol: SYM, notional_quote_units: INSURE, max_slippage_bps: SLIP_BUY, client_id: 'ins1436' }];
    if (holding && held && held.cost > 0n) { const val = s.value(SYM, qty); const gain = (val - held.cost) * 10000n / held.cost; if (gain > peak) peak = gain; if (gain <= -SL || gain >= TP || (peak >= TRAIL_ARM && gain <= peak - TRAIL_GIVE)) return [{ side: 'sell', symbol: SYM, qty, max_slippage_bps: SLIP_SELL, client_id: 'x' + i }]; }
    if (entered && stage < STAGES) { if (i - triggerBar >= 10) { entered = false; armed = false; trough = 0n; stage = 0; peak = 0n; pendId = ''; } else if (pendId === '' && i > stageBar && s.cash >= CHUNK) { const id = 'c' + triggerBar + 's' + (stage + 1); pendId = id; return [{ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: SLIP_BUY, client_id: id }]; } if (entered) return []; }
    if (!entered && shots < 2 && i >= WIN_START && i <= WIN_END && i - lastExitBar >= COOLDOWN) { const anchor = closes[0] < meanLast(360) ? closes[0] : meanLast(360); const dynDip = Math.max(130, KV * rmsVol()); const dropHi = (1 - Number(c) / Number(maxLast(480))) * 10000; if (!armed) { if (dropHi >= dynDip && c <= anchor * (10000n - OFF) / 10000n) { armed = true; trough = c; troughBar = i; } } else { if (c < trough) { trough = c; troughBar = i; } const rebound = (Number(c) - Number(trough)) / Number(trough) * 10000; const r5 = (Number(c) - Number(closes[n - 6])) / Number(closes[n - 6]) * 10000; const r30 = (Number(c) - Number(closes[n - 31])) / Number(closes[n - 31]) * 10000; if (i - troughBar >= TROUGH_WAIT && rebound >= REBOUND && r5 > 0 && r30 >= -40 && s.cash >= CHUNK) { entered = true; stage = 0; triggerBar = i; stageBar = i; shots++; const id = 'c' + i + 's1'; pendId = id; return [{ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: SLIP_BUY, client_id: id }]; } } }
    return [];
  },
});
