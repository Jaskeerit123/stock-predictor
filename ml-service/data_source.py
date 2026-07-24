"""
Price data source. Tries real data first (yfinance / Yahoo Finance),
falls back to synthetic data if the real fetch fails for any reason
(network issue, invalid/delisted ticker, rate limiting, etc.) — so the
app degrades gracefully instead of crashing, same pattern as the
Mongo/DB fallback on the Node side.

NOTE: yfinance calls Yahoo Finance's servers directly. This will NOT
work inside a sandboxed/restricted network (confirmed — blocked here
during development). It should work fine on a normal machine or a
standard cloud host (Render, Railway, etc.) with open internet access.
"""
import numpy as np
import pandas as pd
import yfinance as yf


def generate_price_history(ticker: str, days: int = 120) -> pd.DataFrame:
    df, _source = generate_price_history_with_source(ticker, days)
    return df


def generate_price_history_with_source(ticker: str, days: int = 120):
    try:
        return _fetch_real_price_history(ticker, days), "real"
    except Exception as e:
        print(f"[data_source] Real fetch failed for {ticker} ({e}); using synthetic fallback.")
        return _generate_synthetic_price_history(ticker, days), "synthetic (real data unavailable)"


def _fetch_real_price_history(ticker: str, days: int) -> pd.DataFrame:
    # Pull a bit extra since weekends/holidays mean fewer trading days
    # than calendar days.
    raw = yf.Ticker(ticker).history(period=f"{days + 30}d")

    if raw.empty:
        raise ValueError(f"No data returned for ticker '{ticker}' — likely invalid/delisted.")

    df = raw.reset_index()[["Date", "Close", "Volume"]]
    df.columns = ["date", "close", "volume"]
    df = df.tail(days + 1).reset_index(drop=True)
    return df


def _generate_synthetic_price_history(ticker: str, days: int = 120) -> pd.DataFrame:
    # Seed off the ticker so the same ticker gives consistent-ish results
    # across requests, instead of pure noise every time.
    seed = sum(ord(c) for c in ticker.upper())
    rng = np.random.default_rng(seed)

    start_price = 50 + (seed % 200)
    daily_returns = rng.normal(loc=0.0003, scale=0.018, size=days)

    prices = [start_price]
    for r in daily_returns:
        prices.append(prices[-1] * (1 + r))

    dates = pd.date_range(end=pd.Timestamp.today(), periods=days + 1, freq="B")

    df = pd.DataFrame({"date": dates, "close": prices})
    df["volume"] = rng.integers(1_000_000, 8_000_000, size=len(df))
    return df
