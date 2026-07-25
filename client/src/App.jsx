import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import AccuracyDashboard from "./AccuracyDashboard";
import ReasoningModal from "./ReasoningModal";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

function App() {
  const [ticker, setTicker] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showReasoning, setShowReasoning] = useState(false);

  async function handleSearch(e) {
    e.preventDefault();
    if (!ticker.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/predict/${ticker.trim()}`);
      if (!res.ok) throw new Error("Request failed");
      const json = await res.json();
      setData(json);
      setShowReasoning(false);
    } catch (err) {
      setError("Couldn't fetch that ticker. Is the server running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <h1>Stock Direction Predictor</h1>

      <form onSubmit={handleSearch} className="search-form">
        <input
          value={ticker}
          onChange={(e) => setTicker(e.target.value)}
          placeholder="Enter ticker (e.g. AAPL)"
        />
        <button type="submit" disabled={loading}>
          {loading ? "Loading..." : "Search"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {data && (
        <div className="result">
          <h2>{data.ticker}</h2>
          <p>
            Prediction: <strong>{data.prediction}</strong> (confidence:{" "}
            {Math.round(data.confidence * 100)}%)
            {data.reasoning && (
              <button
                type="button"
                className="why-button"
                onClick={() => setShowReasoning(true)}
              >
                Why?
              </button>
            )}
          </p>
          {data.note && <p className="note">{data.note}</p>}

          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data.history}>
              <XAxis dataKey="date" />
              <YAxis domain={["auto", "auto"]} />
              <Tooltip />
              <Line type="monotone" dataKey="price" stroke="#2F80ED" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {showReasoning && (
        <ReasoningModal
          reasoning={data.reasoning}
          onClose={() => setShowReasoning(false)}
        />
      )}

      <AccuracyDashboard />
    </div>
  );
}

export default App;
