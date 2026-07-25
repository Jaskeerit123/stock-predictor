"""
Feature engineering + model for next-day price direction prediction.

Deliberately simple (logistic regression, a handful of features) — the point
of this project is a working, honest pipeline, not squeezing out accuracy.
A 55% accurate model with real tracking is a better resume story than a
95%-claimed model nobody can verify.
"""
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["return_1d"] = df["close"].pct_change()
    df["ma_5"] = df["close"].rolling(5).mean()
    df["ma_10"] = df["close"].rolling(10).mean()
    df["momentum_5"] = df["close"] - df["close"].shift(5)
    df["volatility_5"] = df["return_1d"].rolling(5).std()
    df["ma_ratio"] = df["ma_5"] / df["ma_10"]

    # Label: did price go up the NEXT day?
    df["target_up"] = (df["close"].shift(-1) > df["close"]).astype(int)

    return df.dropna()


FEATURE_COLS = ["return_1d", "ma_5", "ma_10", "momentum_5", "volatility_5", "ma_ratio"]


def train_and_predict(df: pd.DataFrame) -> dict:
    features_df = build_features(df)

    # Last row has no "next day" yet — that's what we're predicting.
    # Train on everything before it.
    train_df = features_df.iloc[:-1]
    latest_row = features_df.iloc[[-1]]

    X_train = train_df[FEATURE_COLS]
    y_train = train_df["target_up"]

    model = LogisticRegression(max_iter=1000)
    model.fit(X_train, y_train)

    X_latest = latest_row[FEATURE_COLS]
    proba_up = model.predict_proba(X_latest)[0][1]

    direction = "up" if proba_up >= 0.5 else "down"
    confidence = proba_up if direction == "up" else (1 - proba_up)

    # Sanity-check accuracy on the training set itself (not a real holdout —
    # just a smoke test that the model learned *something* non-trivial).
    train_accuracy = model.score(X_train, y_train)

    reasoning = build_reasoning(latest_row.iloc[0], direction, confidence)

    return {
        "direction": direction,
        "confidence": round(float(confidence), 3),
        "train_accuracy": round(float(train_accuracy), 3),
        "reasoning": reasoning,
    }


def build_reasoning(latest: pd.Series, direction: str, confidence: float) -> str:
    """Turn the latest row's feature values into a plain-English explanation."""
    ma_trend = "above" if latest["ma_ratio"] > 1 else "below"
    momentum_dir = "up" if latest["momentum_5"] >= 0 else "down"
    vol = latest["volatility_5"]
    vol_desc = "high" if vol > 0.02 else "moderate" if vol > 0.01 else "low"

    return (
        f"Predicted {direction.upper()} with {confidence * 100:.1f}% confidence. "
        f"The 5-day moving average is {ma_trend} the 10-day moving average "
        f"(ratio {latest['ma_ratio']:.3f}), 5-day momentum is {momentum_dir} "
        f"${abs(latest['momentum_5']):.2f}, and recent volatility is {vol_desc} "
        f"({vol:.4f}). Yesterday's return was {latest['return_1d'] * 100:.2f}%."
    )
