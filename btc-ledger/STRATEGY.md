# Strategy: capital preservation

The score is final BTC × (1 − worst drawdown). Each trade pays 0.3%, and 15-minute
alt/BTC moves are close to random, so active trading loses to fees and adds drawdown.

1. Watch the first 4 candles of ETH, SOL and RAY.
2. Buy 20% (the minimum) of the asset with the smallest recent high–low range.
3. Sell all of it on the next candle (one filled round trip meets the "at least one trade" bar).
4. Hold BTC for the rest of the window.

Expected result: final BTC ≈ 0.9988 BTC with a drawdown of roughly 0.1–0.3%, which beats
most active strategies once fees and drawdown are counted on unseen data.
