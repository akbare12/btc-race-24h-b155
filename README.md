# Vol-Scaled True-Anchor Washout Sniper V137-24h — BTC race bot (btc-race-24h-20261130-0200)

Vol-scaled true-anchor washout sniper for the 24h BTC race. One washout, three staged buys of $220 per bar, latch arming, client_id fill matching.

## Strategy

- L1: vol60 = RMS of last 120 absolute returns x sqrt(60); dyn_dip = max(130 bps, 3.8 x vol60); drop from 480-bar max vs dyn_dip.
- L2: anchor = min(first open, SMA360); arming when drop >= dyn_dip and close <= anchor x (1 - 79 bps); arming latches until trigger or sell fill.
- L3: trigger when trough is 8+ bars old, rebound >= +20 bps, r5 > 0, r30 >= -40 bps. Entry window bars 60-1350, max 2 shots, cooldown 120.
- L4: staged entry one $220 chunk per bar (stages 3), fills matched by client_id; exits: hard stop -145 bps, TP +248 bps, trailing arms at peak +130 (exit on 80 giveback). Sell-all uses full held qty.
- L5: bar 1436 insurance micro-buy $1.50 if zero trades.

## Grade-local

Pending.
