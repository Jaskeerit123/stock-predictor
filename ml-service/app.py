import os

from flask import Flask, jsonify
from data_source import generate_price_history, generate_price_history_with_source
from model import train_and_predict

app = Flask(__name__)


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/actual-direction/<ticker>")
def actual_direction(ticker):
    df = generate_price_history(ticker)
    last_close = df["close"].iloc[-1]
    prev_close = df["close"].iloc[-2]
    direction = "up" if last_close > prev_close else "down"
    return jsonify({"ticker": ticker.upper(), "actualDirection": direction})


@app.route("/predict/<ticker>")
def predict(ticker):
    df, source = generate_price_history_with_source(ticker)
    result = train_and_predict(df)

    history = [
        {"date": date.strftime("%Y-%m-%d"), "price": round(price, 2)}
        for date, price in zip(df["date"].tail(10), df["close"].tail(10))
    ]

    return jsonify({
        "ticker": ticker.upper(),
        "prediction": result["direction"],
        "confidence": result["confidence"],
        "trainAccuracy": result["train_accuracy"],
        "history": history,
        "reasoning": result["reasoning"],
        "note": f"prediction from a real trained model — price data source: {source}",
    })


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=False)
